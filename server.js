const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const mysql = require("mysql2/promise");
const QRCode = require("qrcode");
let nodemailer = null;
try { nodemailer = require("nodemailer"); } catch (e) {}

// Load .env file if present (without overriding existing process.env vars)
(function loadEnvFile() {
  try {
    const envPath = path.join(__dirname, ".env");
    if (!fs.existsSync(envPath)) return;
    const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eqIdx = line.indexOf("=");
      if (eqIdx <= 0) continue;
      const key = line.slice(0, eqIdx).trim();
      let val = line.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env)) {
        process.env[key] = val;
      }
    }
  } catch (e) {
    console.warn("Could not read .env file:", e.message);
  }
})();

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const pendingTwoFaSecrets = new Map();
const pendingLoginChallenges = new Map();
const pendingPhoneOtps = new Map();
const pendingPasswordResetOtps = new Map();

function normalizeE164Phone(rawPhone) {
  const trimmed = String(rawPhone || "").trim();
  if (!trimmed) return "";
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return "";
  if (trimmed.startsWith("+")) return `+${digits}`;
  if (digits.startsWith("0")) return `+66${digits.slice(1)}`;
  return `+${digits}`;
}

function validateMobilePhone(rawPhone) {
  const e164 = normalizeE164Phone(rawPhone);
  if (!e164) return { valid: false, e164: "", reason: "Phone number is required" };
  const digits = e164.slice(1);
  if (digits.length < 8 || digits.length > 15) {
    return { valid: false, e164, reason: "Invalid phone number length" };
  }
  // Reject obviously fake repeated-digit numbers (e.g. +66000000000, +66111111111)
  const tail = digits.startsWith("66") ? digits.slice(2) : digits.slice(-7);
  if (/^(\d)\1+$/.test(tail)) {
    return { valid: false, e164, reason: "Please enter a real mobile phone number" };
  }
  // Thailand mobile validation: +66 followed by 9 digits starting with 6, 8, or 9 (06x / 08x / 09x)
  if (digits.startsWith("66")) {
    const local = digits.slice(2);
    if (!/^[689]\d{8}$/.test(local)) {
      return { valid: false, e164, reason: "Thai mobile numbers must be 10 digits starting with 06, 08, or 09" };
    }
  }
  return { valid: true, e164 };
}

function hashOtpCode(code, salt) {
  return crypto.createHash("sha256").update(`${salt}:${code}`).digest("hex");
}

function generateOtpRef() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 4; i++) {
    out += chars[crypto.randomInt(0, chars.length)];
  }
  return out;
}

async function sendDiscordDmOtp(discordId, phoneDisplay, code, refCode) {
  const botToken = process.env.DISCORD_OTP_BOT_TOKEN || process.env.DISCORD_BOT_TOKEN || "";
  if (!botToken) {
    throw new Error("Discord OTP bot token is not configured");
  }

  const dmChanRes = await fetch("https://discord.com/api/v10/users/@me/channels", {
    method: "POST",
    headers: {
      Authorization: `Bot ${botToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ recipient_id: String(discordId) })
  });

  if (!dmChanRes.ok) {
    const errText = await dmChanRes.text();
    const err = new Error(`Discord DM channel error (${dmChanRes.status}): ${errText}`);
    if (errText.includes("50007") || dmChanRes.status === 403) err.code = "DISCORD_DM_CLOSED";
    throw err;
  }

  const dmChannel = await dmChanRes.json();
  const msgRes = await fetch(`https://discord.com/api/v10/channels/${dmChannel.id}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bot ${botToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      embeds: [
        {
          title: "Astrebar Verification Code",
          description: `Use this OTP code to verify your phone number **${phoneDisplay}** on Astrebar.`,
          color: 0x93C572,
          fields: [
            { name: "OTP Code", value: `\`${code}\``, inline: true },
            { name: "Ref", value: `\`${refCode}\``, inline: true },
            { name: "Expires", value: "5 minutes", inline: true }
          ],
          footer: { text: "Astrebar Security · If you did not request this code, ignore this message." }
        }
      ]
    })
  });

  if (!msgRes.ok) {
    const errText = await msgRes.text();
    const err = new Error(`Discord DM send error (${msgRes.status}): ${errText}`);
    if (errText.includes("50007") || msgRes.status === 403) err.code = "DISCORD_DM_CLOSED";
    throw err;
  }

  return { channel: "discord_dm", deliveryMode: "discord_dm", destination: "Discord DM" };
}

async function assignDiscordAutoRole(userId, reason = "Astrebar Auto-Role") {
  const botToken = process.env.DISCORD_BOT_TOKEN || "";
  const guildId = process.env.DISCORD_GUILD_ID || "";
  const roleId = process.env.DISCORD_AUTO_ROLE_ID || "";
  if (!botToken || !guildId || !roleId || !userId) {
    return { ok: false, skipped: true };
  }

  const url = `https://discord.com/api/v10/guilds/${guildId}/members/${userId}/roles/${roleId}`;
  const headers = {
    Authorization: `Bot ${botToken}`,
    "X-Audit-Log-Reason": encodeURIComponent(reason)
  };

  try {
    let res = await fetch(url, { method: "PUT", headers });
    if (res.status === 429) {
      const retryData = await res.json().catch(() => ({}));
      const waitMs = Math.ceil((Number(retryData.retry_after) || 1) * 1000);
      await new Promise(resolve => setTimeout(resolve, waitMs));
      res = await fetch(url, { method: "PUT", headers });
    }
    if (res.status === 204 || res.ok) {
      console.log(`[Discord Auto-Role] Assigned role ${roleId} to member ${userId}`);
      return { ok: true };
    }
    const errText = await res.text();
    console.warn(`[Discord Auto-Role] Failed (${res.status}) for member ${userId}:`, errText);
    return { ok: false, status: res.status, error: errText };
  } catch (err) {
    console.warn(`[Discord Auto-Role] Error for member ${userId}:`, err.message);
    return { ok: false, error: err.message };
  }
}

function startDiscordAutoRoleGateway() {
  const botToken = process.env.DISCORD_BOT_TOKEN || "";
  const guildId = process.env.DISCORD_GUILD_ID || "";
  const autoRoleId = process.env.DISCORD_AUTO_ROLE_ID || "";

  if (!botToken || !guildId || !autoRoleId) {
    return;
  }
  if (typeof WebSocket !== "function") {
    console.warn("[Discord Auto-Role] Global WebSocket unavailable in this Node.js runtime; Gateway listener skipped.");
    return;
  }

  const DEFAULT_GATEWAY_URL = "wss://gateway.discord.gg/?v=10&encoding=json";
  const INTENTS = (1 << 0) | (1 << 1); // GUILDS | GUILD_MEMBERS

  let ws = null;
  let heartbeatTimer = null;
  let reconnectTimer = null;
  let seq = null;
  let sessionId = null;
  let resumeGatewayUrl = null;
  let lastAckReceived = true;
  let reconnectAttempts = 0;

  const clearTimers = () => {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  };

  const sendPayload = (payload) => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  };

  const scheduleReconnect = (delayMs) => {
    if (reconnectTimer) return;
    const wait = delayMs !== undefined
      ? delayMs
      : Math.min(30000, 1500 * Math.pow(2, Math.min(reconnectAttempts++, 5)));
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connect();
    }, wait);
  };

  const connect = () => {
    clearTimers();
    const targetUrl = (sessionId && resumeGatewayUrl) ? resumeGatewayUrl : DEFAULT_GATEWAY_URL;
    try {
      ws = new WebSocket(targetUrl);
    } catch (err) {
      console.warn("[Discord Auto-Role] Failed to create WebSocket:", err.message);
      scheduleReconnect();
      return;
    }

    ws.addEventListener("message", (event) => {
      let packet;
      try {
        packet = JSON.parse(typeof event.data === "string" ? event.data : String(event.data));
      } catch {
        return;
      }

      const { op, d, s, t } = packet;
      if (s !== null && s !== undefined) {
        seq = s;
      }

      if (op === 10) {
        // HELLO
        const intervalMs = Number(d && d.heartbeat_interval) || 41250;
        lastAckReceived = true;
        if (heartbeatTimer) clearInterval(heartbeatTimer);
        heartbeatTimer = setInterval(() => {
          if (!lastAckReceived) {
            console.warn("[Discord Auto-Role] Missed heartbeat ACK; reconnecting...");
            try { ws.close(4000, "Heartbeat timeout"); } catch {}
            return;
          }
          lastAckReceived = false;
          sendPayload({ op: 1, d: seq });
        }, intervalMs);

        if (sessionId && seq !== null) {
          sendPayload({
            op: 6,
            d: { token: botToken, session_id: sessionId, seq }
          });
        } else {
          sendPayload({
            op: 2,
            d: {
              token: botToken,
              intents: INTENTS,
              properties: {
                os: process.platform,
                browser: "astrebar",
                device: "astrebar"
              }
            }
          });
        }
      } else if (op === 11) {
        // HEARTBEAT ACK
        lastAckReceived = true;
      } else if (op === 1) {
        // Immediate heartbeat requested
        sendPayload({ op: 1, d: seq });
      } else if (op === 7) {
        // RECONNECT requested by Discord
        try { ws.close(4000, "Gateway requested reconnect"); } catch {}
      } else if (op === 9) {
        // INVALID SESSION
        const resumable = Boolean(d);
        if (!resumable) {
          sessionId = null;
          seq = null;
          resumeGatewayUrl = null;
        }
        try { ws.close(4000, "Invalid session"); } catch {}
      } else if (op === 0) {
        // DISPATCH
        if (t === "READY") {
          sessionId = d.session_id || null;
          resumeGatewayUrl = d.resume_gateway_url
            ? `${d.resume_gateway_url.replace(/\/+$/, "")}/?v=10&encoding=json`
            : null;
          reconnectAttempts = 0;
          const botTag = d.user ? `${d.user.username}` : "Bot";
          console.log(`[Discord Auto-Role] Gateway active (${botTag}) — auto-assigning role ${autoRoleId} in guild ${guildId}`);
        } else if (t === "RESUMED") {
          reconnectAttempts = 0;
          console.log("[Discord Auto-Role] Gateway session resumed");
        } else if (t === "GUILD_MEMBER_ADD") {
          if (d && String(d.guild_id) === String(guildId) && d.user && !d.user.bot) {
            const existingRoles = Array.isArray(d.roles) ? d.roles.map(String) : [];
            if (existingRoles.includes(String(autoRoleId))) {
              console.log(`[Discord Auto-Role] Member ${d.user.id} joined with role ${autoRoleId} already assigned`);
            } else {
              assignDiscordAutoRole(d.user.id, "Auto-role on Discord server join");
            }
          }
        }
      }
    });

    ws.addEventListener("close", (event) => {
      clearTimers();
      const code = event ? event.code : 0;
      if (code === 4014) {
        console.error(
          "[Discord Auto-Role] Gateway closed with 4014 (Disallowed Intents). Please enable 'Server Members Intent' in Discord Developer Portal -> Bot -> Privileged Gateway Intents."
        );
        return;
      }
      if (code === 4004) {
        console.error("[Discord Auto-Role] Gateway closed with 4004 (Authentication Failed). Check DISCORD_BOT_TOKEN.");
        return;
      }
      if (code === 4010 || code === 4011 || code === 4012 || code === 4013) {
        console.error(`[Discord Auto-Role] Gateway closed with fatal code ${code}; stopping auto-reconnect.`);
        return;
      }
      if (code === 4007 || code === 4009) {
        sessionId = null;
        seq = null;
        resumeGatewayUrl = null;
      }
      scheduleReconnect();
    });

    ws.addEventListener("error", (err) => {
      if (err && err.message) {
        console.warn("[Discord Auto-Role] WebSocket error:", err.message);
      }
    });
  };

  connect();
}

function isEmailProviderConfigured() {
  return Boolean(process.env.RESEND_API_KEY || (process.env.SMTP_USER && process.env.SMTP_PASS));
}

async function sendEmailOtp(toEmail, phoneDisplay, code, refCode) {
  const subject = `Astrebar Verification Code: ${code} (Ref: ${refCode})`;
  const textBody = `Your Astrebar OTP code to verify ${phoneDisplay} is: ${code}\nRef: ${refCode}\nThis code expires in 5 minutes.`;
  const htmlBody = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:460px;margin:0 auto;padding:24px;background:#FFFFFF;border:1px solid #E9E9E7;border-radius:8px;color:#37352F;">
      <div style="font-size:15px;font-weight:700;margin-bottom:14px;">Astrebar</div>
      <h2 style="font-size:20px;margin:0 0 8px;">Verify your phone number</h2>
      <p style="font-size:14px;color:#6B6963;margin:0 0 18px;">Use the 6-digit OTP below to confirm <strong>${phoneDisplay}</strong> on your Astrebar account.</p>
      <div style="background:#FBF3DB;border-radius:6px;padding:16px;text-align:center;margin-bottom:16px;">
        <div style="font-family:monospace;font-size:28px;font-weight:700;letter-spacing:0.25em;color:#1F1D1A;">${code}</div>
        <div style="font-size:12px;color:#A16207;margin-top:6px;">Ref: ${refCode} · Expires in 5 minutes</div>
      </div>
      <p style="font-size:12px;color:#8F8D88;margin:0;">If you didn't request this verification code, you can safely ignore this email.</p>
    </div>
  `;

  if (process.env.RESEND_API_KEY) {
    const fromAddr = process.env.SMTP_FROM || "Astrebar <onboarding@resend.dev>";
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ from: fromAddr, to: [toEmail], subject, text: textBody, html: htmlBody })
    });
    if (!res.ok) {
      throw new Error(`Resend API error (${res.status}): ${await res.text()}`);
    }
    return { channel: "email", deliveryMode: "email", destination: toEmail };
  }

  if (process.env.SMTP_USER && process.env.SMTP_PASS && nodemailer) {
    const host = process.env.SMTP_HOST || "smtp.gmail.com";
    const port = parseInt(process.env.SMTP_PORT || "465", 10);
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS.replace(/\s+/g, "")
      }
    });
    await transporter.sendMail({
      from: process.env.SMTP_FROM || `Astrebar <${process.env.SMTP_USER}>`,
      to: toEmail,
      subject,
      text: textBody,
      html: htmlBody
    });
    return { channel: "email", deliveryMode: "email", destination: toEmail };
  }

  console.log(`[Astrebar Email OTP - DEV MODE] To: ${toEmail} (Phone: ${phoneDisplay}) | Code: ${code} | Ref: ${refCode}`);
  return { channel: "email", deliveryMode: "dev", destination: toEmail };
}

async function deliverHybridPhoneOtp({ email, discordId, phoneDisplay, code, refCode }) {
  if (discordId) {
    try {
      return await sendDiscordDmOtp(discordId, phoneDisplay, code, refCode);
    } catch (err) {
      const hasRealEmail = email && !email.toLowerCase().endsWith("@discord.gg");
      if (err.code === "DISCORD_DM_CLOSED" && hasRealEmail && isEmailProviderConfigured()) {
        return await sendEmailOtp(email, phoneDisplay, code, refCode);
      }
      throw err;
    }
  }
  return await sendEmailOtp(email, phoneDisplay, code, refCode);
}

async function sendPasswordResetEmail(toEmail, code, refCode) {
  const subject = `Astrebar Password Reset Code: ${code} (Ref: ${refCode})`;
  const textBody = `Your Astrebar password reset OTP code is: ${code}\nRef: ${refCode}\nThis code expires in 5 minutes.\nIf you did not request a password reset, please ignore this email.`;
  const htmlBody = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:460px;margin:0 auto;padding:24px;background:#FFFFFF;border:1px solid #E9E9E7;border-radius:8px;color:#37352F;">
      <div style="font-size:15px;font-weight:700;margin-bottom:14px;">Astrebar</div>
      <h2 style="font-size:20px;margin:0 0 8px;">Reset your password</h2>
      <p style="font-size:14px;color:#6B6963;margin:0 0 18px;">Enter the 6-digit verification code below to reset the password for <strong>${toEmail}</strong>.</p>
      <div style="background:#FBF3DB;border-radius:6px;padding:16px;text-align:center;margin-bottom:16px;">
        <div style="font-family:monospace;font-size:28px;font-weight:700;letter-spacing:0.25em;color:#1F1D1A;">${code}</div>
        <div style="font-size:12px;color:#A16207;margin-top:6px;">Ref: ${refCode} · Expires in 5 minutes</div>
      </div>
      <p style="font-size:12px;color:#8F8D88;margin:0;">If you didn't request a password reset, you can safely ignore this email.</p>
    </div>
  `;

  if (process.env.RESEND_API_KEY) {
    const fromAddr = process.env.SMTP_FROM || "Astrebar <onboarding@resend.dev>";
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ from: fromAddr, to: [toEmail], subject, text: textBody, html: htmlBody })
    });
    if (!res.ok) {
      throw new Error(`Resend API error (${res.status}): ${await res.text()}`);
    }
    return { channel: "email", deliveryMode: "email", destination: toEmail };
  }

  if (process.env.SMTP_USER && process.env.SMTP_PASS && nodemailer) {
    const host = process.env.SMTP_HOST || "smtp.gmail.com";
    const port = parseInt(process.env.SMTP_PORT || "465", 10);
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS.replace(/\s+/g, "")
      }
    });
    await transporter.sendMail({
      from: process.env.SMTP_FROM || `Astrebar <${process.env.SMTP_USER}>`,
      to: toEmail,
      subject,
      text: textBody,
      html: htmlBody
    });
    return { channel: "email", deliveryMode: "email", destination: toEmail };
  }

  console.log(`[Astrebar Password Reset OTP - DEV MODE] To: ${toEmail} | Code: ${code} | Ref: ${refCode}`);
  return { channel: "email", deliveryMode: "dev", destination: toEmail };
}

async function deliverPasswordResetOtp({ email, discordId, code, refCode }) {
  const hasRealEmail = email && !email.toLowerCase().endsWith("@discord.gg");
  if (hasRealEmail) {
    return await sendPasswordResetEmail(email, code, refCode);
  }
  if (discordId) {
    return await sendDiscordDmOtp(discordId, "Password Reset", code, refCode);
  }
  return await sendPasswordResetEmail(email, code, refCode);
}

function base32Encode(buffer) {
  let bits = 0;
  let value = 0;
  let output = "";
  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8) | buffer[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function base32Decode(str) {
  const cleaned = String(str || "").toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (let i = 0; i < cleaned.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

function generateTotpSecret() {
  return base32Encode(crypto.randomBytes(20));
}

function formatSecretKey(secret) {
  return String(secret || "").replace(/(.{4})/g, "$1 ").trim();
}

function generateTotpCode(secret, stepOffset = 0, period = 30, nowMs = Date.now()) {
  const key = base32Decode(secret);
  const counter = Math.floor(nowMs / 1000 / period) + stepOffset;
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  counterBuf.writeUInt32BE(counter >>> 0, 4);

  const hmac = crypto.createHmac("sha1", key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  return String(binary % 1000000).padStart(6, "0");
}

function verifyTotpCode(secret, token, window = 1) {
  const cleaned = String(token || "").replace(/\D/g, "");
  if (cleaned.length !== 6 || !secret) return false;
  const tokenBuf = Buffer.from(cleaned, "utf8");
  for (let offset = -window; offset <= window; offset++) {
    const expected = generateTotpCode(secret, offset);
    const expectedBuf = Buffer.from(expected, "utf8");
    if (crypto.timingSafeEqual(tokenBuf, expectedBuf)) {
      return true;
    }
  }
  return false;
}

function createLoginChallenge(userPayload, secret) {
  const challengeToken = crypto.randomBytes(24).toString("hex");
  pendingLoginChallenges.set(challengeToken, {
    userPayload,
    secret,
    expiresAt: Date.now() + 5 * 60 * 1000
  });
  return challengeToken;
}

const VALID_SERVICE_BRANCHES = new Set(["", "army", "navy", "airforce", "police"]);

function normalizeServiceBranch(val) {
  const v = String(val || "").trim().toLowerCase();
  return VALID_SERVICE_BRANCHES.has(v) ? v : "";
}

function buildPublicUser(u) {
  return {
    id: u.id,
    discord_id: u.discord_id || "",
    email: u.email,
    full_name: u.full_name,
    avatar_url: u.avatar_url || "",
    phone_number: u.phone_number || "",
    phone_verified: Boolean(u.phone_verified && u.phone_number),
    role: u.role || "student",
    service_branch: normalizeServiceBranch(u.service_branch),
    branch_onboarded: Boolean(u.branch_onboarded),
    two_factor_enabled: Boolean(u.two_factor_enabled && u.two_factor_secret),
    language: u.language || "en",
    theme: u.theme || "system",
    preferences: typeof u.preferences === "string"
      ? JSON.parse(u.preferences)
      : (u.preferences || { examReminders: true, timerChime: true, autoSave: true })
  };
}

async function findUserAccount(email, discordId, pool) {
  if (pool && (email || discordId)) {
    const [rows] = await pool.query(
      "SELECT * FROM users WHERE (discord_id IS NOT NULL AND discord_id != '' AND discord_id = ?) OR (email IS NOT NULL AND LOWER(email) = LOWER(?)) LIMIT 1",
      [discordId || "", email || ""]
    );
    if (rows.length > 0) return rows[0];
  }
  const users = loadUsers();
  return users.find(
    (u) =>
      (discordId && u.discord_id === discordId) ||
      (email && u.email && u.email.toLowerCase() === email.toLowerCase())
  ) || null;
}

const PORT = process.env.PORT || 3000;
const BASE_DIR = __dirname;
const USERS_FILE = path.join(BASE_DIR, ".users_data.json");
const STUDY_PROGRESS_FILE = path.join(BASE_DIR, ".study_progress.json");
const MOCK_TESTS_FILE = path.join(BASE_DIR, "mock_tests_data.json");
const PRACTICE_LESSONS_FILE = path.join(BASE_DIR, "practice_lessons_data.json");

let dbPool = null;

async function getDbPool() {
  if (dbPool) return dbPool;
  try {
    dbPool = mysql.createPool({
      host: process.env.DB_HOST || "localhost",
      port: parseInt(process.env.DB_PORT || "3306", 10),
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD || "",
      database: process.env.DB_NAME || "astrebar",
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });
    await dbPool.query("SELECT 1");
    console.log("Connected to MySQL database (astrebar)");
    return dbPool;
  } catch (err) {
    console.warn("MySQL pool connection warning (using local fallback store):", err.message);
    dbPool = null;
    return null;
  }
}

getDbPool().catch(() => { });

function loadUsers() {
  try {
    if (fs.existsSync(USERS_FILE)) {
      return JSON.parse(fs.readFileSync(USERS_FILE, "utf8"));
    }
  } catch (e) {
    console.error("Error reading users file:", e);
  }
  return [];
}

function saveUsers(users) {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), "utf8");
  } catch (e) {
    console.error("Error saving users file:", e);
  }
}

function defaultStudyProgress() {
  return {
    completedMocks: {},
    bookmarkedMocks: [],
    checklistByBranch: {},
    focusSessions: [],
    mistakes: [],
    quizStats: { totalAnswered: 0, totalCorrect: 0 },
    studyDates: [],
    examDates: {}
  };
}

function normalizeStudyProgress(raw) {
  const base = defaultStudyProgress();
  if (!raw || typeof raw !== "object") return base;
  return {
    completedMocks: raw.completedMocks && typeof raw.completedMocks === "object" && !Array.isArray(raw.completedMocks) ? raw.completedMocks : {},
    bookmarkedMocks: Array.isArray(raw.bookmarkedMocks) ? [...new Set(raw.bookmarkedMocks.map(String))] : [],
    checklistByBranch: raw.checklistByBranch && typeof raw.checklistByBranch === "object" && !Array.isArray(raw.checklistByBranch) ? raw.checklistByBranch : {},
    focusSessions: Array.isArray(raw.focusSessions) ? raw.focusSessions.slice(0, 200) : [],
    mistakes: Array.isArray(raw.mistakes) ? raw.mistakes.slice(0, 200) : [],
    quizStats: {
      totalAnswered: Math.max(0, Number(raw.quizStats?.totalAnswered) || 0),
      totalCorrect: Math.max(0, Number(raw.quizStats?.totalCorrect) || 0)
    },
    studyDates: Array.isArray(raw.studyDates) ? [...new Set(raw.studyDates.map(String))].sort().slice(-365) : [],
    examDates: raw.examDates && typeof raw.examDates === "object" && !Array.isArray(raw.examDates) ? raw.examDates : {}
  };
}

function getStudyProgressKey(email, discordId) {
  const cleanEmail = String(email || "").trim().toLowerCase();
  const cleanDiscord = String(discordId || "").trim();
  if (cleanDiscord) return `discord:${cleanDiscord}`;
  if (cleanEmail) return `email:${cleanEmail}`;
  return "";
}

function loadStudyProgressMap() {
  try {
    if (fs.existsSync(STUDY_PROGRESS_FILE)) {
      return JSON.parse(fs.readFileSync(STUDY_PROGRESS_FILE, "utf8")) || {};
    }
  } catch (e) {
    console.error("Error reading study progress file:", e);
  }
  return {};
}

function saveStudyProgressMap(map) {
  try {
    fs.writeFileSync(STUDY_PROGRESS_FILE, JSON.stringify(map, null, 2), "utf8");
  } catch (e) {
    console.error("Error saving study progress file:", e);
  }
}

function loadMockTestsJson() {
  try {
    if (fs.existsSync(MOCK_TESTS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(MOCK_TESTS_FILE, "utf8"));
      if (Array.isArray(parsed)) {
        return parsed.map((item, idx) => ({
          ...item,
          id: item.id !== undefined ? item.id : idx + 1
        }));
      }
    }
  } catch (e) {
    console.error("Error reading mock tests file:", e);
  }
  return [];
}

function saveMockTestsJson(list) {
  try {
    fs.writeFileSync(MOCK_TESTS_FILE, JSON.stringify(list, null, 2), "utf8");
  } catch (e) {
    console.error("Error saving mock tests file:", e);
  }
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash) return false;
  if (storedHash.includes(":")) {
    const [salt, key] = storedHash.split(":");
    const derived = crypto.scryptSync(password, salt, 64);
    const keyBuf = Buffer.from(key, "hex");
    return keyBuf.length === derived.length && crypto.timingSafeEqual(keyBuf, derived);
  }
  return storedHash === crypto.createHash("sha256").update(password).digest("hex");
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => { body += chunk; });
    req.on("end", () => {
      try {
        resolve(JSON.parse(body || "{}"));
      } catch (e) {
        reject(e);
      }
    });
  });
}

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=UTF-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  res.end(JSON.stringify(data));
}

const MIME_TYPES = {
  ".html": "text/html; charset=UTF-8",
  ".css": "text/css; charset=UTF-8",
  ".js": "application/javascript; charset=UTF-8",
  ".json": "application/json; charset=UTF-8",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".pdf": "application/pdf",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
  ".bin": "application/octet-stream",
  ".ktx2": "image/ktx2"
};

const DEFAULT_PRACTICE_LESSONS = [
  {
    id: "lesson-1",
    en: {
      title: "Lesson 1: Analytical Number Series & General Ability",
      subtitle: "General Ability • 10 Questions",
      summaryTitle: "Core Concept: Patterns, Ratios, Speed & Logic",
      summaryText: "When numbers grow steadily without sudden jumps, check first- and second-level differences or multiply-and-add patterns. For word problems, convert units consistently before solving speed, percentage, work-rate, or set equations.",
      questions: [
        { q: "Find the next number in the sequence: 4, 9, 19, 39, 79, ___", options: ["119", "149", "159", "169"], answer: 2, explanation: "Each term doubles the previous term and adds 1: (4×2)+1 = 9, (9×2)+1 = 19, (19×2)+1 = 39, (39×2)+1 = 79, so (79×2)+1 = 159." },
        { q: "A patrol car travels 120 km in 1 hour 30 minutes. What is its average speed in km/h?", options: ["75 km/h", "80 km/h", "85 km/h", "90 km/h"], answer: 1, explanation: "1 hour 30 minutes = 1.5 hours. Average speed = 120 km ÷ 1.5 hours = 80 km/h." },
        { q: "A tactical vest originally costs 2,400 THB and is discounted by 15%. What is the sale price?", options: ["1,960 THB", "2,040 THB", "2,100 THB", "2,160 THB"], answer: 1, explanation: "15% of 2,400 = 360 THB. Sale price = 2,400 − 360 = 2,040 THB." },
        { q: "A squad has male to female officers in a ratio of 5 : 3. If there are 40 officers in total, how many are female?", options: ["12", "15", "18", "25"], answer: 1, explanation: "Total parts = 5 + 3 = 8. Female officers = (3 ÷ 8) × 40 = 15." },
        { q: "Find the next number in the sequence: 3, 6, 11, 18, 27, ___", options: ["34", "36", "38", "40"], answer: 2, explanation: "The differences between consecutive terms increase by 2 each step: +3, +5, +7, +9, +11. So 27 + 11 = 38." },
        { q: "If 3x + 7 = 28, what is the value of 2x − 4?", options: ["10", "12", "14", "16"], answer: 0, explanation: "3x = 28 − 7 = 21, so x = 7. Substituting into 2x − 4 gives 2(7) − 4 = 10." },
        { q: "Officer A can complete a report in 6 hours, and Officer B can complete it in 3 hours. Working together, how long will they take?", options: ["1.5 hours", "2 hours", "2.5 hours", "3 hours"], answer: 1, explanation: "Combined rate = 1/6 + 1/3 = 3/6 = 1/2 report per hour, so together they take 2 hours." },
        { q: "Exam applicants increased from 500 last year to 625 this year. What is the percentage increase?", options: ["15%", "20%", "25%", "30%"], answer: 2, explanation: "% Change = [(625 − 500) ÷ 500] × 100 = (125 ÷ 500) × 100 = 25%." },
        { q: "Five fitness test scores are 72, 78, 84, 86, and 80. What is the arithmetic mean?", options: ["78", "80", "82", "84"], answer: 1, explanation: "Sum = 72 + 78 + 84 + 86 + 80 = 400. Mean = 400 ÷ 5 = 80." },
        { q: "Out of 50 cadets, 30 passed Swimming, 28 passed Running, and 10 passed both. How many passed neither?", options: ["2", "4", "8", "12"], answer: 0, explanation: "Passed at least one = 30 + 28 − 10 = 48. Therefore, passed neither = 50 − 48 = 2." }
      ]
    },
    th: {
      title: "บทที่ 1: อนุกรมตัวเลขและความสามารถทั่วไป",
      subtitle: "ความสามารถทั่วไป • 10 ข้อ",
      summaryTitle: "หลักสำคัญ: อนุกรม อัตราส่วน ความเร็ว และตรรกะ",
      summaryText: "เมื่อตัวเลขเพิ่มขึ้นอย่างสม่ำเสมอให้หาผลต่างชั้นที่ 1–2 หรือรูปแบบคูณแล้วบวก ส่วนโจทย์ปัญหาให้แปลงหน่วยให้ตรงกันก่อนคำนวณความเร็ว ร้อยละ อัตราการทำงาน หรือโจทย์เซต",
      questions: [
        { q: "จงหาตัวเลขถัดไปในอนุกรม: 4, 9, 19, 39, 79, ___", options: ["119", "149", "159", "169"], answer: 2, explanation: "แต่ละพจน์เกิดจากการนำพจน์ก่อนหน้าคูณ 2 แล้วบวก 1: (4×2)+1 = 9, (9×2)+1 = 19, (19×2)+1 = 39, (39×2)+1 = 79 ดังนั้น (79×2)+1 = 159" },
        { q: "รถสายตรวจแล่นได้ระยะทาง 120 กิโลเมตร ในเวลา 1 ชั่วโมง 30 นาที ความเร็วเฉลี่ยของรถคันนี้คือกี่กิโลเมตรต่อชั่วโมง?", options: ["75 กม./ชม.", "80 กม./ชม.", "85 กม./ชม.", "90 กม./ชม."], answer: 1, explanation: "1 ชั่วโมง 30 นาที = 1.5 ชั่วโมง ดังนั้น ความเร็วเฉลี่ย = 120 กม. ÷ 1.5 ชม. = 80 กม./ชม." },
        { q: "เสื้อเกราะยุทธวิธีราคาปกติ 2,400 บาท ลดราคา 15% จะต้องจ่ายเงินกี่บาท?", options: ["1,960 บาท", "2,040 บาท", "2,100 บาท", "2,160 บาท"], answer: 1, explanation: "ส่วนลด 15% ของ 2,400 = 360 บาท ราคาหลังหักส่วนลด = 2,400 − 360 = 2,040 บาท" },
        { q: "หน่วยปฏิบัติการมีตำรวจชายต่อหญิงในอัตราส่วน 5 : 3 หากมีกำลังพลทั้งหมด 40 นาย จะมีตำรวจหญิงกี่นาย?", options: ["12 นาย", "15 นาย", "18 นาย", "25 นาย"], answer: 1, explanation: "อัตราส่วนรวม = 5 + 3 = 8 ส่วน จำนวนตำรวจหญิง = (3 ÷ 8) × 40 = 15 นาย" },
        { q: "จงหาตัวเลขถัดไปในอนุกรม: 3, 6, 11, 18, 27, ___", options: ["34", "36", "38", "40"], answer: 2, explanation: "ผลต่างระหว่างพจน์ติดกันเพิ่มขึ้นทีละ 2 คือ +3, +5, +7, +9, +11 ดังนั้น 27 + 11 = 38" },
        { q: "ถ้า 3x + 7 = 28 แล้วค่าของ 2x − 4 เท่ากับข้อใด?", options: ["10", "12", "14", "16"], answer: 0, explanation: "3x = 28 − 7 = 21 จะได้ x = 7 นำไปแทนค่าใน 2x − 4 = 2(7) − 4 = 10" },
        { q: "เจ้าหน้าที่ ก ทำรายงานเสร็จใน 6 ชั่วโมง เจ้าหน้าที่ ข ทำเสร็จใน 3 ชั่วโมง หากช่วยกันทำจะเสร็จในกี่ชั่วโมง?", options: ["1.5 ชั่วโมง", "2 ชั่วโมง", "2.5 ชั่วโมง", "3 ชั่วโมง"], answer: 1, explanation: "อัตรารวมต่อชั่วโมง = 1/6 + 1/3 = 3/6 = 1/2 งาน/ชม. ดังนั้นช่วยกันทำจะใช้เวลา 2 ชั่วโมง" },
        { q: "จำนวนผู้สมัครสอบเพิ่มขึ้นจาก 500 คน ในปีก่อน เป็น 625 คน ในปีนี้ คิดเป็นเพิ่มขึ้นกี่เปอร์เซ็นต์?", options: ["15%", "20%", "25%", "30%"], answer: 2, explanation: "ร้อยละที่เพิ่มขึ้น = [(625 − 500) ÷ 500] × 100 = (125 ÷ 500) × 100 = 25%" },
        { q: "คะแนนทดสอบสมรรถภาพ 5 ครั้ง คือ 72, 78, 84, 86 และ 80 คะแนนเฉลี่ยคือข้อใด?", options: ["78", "80", "82", "84"], answer: 1, explanation: "ผลรวม = 72 + 78 + 84 + 86 + 80 = 400 ค่าเฉลี่ย = 400 ÷ 5 = 80" },
        { q: "จากผู้เข้าสอบ 50 คน สอบผ่านว่ายน้ำ 30 คน สอบผ่านวิ่ง 28 คน และผ่านทั้งสองอย่าง 10 คน จะมีคนที่ไม่ผ่านทั้งสองอย่างกี่คน?", options: ["2 คน", "4 คน", "8 คน", "12 คน"], answer: 0, explanation: "ผู้ที่ผ่านอย่างน้อยหนึ่งอย่าง = 30 + 28 − 10 = 48 คน ดังนั้นไม่ผ่านทั้งสองอย่าง = 50 − 48 = 2 คน" }
      ]
    }
  },
  {
    id: "lesson-2",
    en: {
      title: "Lesson 2: Criminal Law & Police Act Essentials",
      subtitle: "Law & Police Act • 10 Questions",
      summaryTitle: "Core Concept: Criminal Liability, Defense & Procedure",
      summaryText: "Focus on core Thai Criminal Code rules (intent, negligence, attempt, self-defense, necessity, age thresholds) and Criminal Procedure rules (warrants, flagrant offenses, and suspect rights).",
      questions: [
        { q: "Which condition is required for an act to qualify as lawful self-defense?", options: ["The threat has already ended an hour ago", "The danger is unlawful and imminent", "Any level of force is allowed regardless of threat", "A written permit was obtained beforehand"], answer: 1, explanation: "Lawful self-defense requires an immediate (imminent) unlawful danger and a proportionate defensive response." },
        { q: "When can an officer conduct an arrest without a prior court warrant?", options: ["Whenever a neighbor makes an unverified rumor", "When the suspect is caught committing a flagrant offense", "Only on weekdays between 08:00 and 16:00", "Never under any circumstances"], answer: 1, explanation: "An arrest without a warrant is permitted when a person is caught in the act (flagrante delicto) or under urgent statutory exceptions." },
        { q: "Under the Thai Criminal Code (Section 73), a child of what age is exempt from criminal punishment?", options: ["Not over 10 years old", "Not over 12 years old", "Not over 15 years old", "Not over 18 years old"], answer: 1, explanation: "Under the amended Section 73 of the Thai Criminal Code, a child not over 12 years of age shall not be punished for committing an offense." },
        { q: "Under Section 59, committing an act without intent but failing to exercise the care a reasonable person would in the same situation is called what?", options: ["Premeditation", "Provocation", "Negligence", "Necessity"], answer: 2, explanation: "Section 59 defines negligence as acting without intent, yet without the care that a person of ordinary prudence would exercise under such circumstances." },
        { q: "Under Section 80 of the Thai Criminal Code, what punishment generally applies to an attempted offense?", options: ["One-half (1/2) of the prescribed penalty", "Two-thirds (2/3) of the prescribed penalty", "Full penalty without reduction", "Warning only"], answer: 1, explanation: "Section 80 stipulates that whoever attempts to commit an offense shall generally be liable to two-thirds (2/3) of the punishment prescribed by law." },
        { q: "As a general rule under the Criminal Procedure Code, what is required before searching a private residence?", options: ["A search warrant issued by a court", "Only a verbal notice to a neighbor", "An email sent to the district office", "No authorization is ever needed"], answer: 0, explanation: "Searching a private place generally requires a judicial search warrant unless strict statutory exceptions (such as hot pursuit or flagrant offense inside) apply." },
        { q: "Under Section 18 of the Thai Criminal Code, which of the following is the most severe statutory criminal punishment?", options: ["Forfeiture of property", "Fine", "Confinement", "Death penalty"], answer: 3, explanation: "Section 18 lists the five criminal punishments in order of severity: death, imprisonment, confinement, fine, and forfeiture of property." },
        { q: "Under Section 86, a Supporter who aids or facilitates an offense before or during its commission faces what fraction of the prescribed punishment?", options: ["One-third (1/3)", "One-half (1/2)", "Two-thirds (2/3)", "Double the penalty"], answer: 2, explanation: "Under Section 86 of the Thai Criminal Code, a supporter (ผู้สนับสนุน) is liable to two-thirds (2/3) of the punishment prescribed for the offense." },
        { q: "Under Section 83 of the Criminal Procedure Code, what must an arresting officer inform the suspect immediately upon arrest?", options: ["Only the location of the nearest hospital", "The charge and the right to remain silent or contact a lawyer/trusted person", "The officer's home address", "Nothing until arriving at court"], answer: 1, explanation: "Officers must inform the arrested person of the charge, show the warrant if any, and notify them of their right to remain silent and to contact a lawyer or trusted person." },
        { q: "Acting under unavoidable compulsion to save oneself or another from imminent danger not caused by one's own fault is known as what?", options: ["Act of necessity (Section 67)", "Self-defense (Section 68)", "Attempted offense (Section 80)", "Instigation (Section 84)"], answer: 0, explanation: "Section 67 governs acts of necessity (กระทำด้วยความจำเป็น), which excuse punishment when escaping unavoidable imminent danger not created by one's own fault." }
      ]
    },
    th: {
      title: "บทที่ 2: หลักกฎหมายอาญาและ พ.ร.บ. ตำรวจ",
      subtitle: "กฎหมายและ พ.ร.บ. ตำรวจ • 10 ข้อ",
      summaryTitle: "หลักสำคัญ: ความรับผิดทางอาญา การป้องกัน และวิธีพิจารณาความอาญา",
      summaryText: "ทบทวนหลักกฎหมายอาญาที่ออกสอบประจำ เช่น เจตนา ประมาท พยายามกระทำความผิด การป้องกันโดยชอบด้วยกฎหมาย ความจำเป็น เกณฑ์อายุ และหลักการจับ-ค้นตาม ป.วิ.อาญา",
      questions: [
        { q: "ข้อใดคือเงื่อนไขสำคัญของการกระทำที่ถือเป็นการป้องกันโดยชอบด้วยกฎหมาย?", options: ["ภยันตรายนั้นได้ผ่านพ้นไปแล้วหนึ่งชั่วโมง", "มีภยันตรายอันละเมิดต่อกฎหมายและใกล้จะถึง", "สามารถใช้กำลังระดับใดก็ได้โดยไม่ต้องคำนึงถึงเหตุ", "ต้องได้รับใบอนุญาตเป็นลายลักษณ์อักษรล่วงหน้า"], answer: 1, explanation: "การป้องกันโดยชอบด้วยกฎหมาย (มาตรา 68) ต้องมีภยันตรายอันละเมิดต่อกฎหมายที่ใกล้จะถึง และต้องกระทำพอสมควรแก่เหตุ" },
        { q: "เจ้าพนักงานตำรวจสามารถจับกุมผู้ต้องสงสัยโดยไม่มีหมายจับของศาลได้ในกรณีใด?", options: ["เมื่อเพื่อนบ้านเล่าลือโดยไม่มีหลักฐานยืนยัน", "เมื่อพบการกระทำความผิดซึ่งหน้า", "เฉพาะวันทำการระหว่างเวลา 08:00 ถึง 16:00 น.", "ไม่สามารถทำได้ในทุกกรณี"], answer: 1, explanation: "การจับกุมโดยไม่มีหมายจับทำได้เมื่อบุคคลนั้นกระทำความผิดซึ่งหน้า หรือมีเหตุจำเป็นเร่งด่วนตามที่ประมวลกฎหมายวิธีพิจารณาความอาญากำหนด" },
        { q: "ตามประมวลกฎหมายอาญาฉบับแก้ไขเพิ่มเติม (มาตรา 73) เด็กอายุไม่เกินกี่ปีกระทำความผิดไม่ต้องรับโทษ?", options: ["ไม่เกิน 10 ปี", "ไม่เกิน 12 ปี", "ไม่เกิน 15 ปี", "ไม่เกิน 18 ปี"], answer: 1, explanation: "ตามประมวลกฎหมายอาญา มาตรา 73 (แก้ไข พ.ศ. 2565) เด็กอายุยังไม่เกิน 12 ปี กระทำการอันกฎหมายบัญญัติเป็นความผิด เด็กนั้นไม่ต้องรับโทษ" },
        { q: "ตามมาตรา 59 การกระทำโดยมิใช่เจตนา แต่ปราศจากความระมัดระวังซึ่งบุคคลในภาวะเช่นนั้นจักต้องมีตามวิสัยและพฤติการณ์ เรียกว่าอะไร?", options: ["การไตร่ตรองไว้ก่อน", "การบันดาลโทสะ", "การกระทำโดยประมาท", "การกระทำด้วยความจำเป็น"], answer: 2, explanation: "มาตรา 59 วรรคสี่ นิยาม 'การกระทำโดยประมาท' ว่าเป็นการกระทำความผิดมิใช่โดยเจตนา แต่กระทำโดยปราศจากความระมัดระวังตามวิสัยและพฤติการณ์" },
        { q: "ตามมาตรา 80 ผู้พยายามกระทำความผิด โดยหลักทั่วไปต้องระวางโทษตามข้อใด?", options: ["กึ่งหนึ่ง (1/2) ของโทษที่กฎหมายกำหนด", "สองในสามส่วน (2/3) ของโทษที่กฎหมายกำหนด", "รับโทษเต็มอัตราโดยไม่ลดโทษ", "ว่ากล่าวตักเตือนเท่านั้น"], answer: 1, explanation: "มาตรา 80 บัญญัติว่าผู้ใดพยายามกระทำความผิด ผู้นั้นต้องระวางโทษสองในสามส่วนของโทษที่กฎหมายกำหนดไว้สำหรับความผิดนั้น" },
        { q: "โดยหลักทั่วไปตามประมวลกฎหมายวิธีพิจารณาความอาญา การเข้าค้นในที่รโหฐานจะต้องมีสิ่งใด?", options: ["หมายค้นที่ออกโดยศาล", "คำบอกเล่าจากเพื่อนบ้านเท่านั้น", "จดหมายแจ้งไปยังที่ว่าการอำเภอ", "ไม่จำเป็นต้องขออนุญาตใดๆ"], answer: 0, explanation: "การค้นในที่รโหฐานโดยหลักต้องมีคำสั่งหรือหมายค้นของศาล เว้นแต่เข้าข้อยกเว้นเร่งด่วนที่กฎหมายบัญญัติไว้ชัดเจน" },
        { q: "ตามมาตรา 18 แห่งประมวลกฎหมายอาญา โทษทางอาญาที่หนักที่สุดคือข้อใด?", options: ["ริบทรัพย์สิน", "ปรับ", "กักขัง", "ประหารชีวิต"], answer: 3, explanation: "มาตรา 18 กำหนดโทษสำหรับลงแก่ผู้กระทำความผิด 5 สถาน เรียงจากหนักไปเบา คือ ประหารชีวิต จำคุก กักขัง ปรับ และริบทรัพย์สิน" },
        { q: "ตามมาตรา 86 ผู้สนับสนุนการกระทำความผิดต้องระวางโทษกี่ส่วนของโทษที่กำหนดไว้สำหรับความผิดนั้น?", options: ["หนึ่งในสามส่วน (1/3)", "กึ่งหนึ่ง (1/2)", "สองในสามส่วน (2/3)", "สองเท่าของโทษปกติ"], answer: 2, explanation: "มาตรา 86 กำหนดให้ผู้สนับสนุนต้องระวางโทษสองในสามส่วนของโทษที่กำหนดไว้สำหรับความผิดที่สนับสนุนนั้น" },
        { q: "ตาม ป.วิ.อาญา มาตรา 83 เมื่อเจ้าพนักงานทำการจับกุมผู้ต้องหา ต้องแจ้งสิ่งใดให้ผู้ถูกจับทราบทันที?", options: ["แจ้งเฉพาะที่ตั้งโรงพยาบาลใกล้เคียง", "แจ้งข้อกล่าวหา สิทธิที่จะไม่ให้การ และสิทธิในการพบทนายความหรือผู้ไว้วางใจ", "แจ้งที่อยู่ส่วนตัวของเจ้าพนักงาน", "ไม่ต้องแจ้งใดๆ จนกว่าจะถึงศาล"], answer: 1, explanation: "มาตรา 83 กำหนดให้แจ้งข้อกล่าวหา แสดงหมายจับ (ถ้ามี) และแจ้งสิทธิที่จะไม่ให้การ รวมถึงสิทธิพบและปรึกษาทนายความหรือแจ้งญาติ" },
        { q: "การกระทำเพื่อให้พ้นจากภยันตรายที่ใกล้จะถึงและไม่สามารถหลีกเลี่ยงให้พ้นโดยวิธีอื่นใดได้ โดยภยันตรายนั้นตนมิได้ก่อให้เกิดขึ้นเพราะความผิดของตน เรียกว่าอะไร?", options: ["การกระทำด้วยความจำเป็น (มาตรา 67)", "การป้องกันโดยชอบ (มาตรา 68)", "การพยายามกระทำความผิด (มาตรา 80)", "การใช้ให้กระทำความผิด (มาตรา 84)"], answer: 0, explanation: "มาตรา 67 บัญญัติเรื่อง 'การกระทำด้วยความจำเป็น' ซึ่งผู้กระทำไม่ต้องรับโทษหากทำพอสมควรแก่เหตุเพื่อพ้นภยันตรายที่หลีกเลี่ยงไม่ได้" }
      ]
    }
  },
  {
    id: "lesson-3",
    en: {
      title: "Lesson 3: English Grammar & Usage",
      subtitle: "English • 10 Questions",
      summaryTitle: "Core Concept: Conditionals, Tenses, Agreement & Usage",
      summaryText: "Uniformed service English exams heavily test If-Clauses (Types 1–3), tense sequencing, subject-verb agreement ('Each of', 'Neither...nor'), passive voice, gerunds, vocabulary, and polite conversation.",
      questions: [
        { q: "If I ___ the commanding officer, I would improve the training schedule immediately.", options: ["am", "was", "were", "have been"], answer: 2, explanation: "If-Clause Type 2 (unreal present) uses 'were' for all subjects in formal exam English: 'If I were..., I would + V.inf'." },
        { q: "Each of the cadets ___ required to complete the 1,000-meter run before Friday.", options: ["are", "is", "were", "have"], answer: 1, explanation: "'Each of + plural noun' takes a singular verb ('is'), because the head subject is 'Each'." },
        { q: "By the time the rescue unit arrived, the civilians ___ to higher ground.", options: ["move", "have moved", "had moved", "will move"], answer: 2, explanation: "An action completed before another past action ('arrived') requires Past Perfect ('had + V.3')." },
        { q: "The official exam results ___ announced on the website tomorrow morning.", options: ["will", "will be", "are being", "have been"], answer: 1, explanation: "Future Passive Voice uses 'will be + V.3' because the results receive the action of being announced." },
        { q: "She is responsible ___ coordinating the morning physical drill.", options: ["at", "with", "for", "on"], answer: 2, explanation: "The correct adjective-preposition collocation is 'responsible for + noun / V-ing'." },
        { q: "If the patrol had arrived five minutes earlier, they ___ the suspect.", options: ["caught", "will catch", "would catch", "would have caught"], answer: 3, explanation: "If-Clause Type 3 (unreal past) follows: If + Past Perfect (had + V.3), Subject + would have + V.3." },
        { q: "The candidates look forward to ___ their academy uniforms.", options: ["wear", "wearing", "wore", "worn"], answer: 1, explanation: "In 'look forward to', 'to' is a preposition, so it must be followed by a gerund (V-ing): 'wearing'." },
        { q: "Neither the squad leader nor the trainees ___ late for inspection yesterday.", options: ["is", "was", "were", "has been"], answer: 2, explanation: "With 'Neither...nor', the verb agrees with the nearer subject ('the trainees' — plural) and 'yesterday' requires past tense ('were')." },
        { q: "The officer gave a very 'concise' briefing before the operation. What is the closest meaning of 'concise'?", options: ["brief and clear", "lengthy and detailed", "confusing", "delayed"], answer: 0, explanation: "'Concise' means expressing much in few words — brief, clear, and to the point." },
        { q: "A: 'Would you mind turning down the radio?' — B: '___'", options: ["Yes, please do.", "Not at all. I'll lower it right now.", "Never mind, it's broken.", "You're welcome."], answer: 1, explanation: "Replying 'Not at all' to 'Would you mind...?' means 'I don't mind at all — I am happy to do it.'" }
      ]
    },
    th: {
      title: "บทที่ 3: ไวยากรณ์และการใช้ภาษาอังกฤษ",
      subtitle: "ภาษาอังกฤษ • 10 ข้อ",
      summaryTitle: "หลักสำคัญ: If-Clause, Tenses, Subject-Verb Agreement และบทสนทนา",
      summaryText: "ข้อสอบภาษาอังกฤษสายตำรวจและเตรียมทหารออกเรื่อง If-Clause, การเรียง Tense, Passive Voice, ความสอดคล้องของประธาน-กริยา, Gerund, คำศัพท์ และบทสนทนาที่สุภาพเป็นประจำทุกปี",
      questions: [
        { q: "If I ___ the commanding officer, I would improve the training schedule immediately.", options: ["am", "was", "were", "have been"], answer: 2, explanation: "ประโยคเงื่อนไขแบบที่ 2 (If-Clause Type 2 สมมติขัดกับความจริงในปัจจุบัน) ใช้ 'were' กับประธานทุกตัว: If + S + were, S + would + V.inf" },
        { q: "Each of the cadets ___ required to complete the 1,000-meter run before Friday.", options: ["are", "is", "were", "have"], answer: 1, explanation: "โครงสร้าง 'Each of + นามพหูพจน์' ถือว่าประธานหลักคือ 'Each' จึงต้องใช้กริยาเอกพจน์คือ 'is'" },
        { q: "By the time the rescue unit arrived, the civilians ___ to higher ground.", options: ["move", "have moved", "had moved", "will move"], answer: 2, explanation: "เหตุการณ์ที่เกิดขึ้นและเสร็จสิ้นก่อนอีกเหตุการณ์หนึ่งในอดีต ('arrived') ต้องใช้ Past Perfect (had + V.3) จึงตอบ 'had moved'" },
        { q: "The official exam results ___ announced on the website tomorrow morning.", options: ["will", "will be", "are being", "have been"], answer: 1, explanation: "ผลสอบถูกประกาศในอนาคต (tomorrow morning) จึงต้องใช้ Future Passive Voice คือ 'will be + V.3'" },
        { q: "She is responsible ___ coordinating the morning physical drill.", options: ["at", "with", "for", "on"], answer: 2, explanation: "สำนวนคำบุพบทที่ถูกต้องคือ 'responsible for + คำนาม / V-ing' แปลว่ารับผิดชอบต่อ..." },
        { q: "If the patrol had arrived five minutes earlier, they ___ the suspect.", options: ["caught", "will catch", "would catch", "would have caught"], answer: 3, explanation: "If-Clause Type 3 (สมมติตรงข้ามกับอดีต) ใช้โครงสร้าง If + had + V.3, S + would have + V.3" },
        { q: "The candidates look forward to ___ their academy uniforms.", options: ["wear", "wearing", "wore", "worn"], answer: 1, explanation: "สำนวน 'look forward to' คำว่า to เป็นคำบุพบท จึงต้องตามด้วย V-ing (Gerund) คือ 'wearing'" },
        { q: "Neither the squad leader nor the trainees ___ late for inspection yesterday.", options: ["is", "was", "were", "has been"], answer: 2, explanation: "โครงสร้าง 'Neither...nor' กริยาผันตามประธานตัวหลัง ('the trainees' พหูพจน์) และมีคำว่า yesterday จึงใช้อดีตพหูพจน์ 'were'" },
        { q: "The officer gave a very 'concise' briefing before the operation. คำว่า 'concise' มีความหมายใกล้เคียงข้อใดที่สุด?", options: ["brief and clear (กระชับและชัดเจน)", "lengthy and detailed (ยืดยาว)", "confusing (สับสน)", "delayed (ล่าช้า)"], answer: 0, explanation: "'concise' แปลว่า กระชับ ได้ใจความ ชัดเจน ซึ่งตรงกับ 'brief and clear'" },
        { q: "A: 'Would you mind turning down the radio?' — B: '___'", options: ["Yes, please do.", "Not at all. I'll lower it right now.", "Never mind, it's broken.", "You're welcome."], answer: 1, explanation: "คำถาม 'Would you mind...?' แปลว่า 'คุณจะรังเกียจไหมถ้า...' หากยินดีทำให้ ต้องตอบปฏิเสธความรังเกียจว่า 'Not at all' (ไม่รังเกียจเลย)" }
      ]
    }
  },
  {
    id: "lesson-4",
    en: {
      title: "Lesson 4: Thai Language & IT Essentials",
      subtitle: "Thai & IT • 10 Questions",
      summaryTitle: "Core Concept: Formal Thai Usage, Computing & Cybersecurity",
      summaryText: "Master high-frequency IT exam topics (network protocols, cybersecurity threats, hardware memory, Excel formulas, PDPA) alongside formal Thai idioms and polite vocabulary.",
      questions: [
        { q: "Which protocol secures web traffic between a browser and server using TLS/SSL encryption?", options: ["HTTP", "FTP", "HTTPS", "Telnet"], answer: 2, explanation: "HTTPS (Hypertext Transfer Protocol Secure) encrypts HTTP traffic over TLS/SSL to protect data in transit." },
        { q: "Which type of cyberattack tricks users into revealing passwords through fraudulent emails or fake login pages?", options: ["DDoS", "Phishing", "Defragmentation", "Overclocking"], answer: 1, explanation: "Phishing uses social engineering via deceptive emails, SMS, or lookalike websites to steal credentials or sensitive data." },
        { q: "In Microsoft Excel, which function calculates the arithmetic mean of cells A1 through A10?", options: ["=SUM(A1:A10)", "=COUNT(A1:A10)", "=AVERAGE(A1:A10)", "=MEDIAN(A1:A10)"], answer: 2, explanation: "=AVERAGE(A1:A10) returns the arithmetic mean of all numeric values in the specified range." },
        { q: "Why does enabling Two-Factor Authentication (2FA) significantly improve account security?", options: ["It makes passwords shorter", "It requires a second verification factor in addition to the password", "It disables HTTPS encryption", "It shares your password across devices"], answer: 1, explanation: "2FA protects accounts even if a password is leaked, because an attacker still lacks the second factor (such as an OTP code)." },
        { q: "What is the primary role of DNS (Domain Name System) on the Internet?", options: ["Translating domain names into IP addresses", "Scanning files for viruses", "Compressing PDF documents", "Cooling the computer CPU"], answer: 0, explanation: "DNS acts like the Internet's phonebook, translating human-readable domain names (e.g., astrebar.com) into numeric IP addresses." },
        { q: "Which type of computer memory is volatile and loses its data when power is turned off?", options: ["SSD", "ROM", "RAM", "USB Flash Drive"], answer: 2, explanation: "RAM (Random Access Memory) is volatile working memory; its contents are cleared once power is lost." },
        { q: "In Windows, which keyboard shortcut copies selected text or files to the clipboard?", options: ["Ctrl + C", "Ctrl + V", "Ctrl + X", "Ctrl + Z"], answer: 0, explanation: "Ctrl + C copies, Ctrl + V pastes, Ctrl + X cuts, and Ctrl + Z undoes the previous action." },
        { q: "What does the Thai idiom 'น้ำขึ้นให้รีบตัก' (Make hay while the sun shines) advise?", options: ["Wait until the last minute to start", "Seize a good opportunity promptly when it arises", "Avoid taking any risks", "Save water during droughts only"], answer: 1, explanation: "'น้ำขึ้นให้รีบตัก' means taking prompt advantage of a favorable opportunity before it passes." },
        { q: "In formal Thai vocabulary (คำสุภาพ), what is the polite term for 'ปลาช่อน' (snakehead fish)?", options: ["ปลาใบไม้", "ปลายาว", "ปลาหาง", "ปลาสีขาว"], answer: 2, explanation: "In classical Thai polite usage tested frequently in civil service exams, 'ปลาหาง' is the polite term for 'ปลาช่อน' (while 'ปลาใบไม้' is for ปลาสลิด)." },
        { q: "Under Thailand's PDPA (Personal Data Protection Act), what is generally required before collecting a citizen's personal data?", options: ["Posting it on social media first", "Charging a processing fee", "No legal basis is needed", "Clear consent or a valid lawful basis"], answer: 3, explanation: "PDPA requires data controllers to obtain explicit consent or rely on a legally recognized lawful basis (such as legal obligation or public interest)." }
      ]
    },
    th: {
      title: "บทที่ 4: ภาษาไทยและเทคโนโลยีสารสนเทศ",
      subtitle: "ภาษาไทยและเทคโนโลยี • 10 ข้อ",
      summaryTitle: "หลักสำคัญ: การใช้ภาษาไทย คำสุภาพ และพื้นฐานไอที-ความปลอดภัยไซเบอร์",
      summaryText: "รวมแนวข้อสอบที่ออกบ่อยทั้งด้านเทคโนโลยีสารสนเทศ (โปรโตคอลเครือข่าย ภัยไซเบอร์ หน่วยความจำ Excel และกฎหมาย PDPA) และภาษาไทย (สำนวนและคำสุภาพ)",
      questions: [
        { q: "โปรโตคอลใดที่ใช้เข้ารหัสการรับส่งข้อมูลบนเว็บไซต์ผ่าน TLS/SSL เพื่อความปลอดภัย?", options: ["HTTP", "FTP", "HTTPS", "Telnet"], answer: 2, explanation: "HTTPS (Hypertext Transfer Protocol Secure) เข้ารหัสข้อมูลระหว่างเบราว์เซอร์และเซิร์ฟเวอร์ด้วย TLS/SSL" },
        { q: "ภัยคุกคามไซเบอร์รูปแบบใดที่หลอกลวงผู้ใช้ผ่านอีเมลหรือเว็บไซต์ปลอมเพื่อให้กรอกรหัสผ่าน?", options: ["DDoS", "Phishing", "Defragmentation", "Overclocking"], answer: 1, explanation: "Phishing คือการหลอกลวงทางวิศวกรรมสังคมผ่านอีเมล ข้อความ หรือหน้าล็อกอินปลอม เพื่อขโมยข้อมูลสำคัญและรหัสผ่าน" },
        { q: "ในโปรแกรม Microsoft Excel ฟังก์ชันใดใช้หาค่าเฉลี่ยเลขคณิตของช่วงเซลล์ A1 ถึง A10?", options: ["=SUM(A1:A10)", "=COUNT(A1:A10)", "=AVERAGE(A1:A10)", "=MEDIAN(A1:A10)"], answer: 2, explanation: "=AVERAGE(A1:A10) ใช้คำนวณค่าเฉลี่ยเลขคณิตของตัวเลขทั้งหมดในช่วงเซลล์ที่กำหนด" },
        { q: "การเปิดใช้งานการยืนยันตัวตนสองชั้น (2FA) ช่วยเพิ่มความปลอดภัยให้บัญชีผู้ใช้ได้อย่างไร?", options: ["ช่วยให้ตั้งรหัสผ่านได้สั้นลง", "ต้องใช้หลักฐานยืนยันตัวตนชั้นที่สองเพิ่มเติมนอกเหนือจากรหัสผ่าน", "ช่วยปิดการเข้ารหัส HTTPS", "ช่วยแชร์รหัสผ่านให้อุปกรณ์อื่นอัตโนมัติ"], answer: 1, explanation: "2FA ช่วยป้องกันบัญชีแม้รหัสผ่านจะรั่วไหล เพราะผู้ไม่หวังดียังต้องผ่านการยืนยันตัวตนอีกชั้น เช่น รหัส OTP 6 หลัก" },
        { q: "ระบบ DNS (Domain Name System) ในเครือข่ายอินเทอร์เน็ตทำหน้าที่หลักอย่างไร?", options: ["แปลงชื่อโดเมนเว็บไซต์ให้เป็นหมายเลข IP Address", "สแกนไวรัสในไฟล์เอกสาร", "บีบอัดขนาดไฟล์ PDF", "ระบายความร้อนให้หน่วยประมวลผล (CPU)"], answer: 0, explanation: "DNS ทำหน้าที่คล้ายสมุดโทรศัพท์ของอินเทอร์เน็ต คอยแปลงชื่อโดเมนที่มนุษย์จำง่ายให้เป็นหมายเลข IP Address" },
        { q: "หน่วยความจำชนิดใดเป็นหน่วยความจำชั่วคราวที่ข้อมูลจะหายไปเมื่อปิดเครื่องคอมพิวเตอร์?", options: ["SSD", "ROM", "RAM", "แฟลชไดรฟ์ (USB Flash Drive)"], answer: 2, explanation: "RAM (Random Access Memory) เป็นหน่วยความจำชั่วคราว (Volatile Memory) ข้อมูลจะถูกล้างเมื่อไม่มีกระแสไฟฟ้าเลี้ยง" },
        { q: "ในระบบปฏิบัติการ Windows ปุ่มลัดใดใช้สำหรับ 'คัดลอก' (Copy) ข้อความหรือไฟล์ที่เลือกไว้?", options: ["Ctrl + C", "Ctrl + V", "Ctrl + X", "Ctrl + Z"], answer: 0, explanation: "Ctrl + C = คัดลอก (Copy), Ctrl + V = วาง (Paste), Ctrl + X = ตัด (Cut), Ctrl + Z = ย้อนกลับ (Undo)" },
        { q: "สำนวนไทย 'น้ำขึ้นให้รีบตัก' มีความหมายตรงกับข้อใดมากที่สุด?", options: ["รอจนนาทีสุดท้ายค่อยลงมือทำ", "เมื่อมีโอกาสดีเข้ามาควรรีบคว้าและลงมือทำทันที", "หลีกเลี่ยงการทำงานทุกชนิดที่มีความเสี่ยง", "ประหยัดน้ำเฉพาะในช่วงฤดูแล้ง"], answer: 1, explanation: "'น้ำขึ้นให้รีบตัก' หมายถึง เมื่อมีโอกาสดีหรือจังหวะเหมาะเข้ามา ควรรีบฉวยโอกาสทำให้เกิดประโยชน์ก่อนจะสายเกินไป" },
        { q: "คำสุภาพของคำว่า 'ปลาช่อน' ตามหลักภาษาไทยคือข้อใด?", options: ["ปลาใบไม้", "ปลายาว", "ปลาหาง", "ปลาสีขาว"], answer: 2, explanation: "คำสุภาพที่ออกสอบราชการบ่อย: ปลาช่อน = ปลาหาง, ปลาสลิด = ปลาใบไม้, ปลาร้า = ปลามัจฉะ" },
        { q: "ตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล (PDPA) ก่อนเก็บรวบรวมหรือใช้ข้อมูลส่วนบุคคลของประชาชน โดยหลักทั่วไปต้องดำเนินการอย่างไร?", options: ["โพสต์ประกาศลงโซเชียลมีเดียก่อน", "เรียกเก็บค่าธรรมเนียมจากเจ้าของข้อมูล", "เก็บและเผยแพร่ได้ทันทีโดยไม่ต้องขออนุญาต", "ต้องได้รับความยินยอมอย่างชัดเจนหรือมีฐานทางกฎหมายรองรับ"], answer: 3, explanation: "กฎหมาย PDPA กำหนดให้ผู้ควบคุมข้อมูลส่วนบุคคลต้องขอความยินยอมจากเจ้าของข้อมูลอย่างชัดแจ้ง หรืออาศัยฐานทางกฎหมายที่กำหนดไว้" }
      ]
    }
  }
];

function loadPracticeLessons() {
  try {
    if (fs.existsSync(PRACTICE_LESSONS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PRACTICE_LESSONS_FILE, "utf8"));
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.error("Error reading practice lessons file:", e);
  }
  return DEFAULT_PRACTICE_LESSONS;
}

function savePracticeLessons(lessons) {
  try {
    fs.writeFileSync(PRACTICE_LESSONS_FILE, JSON.stringify(lessons, null, 2), "utf8");
  } catch (e) {
    console.error("Error saving practice lessons file:", e);
  }
}

const STATIC_ASSET_EXTS = new Set([".css", ".js", ".json", ".png", ".webp", ".jpg", ".jpeg", ".gif", ".svg", ".ico", ".pdf", ".map", ".woff", ".woff2"]);

function sendHtmlErrorPage(res, statusCode = 404, mode = "") {
  const errFile = path.join(BASE_DIR, "404.html");
  fs.readFile(errFile, "utf8", (readErr, html) => {
    if (readErr) {
      res.writeHead(statusCode, { "Content-Type": "text/plain; charset=UTF-8" });
      return res.end(statusCode === 404 ? "404 Not Found" : "Server Error");
    }
    const output = mode
      ? html.replace('data-error-page="true"', `data-error-page="true" data-error-mode="${mode}"`)
      : html;
    res.writeHead(statusCode, {
      "Content-Type": "text/html; charset=UTF-8",
      "Cache-Control": "no-store, no-cache, must-revalidate"
    });
    res.end(output);
  });
}

const server = http.createServer(async (req, res) => {
  try {
  const parsedUrl = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  let pathname = decodeURIComponent(parsedUrl.pathname);

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
    return res.end();
  }

  if (req.method === "POST" && pathname === "/api/auth/register") {
    try {
      const { fullName, email, password } = await readJsonBody(req);
      if (!email || !password) {
        return sendJson(res, 400, { success: false, message: "Email and password are required" });
      }

      const pool = await getDbPool();
      if (pool) {
        const [existing] = await pool.query("SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1", [email.trim()]);
        if (existing.length > 0) {
          return sendJson(res, 400, { success: false, message: "Email already in use" });
        }
      }

      const users = loadUsers();
      if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
        return sendJson(res, 400, { success: false, message: "Email already in use" });
      }

      const newUser = {
        id: Date.now(),
        email: email.trim(),
        full_name: (fullName || "").trim() || email.split("@")[0],
        avatar_url: "",
        phone_number: "",
        two_factor_enabled: false,
        language: "en",
        theme: "system",
        preferences: {
          examReminders: true,
          timerChime: true,
          autoSave: true
        },
        password_hash: hashPassword(password),
        created_at: new Date().toISOString()
      };

      if (pool) {
        const [insertRes] = await pool.query(
          "INSERT INTO users (email, password_hash, full_name, language, theme, preferences, created_at) VALUES (?, ?, ?, 'en', 'system', ?, NOW())",
          [newUser.email, newUser.password_hash, newUser.full_name, JSON.stringify(newUser.preferences)]
        );
        newUser.id = insertRes.insertId;
      }

      users.push(newUser);
      saveUsers(users);

      return sendJson(res, 200, {
        success: true,
        user: {
          id: newUser.id,
          email: newUser.email,
          full_name: newUser.full_name,
          avatar_url: newUser.avatar_url,
          phone_number: newUser.phone_number,
          two_factor_enabled: newUser.two_factor_enabled,
          language: newUser.language,
          theme: newUser.theme,
          preferences: newUser.preferences
        }
      });
    } catch (err) {
      console.error("Register error:", err);
      return sendJson(res, 500, { success: false, message: "Server error" });
    }
  }

  if (req.method === "POST" && pathname === "/api/auth/login") {
    try {
      const { email, password } = await readJsonBody(req);
      const pool = await getDbPool();

      if (pool) {
        const [rows] = await pool.query("SELECT * FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1", [(email || "").trim()]);
        if (rows.length > 0) {
          const dbUser = rows[0];
          if (!dbUser.password_hash || !verifyPassword(password || "", dbUser.password_hash)) {
            return sendJson(res, 401, { success: false, message: "Invalid email or password" });
          }
          const publicUser = buildPublicUser(dbUser);
          if (dbUser.two_factor_enabled && dbUser.two_factor_secret) {
            const challengeToken = createLoginChallenge(publicUser, dbUser.two_factor_secret);
            return sendJson(res, 200, {
              success: true,
              requires_2fa: true,
              challenge_token: challengeToken,
              email: dbUser.email
            });
          }
          await pool.query("UPDATE users SET last_login_at = NOW() WHERE id = ?", [dbUser.id]);
          return sendJson(res, 200, { success: true, user: publicUser });
        }
      }

      const users = loadUsers();
      const user = users.find(u => u.email.toLowerCase() === (email || "").toLowerCase());

      if (!user || !verifyPassword(password || "", user.password_hash)) {
        return sendJson(res, 401, { success: false, message: "Invalid email or password" });
      }

      const publicUser = buildPublicUser(user);
      if (user.two_factor_enabled && user.two_factor_secret) {
        const challengeToken = createLoginChallenge(publicUser, user.two_factor_secret);
        return sendJson(res, 200, {
          success: true,
          requires_2fa: true,
          challenge_token: challengeToken,
          email: user.email
        });
      }

      return sendJson(res, 200, { success: true, user: publicUser });
    } catch (err) {
      console.error("Login error:", err);
      return sendJson(res, 500, { success: false, message: "Server error" });
    }
  }

  if (req.method === "POST" && pathname === "/api/auth/2fa/verify-login") {
    try {
      const { challenge_token, code } = await readJsonBody(req);
      if (!challenge_token || !code) {
        return sendJson(res, 400, { success: false, message: "Verification code is required" });
      }
      const challenge = pendingLoginChallenges.get(challenge_token);
      if (!challenge || Date.now() > challenge.expiresAt) {
        pendingLoginChallenges.delete(challenge_token);
        return sendJson(res, 401, { success: false, message: "Verification session expired. Please sign in again." });
      }
      if (!verifyTotpCode(challenge.secret, code, 1)) {
        return sendJson(res, 401, { success: false, message: "Invalid 6-digit code. Check your authenticator app and try again." });
      }

      pendingLoginChallenges.delete(challenge_token);
      const pool = await getDbPool();
      if (pool && challenge.userPayload?.id) {
        await pool.query("UPDATE users SET last_login_at = NOW() WHERE id = ?", [challenge.userPayload.id]).catch(() => { });
      }
      return sendJson(res, 200, { success: true, user: challenge.userPayload });
    } catch (err) {
      console.error("2FA login verify error:", err);
      return sendJson(res, 500, { success: false, message: "Server error verifying 2FA code" });
    }
  }

  if (req.method === "POST" && pathname === "/api/auth/discord") {
    try {
      const { discord_id, email, full_name, avatar_url } = await readJsonBody(req);
      if (!discord_id && !email) {
        return sendJson(res, 400, { success: false, message: "Discord ID or email is required" });
      }

      let user = null;
      const pool = await getDbPool();

      if (pool) {
        const [rows] = await pool.query(
          "SELECT * FROM users WHERE (discord_id IS NOT NULL AND discord_id = ?) OR (email IS NOT NULL AND LOWER(email) = LOWER(?)) LIMIT 1",
          [discord_id || "", email || ""]
        );

        if (rows.length > 0) {
          user = rows[0];
          await pool.query(
            "UPDATE users SET discord_id = COALESCE(?, discord_id), avatar_url = COALESCE(?, avatar_url), full_name = COALESCE(?, full_name), last_login_at = NOW() WHERE id = ?",
            [discord_id || null, avatar_url || null, full_name || null, user.id]
          );
          user.discord_id = discord_id || user.discord_id;
          user.avatar_url = avatar_url || user.avatar_url;
          user.full_name = full_name || user.full_name;
        } else {
          const defaultPrefs = JSON.stringify({ examReminders: true, timerChime: true, autoSave: true });
          const [insertRes] = await pool.query(
            "INSERT INTO users (discord_id, email, full_name, avatar_url, language, theme, preferences, created_at) VALUES (?, ?, ?, ?, 'en', 'system', ?, NOW())",
            [discord_id || null, email || `${discord_id}@discord.gg`, full_name || "Discord Cadet", avatar_url || "", defaultPrefs]
          );
          const [created] = await pool.query("SELECT * FROM users WHERE id = ?", [insertRes.insertId]);
          user = created[0];
        }
      }

      const users = loadUsers();
      let localUser = users.find(u => (discord_id && u.discord_id === discord_id) || (email && u.email && u.email.toLowerCase() === email.toLowerCase()));
      if (!localUser) {
        localUser = {
          id: user ? user.id : Date.now(),
          discord_id: discord_id || "",
          email: email || `${discord_id}@discord.gg`,
          full_name: full_name || "Discord Cadet",
          avatar_url: avatar_url || "",
          phone_number: "",
          two_factor_enabled: false,
          language: "en",
          theme: "system",
          preferences: { examReminders: true, timerChime: true, autoSave: true },
          created_at: new Date().toISOString()
        };
        users.push(localUser);
      } else {
        if (discord_id) localUser.discord_id = discord_id;
        if (avatar_url) localUser.avatar_url = avatar_url;
        if (full_name) localUser.full_name = full_name;
      }
      saveUsers(users);

      const resolved = user || localUser;
      const publicUser = buildPublicUser(resolved);
      if (resolved.two_factor_enabled && resolved.two_factor_secret) {
        const challengeToken = createLoginChallenge(publicUser, resolved.two_factor_secret);
        return sendJson(res, 200, {
          success: true,
          requires_2fa: true,
          challenge_token: challengeToken,
          email: resolved.email
        });
      }
      return sendJson(res, 200, {
        success: true,
        user: publicUser
      });
    } catch (err) {
      console.error("Discord auth error:", err);
      return sendJson(res, 500, { success: false, message: "Server error during Discord authentication" });
    }
  }

  if (req.method === "POST" && pathname === "/api/auth/discord/token") {
    try {
      const { code, redirect_uri } = await readJsonBody(req);
      if (!code) {
        return sendJson(res, 400, { success: false, message: "Authorization code is required" });
      }

      const DISCORD_CLIENT_ID = process.env.DISCORD_CLIENT_ID || "1573746529884311582";
      const DISCORD_CLIENT_SECRET = process.env.DISCORD_CLIENT_SECRET || "VHcad09FzeWaZJWQdwPumgREYY-4Blfv";

      const tokenParams = new URLSearchParams({
        client_id: DISCORD_CLIENT_ID,
        client_secret: DISCORD_CLIENT_SECRET,
        grant_type: "authorization_code",
        code: code,
        redirect_uri: redirect_uri || "http://localhost:3000/"
      });

      const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: tokenParams.toString()
      });

      if (!tokenRes.ok) {
        const errText = await tokenRes.text();
        console.error("Discord token exchange failed:", errText);
        return sendJson(res, 400, { success: false, message: "Discord token exchange failed" });
      }

      const tokenData = await tokenRes.json();
      const userRes = await fetch("https://discord.com/api/users/@me", {
        headers: { Authorization: `Bearer ${tokenData.access_token}` }
      });

      if (!userRes.ok) {
        return sendJson(res, 400, { success: false, message: "Failed to fetch Discord user profile" });
      }

      const profile = await userRes.json();

      // Auto-join user into configured Discord server via guilds.join scope (+ auto-assign role)
      const DISCORD_BOT_TOKEN = process.env.DISCORD_BOT_TOKEN || "";
      const DISCORD_GUILD_ID = process.env.DISCORD_GUILD_ID || "";
      const DISCORD_AUTO_ROLE_ID = process.env.DISCORD_AUTO_ROLE_ID || "";
      let guildJoined = false;
      if (DISCORD_BOT_TOKEN && DISCORD_GUILD_ID && profile.id && tokenData.access_token) {
        try {
          const joinBody = { access_token: tokenData.access_token };
          if (DISCORD_AUTO_ROLE_ID) {
            joinBody.roles = [DISCORD_AUTO_ROLE_ID];
          }
          const joinRes = await fetch(
            `https://discord.com/api/v10/guilds/${DISCORD_GUILD_ID}/members/${profile.id}`,
            {
              method: "PUT",
              headers: {
                Authorization: `Bot ${DISCORD_BOT_TOKEN}`,
                "Content-Type": "application/json"
              },
              body: JSON.stringify(joinBody)
            }
          );
          if (joinRes.status === 201 || joinRes.status === 204) {
            guildJoined = true;
            console.log(`Discord auto-join OK (${joinRes.status === 201 ? "added" : "already member"}) for user ${profile.id}`);
            if (joinRes.status === 204 && DISCORD_AUTO_ROLE_ID) {
              await assignDiscordAutoRole(profile.id, "Auto-role via Astrebar Discord sign-in");
            }
          } else {
            const joinErr = await joinRes.text();
            console.warn(`Discord auto-join failed (${joinRes.status}):`, joinErr);
          }
        } catch (joinEx) {
          console.warn("Discord auto-join error:", joinEx.message);
        }
      }

      const avatarUrl = profile.avatar
        ? `https://cdn.discordapp.com/avatars/${profile.id}/${profile.avatar}.png`
        : `https://cdn.discordapp.com/embed/avatars/${parseInt(profile.discriminator || "0") % 5}.png`;

      const pool = await getDbPool();
      let user = null;

      if (pool) {
        const [rows] = await pool.query(
          "SELECT * FROM users WHERE discord_id = ? OR (email IS NOT NULL AND LOWER(email) = LOWER(?)) LIMIT 1",
          [profile.id, profile.email || `${profile.username}@discord.gg`]
        );

        if (rows.length > 0) {
          user = rows[0];
          await pool.query(
            "UPDATE users SET discord_id = ?, avatar_url = COALESCE(?, avatar_url), full_name = COALESCE(?, full_name), last_login_at = NOW() WHERE id = ?",
            [profile.id, avatarUrl, profile.global_name || profile.username, user.id]
          );
          user.avatar_url = avatarUrl;
          user.full_name = profile.global_name || profile.username;
        } else {
          const defaultPrefs = JSON.stringify({ examReminders: true, timerChime: true, autoSave: true });
          const [insertRes] = await pool.query(
            "INSERT INTO users (discord_id, email, full_name, avatar_url, language, theme, preferences, created_at) VALUES (?, ?, ?, ?, 'en', 'system', ?, NOW())",
            [profile.id, profile.email || `${profile.username}@discord.gg`, profile.global_name || profile.username, avatarUrl, defaultPrefs]
          );
          const [created] = await pool.query("SELECT * FROM users WHERE id = ?", [insertRes.insertId]);
          user = created[0];
        }
      }

      const users = loadUsers();
      let localUser = users.find(u => u.discord_id === profile.id || (profile.email && u.email && u.email.toLowerCase() === profile.email.toLowerCase()));
      if (!localUser) {
        localUser = {
          id: user ? user.id : Date.now(),
          discord_id: profile.id,
          email: profile.email || `${profile.username}@discord.gg`,
          full_name: profile.global_name || profile.username,
          avatar_url: avatarUrl,
          phone_number: "",
          two_factor_enabled: false,
          two_factor_secret: null,
          language: "en",
          theme: "system",
          preferences: { examReminders: true, timerChime: true, autoSave: true },
          created_at: new Date().toISOString()
        };
        users.push(localUser);
      } else {
        localUser.discord_id = profile.id;
        localUser.avatar_url = avatarUrl;
        localUser.full_name = profile.global_name || profile.username;
      }
      saveUsers(users);

      const resolved = user || localUser;
      const publicUser = buildPublicUser(resolved);
      if (resolved.two_factor_enabled && resolved.two_factor_secret) {
        const challengeToken = createLoginChallenge(publicUser, resolved.two_factor_secret);
        return sendJson(res, 200, {
          success: true,
          requires_2fa: true,
          challenge_token: challengeToken,
          email: resolved.email
        });
      }
      return sendJson(res, 200, {
        success: true,
        user: publicUser
      });
    } catch (err) {
      console.error("Discord token route error:", err);
      return sendJson(res, 500, { success: false, message: "Server error during Discord authentication" });
    }
  }

  if (req.method === "POST" && pathname === "/api/user/phone/send-otp") {
    try {
      const { email, discord_id, phone_number } = await readJsonBody(req);
      const cleanEmail = (email || "").trim().toLowerCase();
      if (!cleanEmail && !discord_id) {
        return sendJson(res, 400, { success: false, message: "Email or Discord ID is required" });
      }

      const validation = validateMobilePhone(phone_number);
      if (!validation.valid) {
        return sendJson(res, 400, { success: false, code: "INVALID_PHONE", message: validation.reason });
      }

      const pool = await getDbPool();
      const account = await findUserAccount(cleanEmail, discord_id || "", pool);
      const resolvedEmail = (account?.email || cleanEmail || "").trim().toLowerCase();
      const resolvedDiscordId = String(account?.discord_id || discord_id || "").trim();
      const otpKey = resolvedEmail || `discord:${resolvedDiscordId}`;

      const now = Date.now();
      const existing = pendingPhoneOtps.get(otpKey);
      if (existing && existing.cooldownUntil > now) {
        const waitSec = Math.ceil((existing.cooldownUntil - now) / 1000);
        return sendJson(res, 429, {
          success: false,
          code: "COOLDOWN",
          retry_after: waitSec,
          message: `Please wait ${waitSec}s before requesting another OTP`
        });
      }

      const otpCode = String(crypto.randomInt(100000, 1000000));
      const salt = crypto.randomBytes(12).toString("hex");
      const refCode = generateOtpRef();
      const displayPhone = String(phone_number || "").trim() || validation.e164;

      const delivery = await deliverHybridPhoneOtp({
        email: resolvedEmail,
        discordId: resolvedDiscordId,
        phoneDisplay: displayPhone,
        code: otpCode,
        refCode
      });

      pendingPhoneOtps.set(otpKey, {
        salt,
        codeHash: hashOtpCode(otpCode, salt),
        refCode,
        phoneE164: validation.e164,
        displayPhone,
        attempts: 0,
        expiresAt: now + 5 * 60 * 1000,
        cooldownUntil: now + 60 * 1000
      });

      const payload = {
        success: true,
        phone_e164: validation.e164,
        ref_code: refCode,
        expires_in: 300,
        cooldown: 60,
        delivery_channel: delivery.channel,
        delivery_mode: delivery.deliveryMode,
        destination: delivery.destination
      };
      if (delivery.deliveryMode === "dev") {
        payload.dev_otp = otpCode;
      }
      return sendJson(res, 200, payload);
    } catch (err) {
      console.error("Send phone OTP error:", err);
      if (err && err.code === "DISCORD_DM_CLOSED") {
        return sendJson(res, 400, {
          success: false,
          code: "DISCORD_DM_CLOSED",
          message: "Could not send Discord DM. Please allow direct messages from server members in Discord."
        });
      }
      return sendJson(res, 500, { success: false, message: "Failed to send OTP" });
    }
  }

  if (req.method === "POST" && pathname === "/api/user/phone/verify-otp") {
    try {
      const { email, discord_id, phone_number, code } = await readJsonBody(req);
      const cleanEmail = (email || "").trim().toLowerCase();
      const cleanedCode = String(code || "").replace(/\D/g, "");
      if ((!cleanEmail && !discord_id) || cleanedCode.length !== 6) {
        return sendJson(res, 400, { success: false, code: "INVALID_CODE", message: "Please enter a valid 6-digit OTP" });
      }

      const pool = await getDbPool();
      const existingAcc = await findUserAccount(cleanEmail, discord_id || "", pool);
      const resolvedEmail = (existingAcc?.email || cleanEmail || "").trim().toLowerCase();
      const resolvedDiscordId = String(existingAcc?.discord_id || discord_id || "").trim();
      const otpKey = resolvedEmail || `discord:${resolvedDiscordId}`;

      const pending = pendingPhoneOtps.get(otpKey);
      if (!pending || Date.now() > pending.expiresAt) {
        pendingPhoneOtps.delete(otpKey);
        return sendJson(res, 400, { success: false, code: "EXPIRED", message: "OTP expired. Please request a new code." });
      }

      const targetE164 = normalizeE164Phone(phone_number);
      if (targetE164 && targetE164 !== pending.phoneE164) {
        return sendJson(res, 400, { success: false, code: "PHONE_MISMATCH", message: "Phone number changed. Please send a new OTP." });
      }

      const providedHash = Buffer.from(hashOtpCode(cleanedCode, pending.salt), "hex");
      const expectedHash = Buffer.from(pending.codeHash, "hex");
      const isMatch = providedHash.length === expectedHash.length && crypto.timingSafeEqual(providedHash, expectedHash);

      if (!isMatch) {
        pending.attempts += 1;
        if (pending.attempts >= 5) {
          pendingPhoneOtps.delete(otpKey);
          return sendJson(res, 400, { success: false, code: "EXPIRED", message: "Too many failed attempts. Please request a new OTP." });
        }
        return sendJson(res, 400, {
          success: false,
          code: "INVALID_CODE",
          remaining_attempts: 5 - pending.attempts,
          message: "Invalid 6-digit OTP code"
        });
      }

      const verifiedPhone = (phone_number || "").trim() || pending.displayPhone;
      pendingPhoneOtps.delete(otpKey);

      if (pool && (resolvedEmail || resolvedDiscordId)) {
        try {
          await pool.query(
            "UPDATE users SET phone_number = ?, phone_verified = TRUE WHERE (discord_id IS NOT NULL AND discord_id != '' AND discord_id = ?) OR (email IS NOT NULL AND LOWER(email) = LOWER(?))",
            [verifiedPhone, resolvedDiscordId, resolvedEmail]
          );
        } catch (dbErr) {
          await pool.query(
            "UPDATE users SET phone_number = ? WHERE (discord_id IS NOT NULL AND discord_id != '' AND discord_id = ?) OR (email IS NOT NULL AND LOWER(email) = LOWER(?))",
            [verifiedPhone, resolvedDiscordId, resolvedEmail]
          ).catch(() => {});
        }
      }

      const users = loadUsers();
      const localUser = users.find(
        (u) =>
          (resolvedDiscordId && u.discord_id === resolvedDiscordId) ||
          (resolvedEmail && u.email && u.email.toLowerCase() === resolvedEmail)
      );
      if (localUser) {
        localUser.phone_number = verifiedPhone;
        localUser.phone_verified = true;
        saveUsers(users);
      }

      const account = await findUserAccount(resolvedEmail, resolvedDiscordId, pool);
      const publicUser = account ? buildPublicUser({ ...account, phone_number: verifiedPhone, phone_verified: true }) : null;

      return sendJson(res, 200, {
        success: true,
        phone_number: verifiedPhone,
        phone_verified: true,
        user: publicUser
      });
    } catch (err) {
      console.error("Verify phone OTP error:", err);
      return sendJson(res, 500, { success: false, message: "Server error verifying OTP" });
    }
  }

  if (req.method === "POST" && pathname === "/api/user/profile") {
    try {
      const { email, discord_id, full_name, phone_number, avatar_url, service_branch, branch_onboarded } = await readJsonBody(req);
      const cleanEmail = (email || "").trim().toLowerCase();
      const cleanDiscordId = String(discord_id || "").trim();
      const nextBranch = service_branch !== undefined ? normalizeServiceBranch(service_branch) : undefined;
      const nextOnboarded = branch_onboarded !== undefined ? Boolean(branch_onboarded) : undefined;
      const pool = await getDbPool();
      const existingAccount = await findUserAccount(cleanEmail, cleanDiscordId, pool);
      const currentPhoneNorm = normalizeE164Phone(existingAccount?.phone_number || "");

      let nextPhoneToSave = undefined;
      let clearVerified = false;
      if (phone_number !== undefined) {
        const trimmedPhone = String(phone_number || "").trim();
        if (!trimmedPhone) {
          nextPhoneToSave = "";
          clearVerified = true;
        } else {
          const nextPhoneNorm = normalizeE164Phone(trimmedPhone);
          const alreadyVerifiedSame = Boolean(existingAccount?.phone_verified) && nextPhoneNorm === currentPhoneNorm;
          if (!alreadyVerifiedSame) {
            return sendJson(res, 400, {
              success: false,
              code: "PHONE_OTP_REQUIRED",
              message: "Please verify your new phone number with OTP before saving."
            });
          }
          nextPhoneToSave = trimmedPhone;
        }
      }

      if (pool && (cleanEmail || cleanDiscordId)) {
        const runProfileSql = async () => {
          if (clearVerified) {
            await pool.query(
              "UPDATE users SET full_name = COALESCE(?, full_name), phone_number = '', phone_verified = FALSE, avatar_url = COALESCE(?, avatar_url), service_branch = COALESCE(?, service_branch), branch_onboarded = COALESCE(?, branch_onboarded) WHERE (discord_id IS NOT NULL AND discord_id != '' AND discord_id = ?) OR (email IS NOT NULL AND LOWER(email) = LOWER(?))",
              [full_name !== undefined ? full_name.trim() : null, avatar_url !== undefined ? avatar_url : null, nextBranch !== undefined ? nextBranch : null, nextOnboarded !== undefined ? nextOnboarded : null, cleanDiscordId, cleanEmail]
            );
          } else {
            await pool.query(
              "UPDATE users SET full_name = COALESCE(?, full_name), phone_number = COALESCE(?, phone_number), avatar_url = COALESCE(?, avatar_url), service_branch = COALESCE(?, service_branch), branch_onboarded = COALESCE(?, branch_onboarded) WHERE (discord_id IS NOT NULL AND discord_id != '' AND discord_id = ?) OR (email IS NOT NULL AND LOWER(email) = LOWER(?))",
              [full_name !== undefined ? full_name.trim() : null, nextPhoneToSave !== undefined ? nextPhoneToSave : null, avatar_url !== undefined ? avatar_url : null, nextBranch !== undefined ? nextBranch : null, nextOnboarded !== undefined ? nextOnboarded : null, cleanDiscordId, cleanEmail]
            );
          }
        };
        try {
          await runProfileSql();
        } catch (dbErr) {
          if (dbErr && dbErr.code === "ER_BAD_FIELD_ERROR") {
            await pool.query("ALTER TABLE users ADD COLUMN service_branch VARCHAR(32) NULL DEFAULT NULL").catch(() => {});
            await pool.query("ALTER TABLE users ADD COLUMN branch_onboarded BOOLEAN NOT NULL DEFAULT FALSE").catch(() => {});
            await runProfileSql().catch(() => {});
          } else {
            await pool.query(
              "UPDATE users SET full_name = COALESCE(?, full_name), phone_number = COALESCE(?, phone_number), avatar_url = COALESCE(?, avatar_url) WHERE LOWER(email) = LOWER(?)",
              [full_name !== undefined ? full_name.trim() : null, nextPhoneToSave !== undefined ? nextPhoneToSave : null, avatar_url !== undefined ? avatar_url : null, cleanEmail]
            ).catch(() => {});
          }
        }
      }

      const users = loadUsers();
      const user = users.find(
        (u) =>
          (cleanDiscordId && u.discord_id === cleanDiscordId) ||
          (cleanEmail && u.email && u.email.toLowerCase() === cleanEmail)
      );

      if (user) {
        if (full_name !== undefined) user.full_name = full_name.trim();
        if (nextPhoneToSave !== undefined) user.phone_number = nextPhoneToSave;
        if (clearVerified) user.phone_verified = false;
        if (avatar_url !== undefined) user.avatar_url = avatar_url;
        if (nextBranch !== undefined) user.service_branch = nextBranch;
        if (nextOnboarded !== undefined) user.branch_onboarded = nextOnboarded;
        saveUsers(users);
      }

      const resolvedProfileUser = user || (existingAccount ? {
        ...existingAccount,
        ...(full_name !== undefined ? { full_name: full_name.trim() } : {}),
        ...(nextPhoneToSave !== undefined ? { phone_number: nextPhoneToSave } : {}),
        ...(clearVerified ? { phone_verified: false } : {}),
        ...(avatar_url !== undefined ? { avatar_url } : {}),
        ...(nextBranch !== undefined ? { service_branch: nextBranch } : {}),
        ...(nextOnboarded !== undefined ? { branch_onboarded: nextOnboarded } : {})
      } : null);

      return sendJson(res, 200, {
        success: true,
        message: "Profile updated successfully",
        user: resolvedProfileUser ? buildPublicUser(resolvedProfileUser) : null
      });
    } catch (err) {
      return sendJson(res, 500, { success: false, message: "Failed to update profile" });
    }
  }

  if (req.method === "POST" && pathname === "/api/user/change-password") {
    try {
      const { email, current_password, new_password } = await readJsonBody(req);
      const pool = await getDbPool();
      let user = null;

      if (pool && email) {
        const [rows] = await pool.query("SELECT * FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1", [email]);
        if (rows.length > 0) user = rows[0];
      }

      if (!user) {
        const users = loadUsers();
        user = users.find(u => u.email.toLowerCase() === (email || "").toLowerCase());
      }

      if (!user) {
        return sendJson(res, 404, { success: false, message: "User not found" });
      }

      if (user.password_hash && !verifyPassword(current_password || "", user.password_hash)) {
        return sendJson(res, 400, { success: false, message: "Current password is incorrect" });
      }

      if (!new_password || new_password.length < 6) {
        return sendJson(res, 400, { success: false, message: "New password must be at least 6 characters" });
      }

      const newHash = hashPassword(new_password);
      if (pool && email) {
        await pool.query("UPDATE users SET password_hash = ? WHERE LOWER(email) = LOWER(?)", [newHash, email]);
      }

      const users = loadUsers();
      const localUser = users.find(u => u.email.toLowerCase() === (email || "").toLowerCase());
      if (localUser) {
        localUser.password_hash = newHash;
        saveUsers(users);
      }

      return sendJson(res, 200, { success: true, message: "Password updated successfully" });
    } catch (err) {
      return sendJson(res, 500, { success: false, message: "Server error changing password" });
    }
  }

  if (req.method === "POST" && pathname === "/api/user/2fa/setup") {
    try {
      const { email } = await readJsonBody(req);
      const cleanEmail = (email || "").trim();
      if (!cleanEmail) {
        return sendJson(res, 400, { success: false, message: "Email is required to set up 2FA" });
      }

      const secret = generateTotpSecret();
      const issuer = "Astrebar";
      const label = encodeURIComponent(`${issuer}:${cleanEmail}`);
      const otpauthUrl = `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;

      pendingTwoFaSecrets.set(cleanEmail.toLowerCase(), {
        secret,
        expiresAt: Date.now() + 15 * 60 * 1000
      });

      const qrDataUrl = await QRCode.toDataURL(otpauthUrl, {
        width: 176,
        margin: 2,
        errorCorrectionLevel: "M",
        color: { dark: "#111111", light: "#FFFFFF" }
      });

      return sendJson(res, 200, {
        success: true,
        secret,
        formattedSecret: formatSecretKey(secret),
        otpauthUrl,
        qrDataUrl
      });
    } catch (err) {
      console.error("2FA setup error:", err);
      return sendJson(res, 500, { success: false, message: "Failed to generate 2FA setup QR code" });
    }
  }

  if (req.method === "POST" && pathname === "/api/user/2fa/verify-setup") {
    try {
      const { email, code } = await readJsonBody(req);
      const cleanEmail = (email || "").trim();
      const pending = pendingTwoFaSecrets.get(cleanEmail.toLowerCase());
      if (!pending || Date.now() > pending.expiresAt) {
        pendingTwoFaSecrets.delete(cleanEmail.toLowerCase());
        return sendJson(res, 400, { success: false, message: "Setup session expired. Please generate a new QR code." });
      }

      if (!verifyTotpCode(pending.secret, code, 1)) {
        return sendJson(res, 400, { success: false, message: "Invalid 6-digit code. Please check your authenticator app and try again." });
      }

      const pool = await getDbPool();
      if (pool && cleanEmail) {
        await pool.query(
          "UPDATE users SET two_factor_enabled = TRUE, two_factor_secret = ? WHERE LOWER(email) = LOWER(?)",
          [pending.secret, cleanEmail]
        );
      }

      const users = loadUsers();
      const user = users.find(u => u.email.toLowerCase() === cleanEmail.toLowerCase());
      if (user) {
        user.two_factor_enabled = true;
        user.two_factor_secret = pending.secret;
        saveUsers(users);
      }

      pendingTwoFaSecrets.delete(cleanEmail.toLowerCase());
      return sendJson(res, 200, {
        success: true,
        enabled: true,
        message: "Two-Factor Authentication is now active!"
      });
    } catch (err) {
      console.error("2FA verify-setup error:", err);
      return sendJson(res, 500, { success: false, message: "Server error enabling 2FA" });
    }
  }

  if (req.method === "POST" && (pathname === "/api/user/2fa" || pathname === "/api/user/2fa/disable")) {
    try {
      const { email, enabled } = await readJsonBody(req);
      const shouldEnable = pathname === "/api/user/2fa/disable" ? false : Boolean(enabled);
      const cleanEmail = (email || "").trim();
      const pool = await getDbPool();

      if (pool && cleanEmail) {
        if (!shouldEnable) {
          await pool.query(
            "UPDATE users SET two_factor_enabled = FALSE, two_factor_secret = NULL WHERE LOWER(email) = LOWER(?)",
            [cleanEmail]
          );
        } else {
          await pool.query(
            "UPDATE users SET two_factor_enabled = TRUE WHERE LOWER(email) = LOWER(?)",
            [cleanEmail]
          );
        }
      }

      const users = loadUsers();
      const user = users.find(u => u.email.toLowerCase() === cleanEmail.toLowerCase());
      if (user) {
        user.two_factor_enabled = shouldEnable;
        if (!shouldEnable) user.two_factor_secret = null;
        saveUsers(users);
      }

      return sendJson(res, 200, {
        success: true,
        enabled: shouldEnable,
        message: shouldEnable ? "Two-Factor Authentication enabled" : "Two-Factor Authentication disabled"
      });
    } catch (err) {
      return sendJson(res, 500, { success: false, message: "Server error setting 2FA" });
    }
  }

  if (req.method === "POST" && pathname === "/api/user/settings") {
    try {
      const { email, language, theme, preferences } = await readJsonBody(req);
      const pool = await getDbPool();

      if (pool && email) {
        const [rows] = await pool.query("SELECT preferences FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1", [email]);
        let currentPrefs = {};
        if (rows.length > 0 && rows[0].preferences) {
          currentPrefs = typeof rows[0].preferences === "string" ? JSON.parse(rows[0].preferences) : rows[0].preferences;
        }
        const mergedPrefs = JSON.stringify({ ...currentPrefs, ...(preferences || {}) });
        await pool.query(
          "UPDATE users SET language = COALESCE(?, language), theme = COALESCE(?, theme), preferences = ? WHERE LOWER(email) = LOWER(?)",
          [language || null, theme || null, mergedPrefs, email]
        );
      }

      const users = loadUsers();
      const user = users.find(u => u.email.toLowerCase() === (email || "").toLowerCase());

      if (user) {
        if (language) user.language = language;
        if (theme) user.theme = theme;
        if (preferences) user.preferences = { ...user.preferences, ...preferences };
        saveUsers(users);
      }

      return sendJson(res, 200, {
        success: true,
        message: "Settings saved",
        language: user?.language || language,
        theme: user?.theme || theme,
        preferences: user?.preferences || preferences
      });
    } catch (err) {
      return sendJson(res, 500, { success: false, message: "Failed to save settings" });
    }
  }

  if (req.method === "POST" && pathname === "/api/user/me") {
    try {
      const { email, discord_id } = await readJsonBody(req);
      const pool = await getDbPool();
      const account = await findUserAccount(email, discord_id, pool);
      if (!account) {
        return sendJson(res, 404, { success: false, message: "User not found" });
      }
      return sendJson(res, 200, { success: true, user: buildPublicUser(account) });
    } catch (err) {
      return sendJson(res, 500, { success: false, message: "Failed to fetch user" });
    }
  }

  if (req.method === "POST" && pathname === "/api/auth/forgot-password/send") {
    try {
      const { email } = await readJsonBody(req);
      const cleanEmail = String(email || "").trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes("@")) {
        return sendJson(res, 400, { success: false, message: "Please enter a valid email address" });
      }
      const pool = await getDbPool();
      const account = await findUserAccount(cleanEmail, "", pool);
      if (!account) {
        return sendJson(res, 404, { success: false, code: "USER_NOT_FOUND", message: "No account found with that email address" });
      }
      const now = Date.now();
      const existing = pendingPasswordResetOtps.get(cleanEmail);
      if (existing && existing.cooldownUntil > now) {
        const waitSec = Math.ceil((existing.cooldownUntil - now) / 1000);
        return sendJson(res, 429, {
          success: false,
          code: "COOLDOWN",
          retry_after: waitSec,
          message: `Please wait ${waitSec}s before requesting another reset code`
        });
      }
      const otpCode = String(crypto.randomInt(100000, 1000000));
      const salt = crypto.randomBytes(12).toString("hex");
      const refCode = generateOtpRef();
      const delivery = await deliverPasswordResetOtp({
        email: account.email || cleanEmail,
        discordId: account.discord_id || "",
        code: otpCode,
        refCode
      });
      pendingPasswordResetOtps.set(cleanEmail, {
        salt,
        codeHash: hashOtpCode(otpCode, salt),
        refCode,
        attempts: 0,
        expiresAt: now + 5 * 60 * 1000,
        cooldownUntil: now + 60 * 1000
      });
      const payload = {
        success: true,
        ref_code: refCode,
        expires_in: 300,
        cooldown: 60,
        delivery_channel: delivery.channel,
        delivery_mode: delivery.deliveryMode,
        destination: delivery.destination
      };
      if (delivery.deliveryMode === "dev") {
        payload.dev_otp = otpCode;
      }
      return sendJson(res, 200, payload);
    } catch (err) {
      console.error("Forgot password send error:", err);
      return sendJson(res, 500, { success: false, message: "Failed to send password reset code" });
    }
  }

  if (req.method === "POST" && pathname === "/api/auth/forgot-password/reset") {
    try {
      const { email, code, new_password } = await readJsonBody(req);
      const cleanEmail = String(email || "").trim().toLowerCase();
      const cleanedCode = String(code || "").replace(/\D/g, "");
      if (!cleanEmail || cleanedCode.length !== 6) {
        return sendJson(res, 400, { success: false, message: "Email and 6-digit OTP code are required" });
      }
      if (!new_password || String(new_password).length < 6) {
        return sendJson(res, 400, { success: false, message: "New password must be at least 6 characters" });
      }
      const pending = pendingPasswordResetOtps.get(cleanEmail);
      if (!pending || Date.now() > pending.expiresAt) {
        pendingPasswordResetOtps.delete(cleanEmail);
        return sendJson(res, 400, { success: false, message: "Reset code expired. Please request a new code." });
      }
      const providedHash = Buffer.from(hashOtpCode(cleanedCode, pending.salt), "hex");
      const expectedHash = Buffer.from(pending.codeHash, "hex");
      const isMatch = providedHash.length === expectedHash.length && crypto.timingSafeEqual(providedHash, expectedHash);
      if (!isMatch) {
        pending.attempts += 1;
        if (pending.attempts >= 5) {
          pendingPasswordResetOtps.delete(cleanEmail);
          return sendJson(res, 400, { success: false, message: "Too many failed attempts. Please request a new code." });
        }
        return sendJson(res, 400, { success: false, message: "Invalid 6-digit verification code" });
      }
      pendingPasswordResetOtps.delete(cleanEmail);
      const newHash = hashPassword(String(new_password));
      const pool = await getDbPool();
      if (pool) {
        await pool.query("UPDATE users SET password_hash = ? WHERE LOWER(email) = LOWER(?)", [newHash, cleanEmail]).catch(() => {});
      }
      const users = loadUsers();
      const localUser = users.find(u => u.email && u.email.toLowerCase() === cleanEmail);
      if (localUser) {
        localUser.password_hash = newHash;
        saveUsers(users);
      }
      return sendJson(res, 200, { success: true, message: "Password has been reset successfully" });
    } catch (err) {
      console.error("Forgot password reset error:", err);
      return sendJson(res, 500, { success: false, message: "Server error resetting password" });
    }
  }

  if (req.method === "POST" && pathname === "/api/user/progress/get") {
    try {
      const { email, discord_id } = await readJsonBody(req);
      const key = getStudyProgressKey(email, discord_id);
      if (!key) return sendJson(res, 200, { success: true, progress: defaultStudyProgress() });

      const pool = await getDbPool();
      if (pool) {
        const account = await findUserAccount(email, discord_id, pool);
        if (account && account.id) {
          try {
            const [rows] = await pool.query("SELECT progress_json FROM user_study_progress WHERE user_id = ? LIMIT 1", [account.id]);
            if (rows.length > 0 && rows[0].progress_json) {
              const parsed = typeof rows[0].progress_json === "string" ? JSON.parse(rows[0].progress_json) : rows[0].progress_json;
              return sendJson(res, 200, { success: true, progress: normalizeStudyProgress(parsed) });
            }
          } catch (dbErr) {}
        }
      }

      const map = loadStudyProgressMap();
      return sendJson(res, 200, { success: true, progress: normalizeStudyProgress(map[key]) });
    } catch (err) {
      return sendJson(res, 500, { success: false, message: "Failed to load study progress" });
    }
  }

  if (req.method === "POST" && pathname === "/api/user/progress/sync") {
    try {
      const { email, discord_id, progress } = await readJsonBody(req);
      const key = getStudyProgressKey(email, discord_id);
      if (!key) return sendJson(res, 400, { success: false, message: "User identity required" });

      const normalized = normalizeStudyProgress(progress);
      const map = loadStudyProgressMap();
      map[key] = normalized;
      saveStudyProgressMap(map);

      const pool = await getDbPool();
      if (pool) {
        const account = await findUserAccount(email, discord_id, pool);
        if (account && account.id) {
          try {
            await pool.query(
              "INSERT INTO user_study_progress (user_id, progress_json) VALUES (?, ?) ON DUPLICATE KEY UPDATE progress_json = VALUES(progress_json)",
              [account.id, JSON.stringify(normalized)]
            );
          } catch (dbErr) {}
          try {
            const flatChecks = [];
            Object.entries(normalized.checklistByBranch || {}).forEach(([br, items]) => {
              if (items && typeof items === "object") {
                Object.entries(items).forEach(([itemKey, done]) => {
                  flatChecks.push([account.id, `${br}:${itemKey}`, Boolean(done)]);
                });
              }
            });
            for (const row of flatChecks) {
              await pool.query(
                "INSERT INTO user_checklist_progress (user_id, item_key, is_completed) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE is_completed = VALUES(is_completed)",
                row
              );
            }
          } catch (dbErr) {}
        }
      }

      return sendJson(res, 200, { success: true, progress: normalized });
    } catch (err) {
      return sendJson(res, 500, { success: false, message: "Failed to save study progress" });
    }
  }

  if (req.method === "POST" && pathname === "/api/user/focus-session") {
    try {
      const { email, discord_id, lesson_title, duration_minutes } = await readJsonBody(req);
      const key = getStudyProgressKey(email, discord_id);
      const mins = Math.max(1, Math.min(300, Math.round(Number(duration_minutes) || 25)));
      const title = String(lesson_title || "Focus Session").trim().slice(0, 200);
      const nowIso = new Date().toISOString();
      const todayStr = nowIso.slice(0, 10);
      const entry = { id: Date.now(), lessonTitle: title, durationMinutes: mins, completedAt: nowIso };

      let savedProgress = null;
      if (key) {
        const map = loadStudyProgressMap();
        const cur = normalizeStudyProgress(map[key]);
        cur.focusSessions.unshift(entry);
        cur.focusSessions = cur.focusSessions.slice(0, 200);
        if (!cur.studyDates.includes(todayStr)) {
          cur.studyDates.push(todayStr);
          cur.studyDates.sort();
        }
        map[key] = cur;
        saveStudyProgressMap(map);
        savedProgress = cur;

        const pool = await getDbPool();
        if (pool) {
          const account = await findUserAccount(email, discord_id, pool);
          if (account && account.id) {
            await pool.query(
              "INSERT INTO focus_sessions (user_id, lesson_title, duration_minutes) VALUES (?, ?, ?)",
              [account.id, title, mins]
            ).catch(() => {});
            await pool.query(
              "INSERT INTO user_study_progress (user_id, progress_json) VALUES (?, ?) ON DUPLICATE KEY UPDATE progress_json = VALUES(progress_json)",
              [account.id, JSON.stringify(cur)]
            ).catch(() => {});
          }
        }
      }

      return sendJson(res, 200, { success: true, session: entry, progress: savedProgress });
    } catch (err) {
      return sendJson(res, 500, { success: false, message: "Failed to record focus session" });
    }
  }

  if (req.method === "GET" && pathname === "/api/mock-tests") {
    try {
      const pool = await getDbPool();
      if (pool) {
        const [rows] = await pool.query("SELECT id, title, subject, meta_info, pdf_url FROM mock_tests ORDER BY id ASC");
        if (rows.length > 0) {
          const list = rows.map(r => ({
            id: r.id,
            title: r.title,
            subject: r.subject,
            meta: r.meta_info,
            pdfUrl: r.pdf_url
          }));
          return sendJson(res, 200, list);
        }
      }
      return sendJson(res, 200, loadMockTestsJson());
    } catch (err) {
      console.error("Error fetching mock tests:", err);
      return sendJson(res, 500, { error: "Failed to load mock tests" });
    }
  }

  if (req.method === "POST" && pathname === "/api/mock-tests") {
    try {
      const { title, subject, meta, pdfUrl, email, discord_id } = await readJsonBody(req);
      const pool = await getDbPool();
      const requester = await findUserAccount(email, discord_id, pool);
      if (!requester || requester.role !== "admin") {
        return sendJson(res, 403, { success: false, message: "Only administrators can add PDF mock tests." });
      }
      if (!title || !subject) {
        return sendJson(res, 400, { success: false, message: "Title and subject are required" });
      }
      let insertId = Date.now();
      if (pool) {
        const [insertRes] = await pool.query(
          "INSERT INTO mock_tests (title, subject, meta_info, pdf_url, uploaded_by) VALUES (?, ?, ?, ?, ?)",
          [title.trim(), subject.trim(), meta || "150 Questions • 180 Mins", pdfUrl || "", requester.id || null]
        );
        insertId = insertRes.insertId;
      }
      const newTest = { id: insertId, title: title.trim(), subject: subject.trim(), meta: meta || "150 Questions • 180 Mins", pdfUrl: pdfUrl || "" };
      const jsonList = loadMockTestsJson();
      jsonList.unshift(newTest);
      saveMockTestsJson(jsonList);
      return sendJson(res, 200, { success: true, test: newTest });
    } catch (err) {
      return sendJson(res, 500, { success: false, message: "Failed to save mock test" });
    }
  }

  if (req.method === "PUT" && pathname === "/api/mock-tests") {
    try {
      const { id, originalTitle, title, subject, meta, pdfUrl, email, discord_id } = await readJsonBody(req);
      const pool = await getDbPool();
      const requester = await findUserAccount(email, discord_id, pool);
      if (!requester || requester.role !== "admin") {
        return sendJson(res, 403, { success: false, message: "Only administrators can edit PDF mock tests." });
      }
      if (!title || !subject) {
        return sendJson(res, 400, { success: false, message: "Title and subject are required" });
      }
      if (pool && id) {
        await pool.query(
          "UPDATE mock_tests SET title = ?, subject = ?, meta_info = ?, pdf_url = ? WHERE id = ?",
          [title.trim(), subject.trim(), meta || "", pdfUrl || "", id]
        ).catch(() => {});
      }
      const jsonList = loadMockTestsJson();
      const idx = jsonList.findIndex(item => (id !== undefined && String(item.id) === String(id)) || (originalTitle && item.title === originalTitle));
      if (idx !== -1) {
        jsonList[idx] = {
          ...jsonList[idx],
          title: title.trim(),
          subject: subject.trim(),
          meta: meta || jsonList[idx].meta,
          pdfUrl: pdfUrl !== undefined ? pdfUrl : jsonList[idx].pdfUrl
        };
        saveMockTestsJson(jsonList);
      }
      return sendJson(res, 200, {
        success: true,
        test: idx !== -1 ? jsonList[idx] : { id, title: title.trim(), subject: subject.trim(), meta, pdfUrl }
      });
    } catch (err) {
      return sendJson(res, 500, { success: false, message: "Failed to update mock test" });
    }
  }

  if (req.method === "DELETE" && pathname === "/api/mock-tests") {
    try {
      const { id, title, email, discord_id } = await readJsonBody(req);
      const pool = await getDbPool();
      const requester = await findUserAccount(email, discord_id, pool);
      if (!requester || requester.role !== "admin") {
        return sendJson(res, 403, { success: false, message: "Only administrators can delete PDF mock tests." });
      }
      if (pool && id) {
        await pool.query("DELETE FROM mock_tests WHERE id = ?", [id]).catch(() => {});
      }
      const jsonList = loadMockTestsJson();
      const filtered = jsonList.filter(item => !((id !== undefined && String(item.id) === String(id)) || (title && item.title === title)));
      saveMockTestsJson(filtered);
      return sendJson(res, 200, { success: true });
    } catch (err) {
      return sendJson(res, 500, { success: false, message: "Failed to delete mock test" });
    }
  }

  if (req.method === "GET" && pathname === "/api/health") {
    return sendJson(res, 200, { ok: true, dbConnected: Boolean(dbPool), timestamp: Date.now() });
  }

  if (req.method === "GET" && pathname === "/api/practice-lessons") {
    return sendJson(res, 200, loadPracticeLessons());
  }

  if (req.method === "POST" && pathname === "/api/practice-lessons") {
    try {
      const { lesson, email, discord_id } = await readJsonBody(req);
      const pool = await getDbPool();
      const requester = await findUserAccount(email, discord_id, pool);
      if (!requester || requester.role !== "admin") {
        return sendJson(res, 403, { success: false, message: "Only administrators can manage practice lessons." });
      }
      if (!lesson || !lesson.en || !lesson.en.title || !Array.isArray(lesson.en.questions) || lesson.en.questions.length === 0) {
        return sendJson(res, 400, { success: false, message: "Lesson title and at least one question are required" });
      }
      const lessons = loadPracticeLessons().map(item => ({ ...item }));
      const newLesson = {
        id: `lesson-${Date.now()}`,
        en: lesson.en,
        th: lesson.th || lesson.en
      };
      lessons.push(newLesson);
      savePracticeLessons(lessons);
      return sendJson(res, 200, { success: true, lesson: newLesson, lessons });
    } catch (err) {
      return sendJson(res, 500, { success: false, message: "Failed to save practice lesson" });
    }
  }

  if (req.method === "DELETE" && pathname === "/api/practice-lessons") {
    try {
      const { id, email, discord_id } = await readJsonBody(req);
      const pool = await getDbPool();
      const requester = await findUserAccount(email, discord_id, pool);
      if (!requester || requester.role !== "admin") {
        return sendJson(res, 403, { success: false, message: "Only administrators can manage practice lessons." });
      }
      const lessons = loadPracticeLessons();
      if (lessons.length <= 1) {
        return sendJson(res, 400, { success: false, message: "Cannot delete the last remaining lesson" });
      }
      const filtered = lessons.filter(l => String(l.id) !== String(id));
      savePracticeLessons(filtered);
      return sendJson(res, 200, { success: true, lessons: filtered });
    } catch (err) {
      return sendJson(res, 500, { success: false, message: "Failed to delete practice lesson" });
    }
  }

  if (pathname.startsWith("/api/")) {
    return sendJson(res, 404, { success: false, error: "API endpoint not found" });
  }

  if (pathname === "/") {
    pathname = "/index.html";
  }

  const safePath = path.normalize(path.join(BASE_DIR, pathname));
  if (!safePath.startsWith(BASE_DIR)) {
    res.writeHead(403, { "Content-Type": "text/plain" });
    return res.end("Forbidden");
  }

  fs.stat(safePath, (err, stats) => {
    const ext = path.extname(safePath).toLowerCase();
    if (err || !stats.isFile()) {
      const accept = String(req.headers.accept || "");
      const wantsHtml = accept.includes("text/html") || (!STATIC_ASSET_EXTS.has(ext) && !pathname.startsWith("/pdfs/"));
      if (wantsHtml && !STATIC_ASSET_EXTS.has(ext)) {
        return sendHtmlErrorPage(res, 404);
      }
      res.writeHead(404, { "Content-Type": "text/plain; charset=UTF-8" });
      return res.end("Not Found");
    }

    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    const headers = { "Content-Type": contentType };

    if (ext === ".html") {
      headers["Cache-Control"] = "no-store, no-cache, must-revalidate, proxy-revalidate";
      headers["Pragma"] = "no-cache";
      headers["Expires"] = "0";
    } else if (pathname === "/sw.js") {
      headers["Cache-Control"] = "no-cache";
    }

    res.writeHead(200, headers);
    if (req.method === "HEAD") {
      return res.end();
    }
    const stream = fs.createReadStream(safePath);
    stream.on("error", () => {
      if (!res.headersSent) sendHtmlErrorPage(res, 500, "500");
      else res.end();
    });
    stream.pipe(res);
  });
  } catch (err) {
    console.error("Unhandled server error:", err);
    if (!res.headersSent) {
      if (req.url && req.url.startsWith("/api/")) {
        return sendJson(res, 500, { success: false, error: "Internal server error" });
      }
      return sendHtmlErrorPage(res, 500, "500");
    }
  }
});

server.listen(PORT, () => {
  console.log(`Astrebar running at http://localhost:${PORT}`);
  startDiscordAutoRoleGateway();
});
