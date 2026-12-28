import * as THREE from "https://esm.sh/three@0.174.0";
import { OrbitControls } from "https://esm.sh/three@0.174.0/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "https://esm.sh/three@0.174.0/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "https://esm.sh/three@0.174.0/examples/jsm/loaders/GLTFLoader.js";

const BRANCHES = {
  prep: {
    id: "prep",
    labelKey: "uniform.branchPrep",
    badgeSrc: null,
    accentColor: "#6B7E3A",
    styles: {
      service: { jacket: "#5D6347", trousers: "#565C42", shirt: "#D8CEB4", tie: "#2D3324", collarTrim: "#B48A3E", cuffTrim: "#B48A3E", epauletteBg: "#4A5D23", capCrown: "#5D6347", capBand: "#4A5D23", belt: "#2A2118", sash: "#7F2323", sashTrim: "#D4AF37", sideStripe: "#D4AF37", hardware: "#D4AF37", metalness: 0.88, nameplateBg: "#1D221A", nameplateBorder: "#D4AF37", ribbonColors: ["#8E1B24", "#D4AF37", "#2B5B3F", "#204575", "#8E1B24"], isOpenLapel: true, showSideStripe: false, showBullion: false },
      white: { jacket: "#F4F5F2", trousers: "#F1F2EE", shirt: "#FFFFFF", tie: "#2D3324", collarTrim: "#4A5D23", cuffTrim: "#D4AF37", epauletteBg: "#4A5D23", capCrown: "#F6F7F4", capBand: "#4A5D23", belt: "#F2F2EE", sash: "#7F2323", sashTrim: "#D4AF37", sideStripe: "#D4AF37", hardware: "#D4AF37", metalness: 0.9, nameplateBg: "#1E211D", nameplateBorder: "#D4AF37", ribbonColors: ["#8E1B24", "#2B5B3F", "#D4AF37", "#204575", "#6B7E3A"], isOpenLapel: false, showSideStripe: false, showBullion: false },
      ceremonial: { jacket: "#F7F8F5", trousers: "#17191C", shirt: "#FFFFFF", tie: "#2D3324", collarTrim: "#8E1B24", cuffTrim: "#D4AF37", epauletteBg: "#4A5D23", capCrown: "#F8F9F6", capBand: "#4A5D23", belt: "#181A1D", sash: "#8E1B24", sashTrim: "#E2C058", sideStripe: "#D4AF37", hardware: "#E2C058", metalness: 0.92, nameplateBg: "#1B1D1B", nameplateBorder: "#E2C058", ribbonColors: ["#8E1B24", "#D4AF37", "#2B5B3F", "#1E3F6E", "#D4AF37", "#8E1B24"], isOpenLapel: false, showSideStripe: true, showBullion: true }
    }
  },
  army: {
    id: "army",
    labelKey: "uniform.branchArmy",
    badgeSrc: "/badges/army.webp",
    accentColor: "#8E1B24",
    styles: {
      service: { jacket: "#5B6144", trousers: "#52583D", shirt: "#D4CAAE", tie: "#2B3021", collarTrim: "#8E1B24", cuffTrim: "#D9B347", epauletteBg: "#8E1B24", capCrown: "#5B6144", capBand: "#8E1B24", belt: "#35261A", sash: "#8E1B24", sashTrim: "#D9B347", sideStripe: "#9E1F2A", hardware: "#D9B347", metalness: 0.9, nameplateBg: "#1E1D1A", nameplateBorder: "#D9B347", ribbonColors: ["#8E1B24", "#D9B347", "#2B6644", "#8E1B24", "#D9B347"], isOpenLapel: true, showSideStripe: false, showBullion: false },
      white: { jacket: "#F5F6F3", trousers: "#F1F2EE", shirt: "#FFFFFF", tie: "#2B3021", collarTrim: "#8E1B24", cuffTrim: "#D9B347", epauletteBg: "#8E1B24", capCrown: "#F8F8F6", capBand: "#8E1B24", belt: "#F2F2EE", sash: "#8E1B24", sashTrim: "#D9B347", sideStripe: "#9E1F2A", hardware: "#D9B347", metalness: 0.9, nameplateBg: "#1E1D1A", nameplateBorder: "#D9B347", ribbonColors: ["#8E1B24", "#2B6644", "#D9B347", "#204B7A", "#8E1B24"], isOpenLapel: false, showSideStripe: false, showBullion: false },
      ceremonial: { jacket: "#F8F8F5", trousers: "#15171A", shirt: "#FFFFFF", tie: "#2B3021", collarTrim: "#8E1B24", cuffTrim: "#8E1B24", epauletteBg: "#8E1B24", capCrown: "#F9F9F7", capBand: "#8E1B24", belt: "#18181A", sash: "#9E1F2A", sashTrim: "#E5BF52", sideStripe: "#9E1F2A", hardware: "#E5BF52", metalness: 0.92, nameplateBg: "#1A1A1A", nameplateBorder: "#E5BF52", ribbonColors: ["#8E1B24", "#E5BF52", "#2B6644", "#8E1B24", "#1F4B7A", "#E5BF52"], isOpenLapel: false, showSideStripe: true, showBullion: true }
    }
  },
  navy: {
    id: "navy",
    labelKey: "uniform.branchNavy",
    badgeSrc: "/badges/navy.webp",
    accentColor: "#1E3F6E",
    styles: {
      service: { jacket: "#192946", trousers: "#15233C", shirt: "#E8EDF3", tie: "#0E182B", collarTrim: "#E0BC4B", cuffTrim: "#E0BC4B", epauletteBg: "#13203A", capCrown: "#F6F7FA", capBand: "#162642", belt: "#131820", sash: "#1A3461", sashTrim: "#E0BC4B", sideStripe: "#DFB948", hardware: "#E0BC4B", metalness: 0.92, nameplateBg: "#111A2B", nameplateBorder: "#E0BC4B", ribbonColors: ["#162642", "#E0BC4B", "#235991", "#8E1B24", "#E0BC4B"], isOpenLapel: true, showSideStripe: false, showBullion: false },
      white: { jacket: "#F7F8FA", trousers: "#F2F4F7", shirt: "#FFFFFF", tie: "#13203A", collarTrim: "#13203A", cuffTrim: "#E0BC4B", epauletteBg: "#13203A", capCrown: "#FAFBFD", capBand: "#13203A", belt: "#F2F4F7", sash: "#1A3461", sashTrim: "#E0BC4B", sideStripe: "#DFB948", hardware: "#E0BC4B", metalness: 0.92, nameplateBg: "#111A2B", nameplateBorder: "#E0BC4B", ribbonColors: ["#162642", "#2B72B3", "#E0BC4B", "#8E1B24", "#162642"], isOpenLapel: false, showSideStripe: false, showBullion: false },
      ceremonial: { jacket: "#FAFBFC", trousers: "#14171D", shirt: "#FFFFFF", tie: "#13203A", collarTrim: "#13203A", cuffTrim: "#E0BC4B", epauletteBg: "#13203A", capCrown: "#FCFDFF", capBand: "#13203A", belt: "#14171D", sash: "#1A3768", sashTrim: "#E9C85C", sideStripe: "#DFB948", hardware: "#E9C85C", metalness: 0.94, nameplateBg: "#111A2B", nameplateBorder: "#E9C85C", ribbonColors: ["#162642", "#E9C85C", "#2B72B3", "#E9C85C", "#8E1B24", "#162642"], isOpenLapel: false, showSideStripe: true, showBullion: true }
    }
  },
  airforce: {
    id: "airforce",
    labelKey: "uniform.branchAirforce",
    badgeSrc: "/badges/airforce.webp",
    accentColor: "#2C6291",
    styles: {
      service: { jacket: "#7E8FA3", trousers: "#718296", shirt: "#D9E4EF", tie: "#1E2D45", collarTrim: "#2C6291", cuffTrim: "#D8DFE6", epauletteBg: "#2C6291", capCrown: "#7E8FA3", capBand: "#2C6291", belt: "#1C2430", sash: "#2C6291", sashTrim: "#E0E6ED", sideStripe: "#4D8BC2", hardware: "#D8DFE6", metalness: 0.93, nameplateBg: "#1B2838", nameplateBorder: "#DCE3EB", ribbonColors: ["#2C6291", "#D8DFE6", "#4D8BC2", "#1E2D45", "#D8DFE6"], isOpenLapel: true, showSideStripe: false, showBullion: false },
      white: { jacket: "#F6F8FA", trousers: "#F1F4F7", shirt: "#FFFFFF", tie: "#1E2D45", collarTrim: "#275B8A", cuffTrim: "#D8DFE6", epauletteBg: "#275B8A", capCrown: "#F9FBFD", capBand: "#275B8A", belt: "#F1F4F7", sash: "#275B8A", sashTrim: "#E2E8F0", sideStripe: "#4D8BC2", hardware: "#DCE3EB", metalness: 0.93, nameplateBg: "#1B2838", nameplateBorder: "#DCE3EB", ribbonColors: ["#275B8A", "#73B2E6", "#DCE3EB", "#1E2D45", "#275B8A"], isOpenLapel: false, showSideStripe: false, showBullion: false },
      ceremonial: { jacket: "#F9FBFD", trousers: "#151820", shirt: "#FFFFFF", tie: "#1E2D45", collarTrim: "#275B8A", cuffTrim: "#4D8BC2", epauletteBg: "#275B8A", capCrown: "#FBFCFE", capBand: "#275B8A", belt: "#161A22", sash: "#275B8A", sashTrim: "#E6ECF2", sideStripe: "#4D8BC2", hardware: "#E6ECF2", metalness: 0.95, nameplateBg: "#182433", nameplateBorder: "#E6ECF2", ribbonColors: ["#275B8A", "#E6ECF2", "#4D8BC2", "#1E2D45", "#E6ECF2", "#275B8A"], isOpenLapel: false, showSideStripe: true, showBullion: true }
    }
  },
  police: {
    id: "police",
    labelKey: "uniform.branchPolice",
    badgeSrc: "/badges/police.webp",
    accentColor: "#7D1A2B",
    styles: {
      service: { jacket: "#625A49", trousers: "#585040", shirt: "#D1C4A8", tie: "#26211B", collarTrim: "#7D1A2B", cuffTrim: "#DCE2E8", epauletteBg: "#7D1A2B", capCrown: "#625A49", capBand: "#7D1A2B", belt: "#1D1815", sash: "#7D1A2B", sashTrim: "#E2E7EC", sideStripe: "#8A1E30", hardware: "#DCE2E8", metalness: 0.94, nameplateBg: "#231618", nameplateBorder: "#DCE2E8", ribbonColors: ["#7D1A2B", "#DCE2E8", "#4A121C", "#7D1A2B", "#B7BFC7"], isOpenLapel: true, showSideStripe: false, showBullion: false },
      white: { jacket: "#F5F5F4", trousers: "#F0F0EE", shirt: "#FFFFFF", tie: "#26211B", collarTrim: "#7D1A2B", cuffTrim: "#DCE2E8", epauletteBg: "#7D1A2B", capCrown: "#F8F8F7", capBand: "#7D1A2B", belt: "#F0F0EE", sash: "#7D1A2B", sashTrim: "#E2E7EC", sideStripe: "#8A1E30", hardware: "#E0E5EB", metalness: 0.94, nameplateBg: "#231618", nameplateBorder: "#E0E5EB", ribbonColors: ["#7D1A2B", "#E0E5EB", "#2D2A2E", "#7D1A2B", "#C9CED4"], isOpenLapel: false, showSideStripe: false, showBullion: false },
      ceremonial: { jacket: "#F8F8F7", trousers: "#161618", shirt: "#FFFFFF", tie: "#26211B", collarTrim: "#7D1A2B", cuffTrim: "#8A1E30", epauletteBg: "#7D1A2B", capCrown: "#F9F9F8", capBand: "#7D1A2B", belt: "#181617", sash: "#7D1A2B", sashTrim: "#E8ECF0", sideStripe: "#8A1E30", hardware: "#E8ECF0", metalness: 0.96, nameplateBg: "#231618", nameplateBorder: "#E8ECF0", ribbonColors: ["#7D1A2B", "#E8ECF0", "#4A121C", "#E8ECF0", "#7D1A2B", "#202226"], isOpenLapel: false, ceremonialSpike: true, showSideStripe: true, showBullion: true }
    }
  }
};

const CAM_PRESETS = {
  full: { position: [0.65, 1.32, 3.05], target: [0, 0.92, 0] },
  torso: { position: [0.28, 1.36, 1.52], target: [0, 1.24, 0] },
  cap: { position: [0.32, 1.72, 1.18], target: [0, 1.62, 0] },
  profile: { position: [2.65, 1.18, 0.45], target: [0, 0.95, 0] }
};

const HOTSPOTS = [
  { id: "cap", anchor: [0, 1.81, 0.14], cameraPreset: "cap", titleKey: "uniform.hsCapTitle", descKey: "uniform.hsCapDesc" },
  { id: "epaulette", anchor: [-0.21, 1.46, 0.04], cameraPreset: "torso", titleKey: "uniform.hsEpauletteTitle", descKey: "uniform.hsEpauletteDesc" },
  { id: "chest", anchor: [0.11, 1.28, 0.145], cameraPreset: "torso", titleKey: "uniform.hsChestTitle", descKey: "uniform.hsChestDesc" },
  { id: "belt", anchor: [0, 0.96, 0.135], cameraPreset: "full", titleKey: "uniform.hsBeltTitle", descKey: "uniform.hsBeltDesc" }
];

const FINISHES = {
  obsidian: { color: "#26292E", roughness: 0.54, metalness: 0.08, clearcoat: 0.12 },
  ivory: { color: "#E6E1D6", roughness: 0.44, metalness: 0.04, clearcoat: 0.18 },
  chrome: { color: "#C7CED6", roughness: 0.18, metalness: 0.92, clearcoat: 0.35 }
};

const _tr = (k, vars) => (typeof window.t === "function" ? window.t(k, vars) : k);

function makeFabricTextures() {
  const size = 256;
  const bc = document.createElement("canvas");
  bc.width = bc.height = size;
  const bCtx = bc.getContext("2d");
  const rc = document.createElement("canvas");
  rc.width = rc.height = size;
  const rCtx = rc.getContext("2d");
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const diag = (x + y) % 8;
      const bVal = Math.round(128 + (diag < 3 ? 22 : -14));
      const rVal = Math.round(212 + (diag < 3 ? -16 : 12));
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(x, y, 2, 2);
      rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rCtx.fillRect(x, y, 2, 2);
    }
  }
  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(9, 9);
  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(9, 9);
  return { bumpMap, roughnessMap };
}

function makeNameplateTex(text, bg, border) {
  const w = 512, h = 144;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = border; ctx.lineWidth = 10; ctx.strokeRect(8, 8, w - 16, h - 16);
  const label = (text || "ASTREBAR").trim().slice(0, 22).toUpperCase();
  let fs = 54;
  ctx.font = `700 ${fs}px Inter, "Noto Sans Thai", system-ui, sans-serif`;
  while (ctx.measureText(label).width > w - 68 && fs > 24) {
    fs -= 2;
    ctx.font = `700 ${fs}px Inter, "Noto Sans Thai", system-ui, sans-serif`;
  }
  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(label, w / 2, h / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRibbonTex(colors) {
  const w = 256, h = 96;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#18181b"; ctx.fillRect(0, 0, w, h);
  const pad = 4, rw = (w - pad * 4) / 3, rh = (h - pad * 3) / 2;
  let i = 0;
  for (let r = 0; r < 2; r++) {
    for (let col = 0; col < 3; col++) {
      const x = pad + col * (rw + pad), y = pad + r * (rh + pad);
      ctx.fillStyle = colors[i % colors.length] || "#8E1B24";
      ctx.fillRect(x, y, rw, rh);
      ctx.fillStyle = colors[(i + 1) % colors.length] || "#D4AF37";
      ctx.fillRect(x + rw * 0.22, y, rw * 0.14, rh);
      ctx.fillRect(x + rw * 0.64, y, rw * 0.14, rh);
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.fillRect(x + rw * 0.46, y, rw * 0.08, rh);
      i++;
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let activeCleanup = null;

export function destroyUniformStudio() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}
window.destroyUniformStudio = destroyUniformStudio;

export function mountUniformStudio() {
  destroyUniformStudio();
  const root = document.getElementById("uniformStudioRoot");
  const host = document.getElementById("uniformCanvasHost");
  if (!root || !host) return;

  const glTest = document.createElement("canvas");
  if (!(glTest.getContext("webgl2") || glTest.getContext("webgl"))) {
    host.innerHTML = `<div class="uniform-webgl-fallback"><p>${_tr("uniform.webglFallback")}</p></div>`;
    return;
  }

  const user = typeof window.getCurrentUser === "function" ? window.getCurrentUser() : null;
  const state = {
    branch: (user?.service_branch && BRANCHES[user.service_branch]) ? user.service_branch : "prep",
    style: "service",
    year: 1,
    showCap: true,
    showSash: false,
    showHotspots: true,
    nameplateText: (user?.full_name || "ASTREBAR").trim().slice(0, 22),
    mannequinFinish: "obsidian",
    lighting: "softbox",
    cameraPreset: "full",
    autoRotate: false,
    activeHotspot: null
  };

  const w = Math.max(host.clientWidth, 320);
  const h = Math.max(host.clientHeight, 360);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.innerHTML = "";
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new RoomEnvironment();
  const envRT = pmrem.fromScene(env, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.72;
  env.dispose();

  const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 40);
  camera.position.set(...CAM_PRESETS.full.position);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...CAM_PRESETS.full.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 1.05;
  controls.maxDistance = 4.6;
  controls.minPolarAngle = 0.28;
  controls.maxPolarAngle = Math.PI / 2 - 0.02;

  let camTween = null;
  controls.addEventListener("start", () => {
    camTween = null;
    if (state.autoRotate) {
      state.autoRotate = false;
      controls.autoRotate = false;
      document.getElementById("uniformSpinBtn")?.classList.remove("active");
    }
  });

  const hemi = new THREE.HemisphereLight("#F7F9FC", "#2B2D30", 0.65);
  const key = new THREE.DirectionalLight("#FFF7EC", 2.1);
  key.position.set(2.4, 3.6, 2.8);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  const fill = new THREE.DirectionalLight("#DCE8F8", 0.9);
  fill.position.set(-2.6, 1.9, 1.6);
  const rim = new THREE.DirectionalLight("#B8D8A3", 1.35);
  rim.position.set(-0.6, 2.7, -2.9);
  scene.add(hemi, key, fill, rim);

  const fabric = makeFabricTextures();
  const makeCloth = (color, sheen = 0.34) => new THREE.MeshPhysicalMaterial({
    color, roughness: 0.78, metalness: 0.02, sheen, sheenRoughness: 0.68,
    bumpMap: fabric.bumpMap, bumpScale: 0.0045, roughnessMap: fabric.roughnessMap
  });

  const matJacket = makeCloth("#5D6347", 0.36);
  const matTrousers = makeCloth("#565C42", 0.3);
  const matShirt = makeCloth("#D8CEB4", 0.22);
  const matTie = makeCloth("#2D3324", 0.28);
  const matEpBg = makeCloth("#4A5D23", 0.45);
  const matCapCrown = makeCloth("#5D6347", 0.34);
  const matCapBand = makeCloth("#4A5D23", 0.45);
  const matSash = makeCloth("#7F2323", 0.55);
  const matCollarTrim = new THREE.MeshStandardMaterial({ color: "#B48A3E", roughness: 0.55, metalness: 0.12 });
  const matCuffTrim = new THREE.MeshStandardMaterial({ color: "#B48A3E", roughness: 0.34, metalness: 0.78 });
  const matHardware = new THREE.MeshStandardMaterial({ color: "#D4AF37", roughness: 0.22, metalness: 0.92 });
  const matBelt = new THREE.MeshPhysicalMaterial({ color: "#221C16", roughness: 0.32, clearcoat: 0.35 });
  const matSashTrim = new THREE.MeshStandardMaterial({ color: "#D4AF37", roughness: 0.28, metalness: 0.85 });
  const matSideStripe = new THREE.MeshStandardMaterial({ color: "#D4AF37", roughness: 0.42, metalness: 0.28 });
  const matLeather = new THREE.MeshPhysicalMaterial({ color: "#111214", roughness: 0.16, clearcoat: 0.78, clearcoatRoughness: 0.14 });
  const matMannequin = new THREE.MeshPhysicalMaterial({ color: "#26292E", roughness: 0.54, metalness: 0.08, clearcoat: 0.12 });
  const matNameplate = new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.45 });
  const matRibbon = new THREE.MeshStandardMaterial({ roughness: 0.65 });
  const matEmblem = new THREE.MeshStandardMaterial({ color: "#D4AF37", roughness: 0.28, metalness: 0.72 });
  const plinthTopMat = new THREE.MeshStandardMaterial({ color: "#232528", roughness: 0.42, metalness: 0.18 });
  const plinthSideMat = new THREE.MeshStandardMaterial({ color: "#181A1C", roughness: 0.5, metalness: 0.3 });

  const rootGroup = new THREE.Group();
  const procGroup = new THREE.Group();
  const stCollarG = new THREE.Group();
  const lapelG = new THREE.Group();
  const capG = new THREE.Group();
  const spikeG = new THREE.Group();
  const sashG = new THREE.Group();
  const beltG = new THREE.Group();
  const sideStripeG = new THREE.Group();
  const bullionG = new THREE.Group();
  const yearRankG = new THREE.Group();
  let customModel = null;

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.09, 64), [plinthSideMat, plinthTopMat, plinthTopMat]);
  plinth.position.y = -0.045;
  plinth.receiveShadow = true;
  rootGroup.add(plinth);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.625, 0.006, 12, 96), new THREE.MeshStandardMaterial({ color: "#93C572", emissive: "#93C572", emissiveIntensity: 0.4 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.002;
  rootGroup.add(ring);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(4.5, 64), new THREE.ShadowMaterial({ opacity: 0.24 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.091;
  floor.receiveShadow = true;
  rootGroup.add(floor);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.066, 0.14, 28), matMannequin);
  neck.position.y = 1.5; procGroup.add(neck);
  const headPts = [[0, 1.54], [0.056, 1.55], [0.076, 1.585], [0.088, 1.635], [0.092, 1.685], [0.088, 1.735], [0.066, 1.775], [0.032, 1.796], [0, 1.802]].map(([x, y]) => new THREE.Vector2(x, y));
  const headGeo = new THREE.LatheGeometry(headPts, 36); headGeo.scale(0.95, 1, 1.08);
  procGroup.add(new THREE.Mesh(headGeo, matMannequin));

  const torsoPts = [[0, 0.72], [0.188, 0.725], [0.192, 0.78], [0.175, 0.87], [0.152, 0.96], [0.156, 1.04], [0.176, 1.15], [0.194, 1.27], [0.198, 1.36], [0.182, 1.43], [0.11, 1.455], [0.068, 1.472], [0, 1.472]].map(([x, y]) => new THREE.Vector2(x, y));
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 44); torsoGeo.scale(1.06, 1, 0.72);
  procGroup.add(new THREE.Mesh(torsoGeo, matJacket));

  const btnGeo = new THREE.SphereGeometry(0.0115, 16, 12); btnGeo.scale(1, 1, 0.45);
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Mesh(btnGeo, matHardware);
    b.position.set(0, 0.99 + i * 0.088, [0.118, 0.125, 0.136, 0.144, 0.145][i]);
    procGroup.add(b);
  }

  const plateFrame = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.025, 0.008), matHardware);
  plateFrame.position.set(-0.095, 1.292, 0.136); plateFrame.rotation.y = 0.22; procGroup.add(plateFrame);
  const plateFace = new THREE.Mesh(new THREE.PlaneGeometry(0.082, 0.022), matNameplate);
  plateFace.position.set(-0.096, 1.292, 0.141); plateFace.rotation.y = 0.22; procGroup.add(plateFace);
  const ribbonMesh = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.03, 0.008), matRibbon);
  ribbonMesh.position.set(0.096, 1.295, 0.136); ribbonMesh.rotation.y = -0.22; procGroup.add(ribbonMesh);

  const stCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.064, 32), matJacket);
  stCollar.scale.set(1.02, 1, 0.92); stCollar.position.set(0, 1.482, 0.002); stCollarG.add(stCollar);
  const stTrim = new THREE.Mesh(new THREE.TorusGeometry(0.073, 0.0045, 10, 40), matCollarTrim);
  stTrim.rotation.x = Math.PI / 2; stTrim.scale.set(1.02, 0.92, 1); stTrim.position.set(0, 1.508, 0.002); stCollarG.add(stTrim);
  procGroup.add(stCollarG);

  const shirtPanel = new THREE.Mesh(new THREE.ConeGeometry(0.076, 0.25, 4), matShirt);
  shirtPanel.rotation.x = Math.PI; shirtPanel.rotation.y = Math.PI / 4; shirtPanel.scale.set(1.05, 1, 0.24); shirtPanel.position.set(0, 1.355, 0.132); lapelG.add(shirtPanel);
  const tieBlade = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.185, 0.012), matTie);
  tieBlade.position.set(0, 1.358, 0.136); lapelG.add(tieBlade);
  const tieKnot = new THREE.Mesh(new THREE.OctahedronGeometry(0.017, 1), matTie);
  tieKnot.scale.set(1.05, 1.1, 0.65); tieKnot.position.set(0, 1.452, 0.125); lapelG.add(tieKnot);
  for (const s of [-1, 1]) {
    const lap = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.22, 0.018), matJacket);
    lap.position.set(s * 0.058, 1.362, 0.128); lap.rotation.z = s * -0.29; lap.rotation.y = s * -0.22; lapelG.add(lap);
  }
  procGroup.add(lapelG);

  for (const s of [-1, 1]) {
    const ap = new THREE.Group(); ap.position.set(s * 0.228, 1.375, -0.005); ap.rotation.z = s * 0.115;
    ap.add(new THREE.Mesh(new THREE.SphereGeometry(0.072, 20, 16), matJacket));
    const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.05, 0.56, 24), matJacket); sl.position.y = -0.28; ap.add(sl);
    const cb = new THREE.Mesh(new THREE.CylinderGeometry(0.0518, 0.0512, 0.018, 24), matCuffTrim); cb.position.y = -0.525; ap.add(cb);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 14), matMannequin); hand.scale.set(0.75, 1.55, 0.95); hand.position.y = -0.605; ap.add(hand);
    procGroup.add(ap);

    const bd = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.016, 0.064), matEpBg);
    bd.position.set(s * 0.175, 1.445, 0); bd.rotation.z = s * -0.17; procGroup.add(bd);
    for (let k = -2; k <= 2; k++) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.004, 0.048, 8), matHardware);
      st.position.set(s * 0.252, 1.408, k * 0.012); st.rotation.z = s * 0.18; bullionG.add(st);
    }
  }
  procGroup.add(bullionG, yearRankG);

  const beltBand = new THREE.Mesh(new THREE.CylinderGeometry(0.159, 0.161, 0.046, 40), matBelt);
  beltBand.scale.set(1.06, 1, 0.75); beltBand.position.y = 0.96; beltG.add(beltBand);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.052, 0.014), matHardware);
  buckle.position.set(0, 0.96, 0.123); beltG.add(buckle); procGroup.add(beltG);

  const sashCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.14, 1.445, 0.03), new THREE.Vector3(-0.07, 1.29, 0.15), new THREE.Vector3(0.03, 1.12, 0.145),
    new THREE.Vector3(0.13, 0.96, 0.11), new THREE.Vector3(0.16, 0.94, 0), new THREE.Vector3(0.08, 1.12, -0.13),
    new THREE.Vector3(-0.06, 1.32, -0.13), new THREE.Vector3(-0.14, 1.445, 0.03)
  ]);
  sashG.add(new THREE.Mesh(new THREE.TubeGeometry(sashCurve, 64, 0.024, 10, true), matSash));
  sashG.add(new THREE.Mesh(new THREE.TubeGeometry(sashCurve, 64, 0.027, 8, true), matSashTrim));
  procGroup.add(sashG);

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.156, 0.162, 0.16, 36), matTrousers);
  pelvis.scale.set(1.04, 1, 0.72); pelvis.position.y = 0.72; procGroup.add(pelvis);
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.064, 0.64, 28), matTrousers); leg.position.set(s * 0.092, 0.39, 0); procGroup.add(leg);
    const str = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.65, 0.02), matSideStripe); str.position.set(s * 0.168, 0.395, 0); str.rotation.z = s * 0.031; sideStripeG.add(str);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.056, 0.21), matLeather); shoe.position.set(s * 0.092, 0.028, 0.058); procGroup.add(shoe);
    const ank = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.058, 0.1, 20), matLeather); ank.position.set(s * 0.092, 0.052, 0); procGroup.add(ank);
  }
  procGroup.add(sideStripeG);

  capG.position.set(0, 1.715, 0.008); capG.rotation.x = -0.09;
  const crownPts = [[0.095, 0], [0.105, 0.032], [0.128, 0.068], [0.14, 0.095], [0.132, 0.112], [0.09, 0.119], [0, 0.121]].map(([x, y]) => new THREE.Vector2(x, y));
  const crownGeo = new THREE.LatheGeometry(crownPts, 40); crownGeo.scale(0.98, 1, 1.08);
  capG.add(new THREE.Mesh(crownGeo, matCapCrown));
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.097, 0.044, 40), matCapBand); band.scale.set(0.98, 1, 1.08); band.position.y = 0.014; capG.add(band);
  const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.142, 0.014, 32, 1, false, -Math.PI * 0.36, Math.PI * 0.72), matLeather);
  visor.position.set(0, -0.004, 0.036); visor.rotation.x = 0.28; capG.add(visor);
  const emblemFace = new THREE.Mesh(new THREE.CircleGeometry(0.021, 28), matEmblem); emblemFace.rotation.x = -0.18; emblemFace.position.set(0, 0.069, 0.13); capG.add(emblemFace);
  const spike = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.088, 20), matHardware); spike.position.y = 0.175; spikeG.add(spike); capG.add(spikeG);
  procGroup.add(capG);

  procGroup.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  rootGroup.add(procGroup);
  scene.add(rootGroup);

  const badgeCache = new Map();
  const texLoader = new THREE.TextureLoader();
  let nameplateTex = null, ribbonTex = null;

  function rebuildYear(y) {
    while (yearRankG.children.length) {
      const ch = yearRankG.children[0];
      yearRankG.remove(ch);
      ch.geometry?.dispose();
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < y; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.0085, 0.006, 0.044), matHardware);
        const off = -0.022 + i * 0.0155;
        bar.position.set(s * (0.175 + off), 1.454 + off * s * -0.17, 0);
        bar.rotation.z = s * -0.17;
        yearRankG.add(bar);
        const chev = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.009, 0.06), matHardware);
        chev.position.set(s * (0.292 + i * 0.003), 1.19 - i * 0.024, 0);
        chev.rotation.z = s * 0.115;
        yearRankG.add(chev);
      }
    }
  }

  function applyTheme() {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    plinthTopMat.color.set(dark ? "#232528" : "#E6E8EC");
    plinthSideMat.color.set(dark ? "#181A1C" : "#CFD3DA");
    document.getElementById("uniformStageCard")?.classList.toggle("is-dark", dark);
  }

  function applyLighting() {
    const l = state.lighting;
    if (l === "runway") { hemi.intensity = 0.35; key.color.set("#FFFFFF"); key.intensity = 2.75; rim.color.set("#93C572"); rim.intensity = 2.35; }
    else if (l === "golden") { hemi.intensity = 0.52; key.color.set("#FFD8A6"); key.intensity = 2.55; rim.color.set("#FFE3B3"); rim.intensity = 1.65; }
    else { hemi.intensity = 0.72; key.color.set("#FFF9F0"); key.intensity = 2.05; rim.color.set("#D2E8C4"); rim.intensity = 1.3; }
  }

  function syncUIAndScene() {
    const bp = BRANCHES[state.branch];
    const pal = bp.styles[state.style];
    matJacket.color.set(pal.jacket); matTrousers.color.set(pal.trousers); matShirt.color.set(pal.shirt);
    matTie.color.set(pal.tie); matCollarTrim.color.set(pal.collarTrim); matCuffTrim.color.set(pal.cuffTrim);
    matEpBg.color.set(pal.epauletteBg); matCapCrown.color.set(pal.capCrown); matCapBand.color.set(pal.capBand);
    matBelt.color.set(pal.belt); matSash.color.set(pal.sash); matSashTrim.color.set(pal.sashTrim);
    matSideStripe.color.set(pal.sideStripe); matHardware.color.set(pal.hardware); matHardware.metalness = pal.metalness;

    const fin = FINISHES[state.mannequinFinish];
    matMannequin.color.set(fin.color); matMannequin.roughness = fin.roughness; matMannequin.metalness = fin.metalness; matMannequin.clearcoat = fin.clearcoat;

    nameplateTex?.dispose();
    nameplateTex = makeNameplateTex(state.nameplateText, pal.nameplateBg, pal.nameplateBorder);
    matNameplate.map = nameplateTex; matNameplate.needsUpdate = true;

    ribbonTex?.dispose();
    ribbonTex = makeRibbonTex(pal.ribbonColors);
    matRibbon.map = ribbonTex; matRibbon.needsUpdate = true;

    if (!bp.badgeSrc) {
      matEmblem.map = null; matEmblem.color.set(pal.hardware); matEmblem.metalness = 0.85; matEmblem.needsUpdate = true;
    } else if (badgeCache.has(bp.badgeSrc)) {
      matEmblem.map = badgeCache.get(bp.badgeSrc); matEmblem.color.set("#FFFFFF"); matEmblem.metalness = 0.15; matEmblem.needsUpdate = true;
    } else {
      texLoader.load(bp.badgeSrc, (tx) => { tx.colorSpace = THREE.SRGBColorSpace; badgeCache.set(bp.badgeSrc, tx); if (state.branch === bp.id) { matEmblem.map = tx; matEmblem.color.set("#FFFFFF"); matEmblem.metalness = 0.15; matEmblem.needsUpdate = true; } });
    }

    lapelG.visible = pal.isOpenLapel; stCollarG.visible = !pal.isOpenLapel;
    capG.visible = state.showCap; spikeG.visible = Boolean(pal.ceremonialSpike);
    sashG.visible = state.showSash; beltG.visible = state.showSash || state.style !== "service";
    sideStripeG.visible = pal.showSideStripe; bullionG.visible = pal.showBullion;
    rebuildYear(state.year);
    controls.autoRotate = state.autoRotate;
    applyLighting();

    const styleKey = state.style === "white" ? "uniform.styleWhite" : state.style === "ceremonial" ? "uniform.styleCeremonial" : "uniform.styleService";
    const brEl = document.getElementById("uniformStageBranch");
    const stEl = document.getElementById("uniformStageStyle");
    const dotEl = document.getElementById("uniformStageDot");
    if (brEl) brEl.textContent = _tr(bp.labelKey);
    if (stEl) stEl.textContent = _tr(styleKey);
    if (dotEl) dotEl.style.background = bp.accentColor;
    document.querySelectorAll("#uniformYearSeg [data-uyear]").forEach((b) => {
      b.textContent = _tr("uniform.yearShort", { n: b.getAttribute("data-uyear") });
    });
  }

  function tweenCamera(preset) {
    const p = CAM_PRESETS[preset] || CAM_PRESETS.full;
    state.cameraPreset = preset;
    camTween = { start: performance.now(), dur: 560, fp: camera.position.clone(), tp: new THREE.Vector3(...p.position), ft: controls.target.clone(), tt: new THREE.Vector3(...p.target) };
    document.querySelectorAll("#uniformCamDock [data-cam]").forEach((b) => b.classList.toggle("active", b.getAttribute("data-cam") === preset));
  }

  // Hotspots DOM pins
  const hsLayer = document.getElementById("uniformHotspotsLayer");
  const hsCard = document.getElementById("uniformHotspotCard");
  const hsBtns = {};
  if (hsLayer) {
    hsLayer.innerHTML = "";
    HOTSPOTS.forEach((hs, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "uniform-hotspot-pin";
      btn.innerHTML = `<span>${idx + 1}</span>`;
      btn.onclick = () => {
        if (state.activeHotspot === hs.id) { state.activeHotspot = null; if (hsCard) hsCard.style.display = "none"; return; }
        state.activeHotspot = hs.id;
        tweenCamera(hs.cameraPreset);
        document.getElementById("uniformHotspotTitle").textContent = _tr(hs.titleKey);
        document.getElementById("uniformHotspotDesc").textContent = _tr(hs.descKey);
        if (hsCard) hsCard.style.display = "block";
      };
      hsLayer.appendChild(btn);
      hsBtns[hs.id] = btn;
    });
  }
  document.getElementById("uniformHotspotClose")?.addEventListener("click", () => { state.activeHotspot = null; if (hsCard) hsCard.style.display = "none"; });

  // Controls binding
  const nameInput = document.getElementById("uniformNameplateInput");
  if (nameInput) {
    nameInput.value = state.nameplateText;
    nameInput.oninput = () => { state.nameplateText = nameInput.value; syncUIAndScene(); };
  }
  document.querySelectorAll("#uniformBranchGrid [data-ubranch]").forEach((b) => {
    b.onclick = () => {
      state.branch = b.getAttribute("data-ubranch");
      document.querySelectorAll("#uniformBranchGrid [data-ubranch]").forEach((x) => x.classList.toggle("active", x === b));
      syncUIAndScene();
    };
  });
  document.querySelectorAll("#uniformStyleSeg [data-ustyle]").forEach((b) => {
    b.onclick = () => {
      state.style = b.getAttribute("data-ustyle");
      if (state.style === "ceremonial") { state.showSash = true; const st = document.getElementById("uniformSashToggle"); if (st) st.checked = true; }
      document.querySelectorAll("#uniformStyleSeg [data-ustyle]").forEach((x) => x.classList.toggle("active", x === b));
      syncUIAndScene();
    };
  });
  document.querySelectorAll("#uniformYearSeg [data-uyear]").forEach((b) => {
    b.onclick = () => {
      state.year = Number(b.getAttribute("data-uyear"));
      document.querySelectorAll("#uniformYearSeg [data-uyear]").forEach((x) => x.classList.toggle("active", x === b));
      syncUIAndScene();
    };
  });
  document.querySelectorAll("#uniformFinishSeg [data-ufinish]").forEach((b) => {
    b.onclick = () => {
      state.mannequinFinish = b.getAttribute("data-ufinish");
      document.querySelectorAll("#uniformFinishSeg [data-ufinish]").forEach((x) => x.classList.toggle("active", x === b));
      syncUIAndScene();
    };
  });
  document.querySelectorAll("#uniformLightSeg [data-ulight]").forEach((b) => {
    b.onclick = () => {
      state.lighting = b.getAttribute("data-ulight");
      document.querySelectorAll("#uniformLightSeg [data-ulight]").forEach((x) => x.classList.toggle("active", x === b));
      syncUIAndScene();
    };
  });
  document.getElementById("uniformCapToggle")?.addEventListener("change", (e) => { state.showCap = e.target.checked; syncUIAndScene(); });
  document.getElementById("uniformSashToggle")?.addEventListener("change", (e) => { state.showSash = e.target.checked; syncUIAndScene(); });
  document.getElementById("uniformHotspotsToggle")?.addEventListener("change", (e) => {
    state.showHotspots = e.target.checked;
    if (hsLayer) hsLayer.style.display = state.showHotspots ? "block" : "none";
    if (!state.showHotspots && hsCard) hsCard.style.display = "none";
  });
  document.querySelectorAll("#uniformCamDock [data-cam]").forEach((b) => { b.onclick = () => { state.autoRotate = false; document.getElementById("uniformSpinBtn")?.classList.remove("active"); tweenCamera(b.getAttribute("data-cam")); }; });
  document.getElementById("uniformSpinBtn")?.addEventListener("click", (e) => { state.autoRotate = !state.autoRotate; e.currentTarget.classList.toggle("active", state.autoRotate); controls.autoRotate = state.autoRotate; });
  document.getElementById("uniformResetBtn")?.addEventListener("click", () => { state.autoRotate = false; state.activeHotspot = null; if (hsCard) hsCard.style.display = "none"; document.getElementById("uniformSpinBtn")?.classList.remove("active"); tweenCamera("full"); });

  // Snapshot PNG export
  document.getElementById("uniformSnapshotBtn")?.addEventListener("click", () => {
    renderer.render(scene, camera);
    const out = document.createElement("canvas");
    out.width = renderer.domElement.width; out.height = renderer.domElement.height;
    const ctx = out.getContext("2d");
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    const grad = ctx.createRadialGradient(out.width / 2, out.height * 0.42, 40, out.width / 2, out.height / 2, out.width * 0.7);
    grad.addColorStop(0, dark ? "#2B2F2A" : "#FFFFFF");
    grad.addColorStop(1, dark ? "#141516" : "#E6EAE4");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(renderer.domElement, 0, 0);
    const a = document.createElement("a");
    a.href = out.toDataURL("image/png");
    a.download = `astrebar-uniform-${state.branch}-${state.style}.png`;
    a.click();
    if (typeof window.showToast === "function") window.showToast({ type: "success", message: _tr("uniform.snapshotDone") });
  });

  // Custom .GLB import
  const glbInput = document.getElementById("uniformGlbInput");
  document.getElementById("uniformGlbBtn")?.addEventListener("click", () => glbInput?.click());
  glbInput?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync(url);
      if (customModel) rootGroup.remove(customModel);
      customModel = gltf.scene;
      const box = new THREE.Box3().setFromObject(customModel);
      const sz = new THREE.Vector3(), ctr = new THREE.Vector3();
      box.getSize(sz); box.getCenter(ctr);
      const scale = 1.78 / Math.max(sz.y, 0.001);
      customModel.scale.setScalar(scale);
      customModel.position.set(-ctr.x * scale, -box.min.y * scale, -ctr.z * scale);
      procGroup.visible = false;
      rootGroup.add(customModel);
      tweenCamera("full");
      if (typeof window.showToast === "function") window.showToast({ type: "success", message: _tr("uniform.glbLoaded", { name: file.name }) });
    } catch {
      if (typeof window.showToast === "function") window.showToast({ type: "error", message: _tr("uniform.glbError") });
    } finally {
      URL.revokeObjectURL(url);
    }
  });

  applyTheme();
  syncUIAndScene();

  const ro = new ResizeObserver(() => {
    const nw = Math.max(host.clientWidth, 1), nh = Math.max(host.clientHeight, 1);
    camera.aspect = nw / nh; camera.updateProjectionMatrix(); renderer.setSize(nw, nh);
  });
  ro.observe(host);

  const themeObserver = new MutationObserver(applyTheme);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  const projVec = new THREE.Vector3();
  let raf = 0, alive = true;
  const loop = (now) => {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    if (camTween) {
      const t = Math.min(1, (now - camTween.start) / camTween.dur);
      const ease = 1 - Math.pow(1 - t, 3);
      camera.position.lerpVectors(camTween.fp, camTween.tp, ease);
      controls.target.lerpVectors(camTween.ft, camTween.tt, ease);
      if (t >= 1) camTween = null;
    }
    controls.update();
    renderer.render(scene, camera);
    if (state.showHotspots && !customModel) {
      const cw = host.clientWidth, ch = host.clientHeight;
      for (const hs of HOTSPOTS) {
        const el = hsBtns[hs.id]; if (!el) continue;
        projVec.set(...hs.anchor).project(camera);
        const vis = projVec.z > -1 && projVec.z < 1 && (hs.id !== "cap" || state.showCap);
        el.style.transform = `translate3d(${((projVec.x * 0.5 + 0.5) * cw).toFixed(1)}px, ${((-projVec.y * 0.5 + 0.5) * ch).toFixed(1)}px, 0) translate(-50%, -50%)`;
        el.style.opacity = vis ? "1" : "0";
        el.style.pointerEvents = vis ? "auto" : "none";
      }
    }
  };
  raf = requestAnimationFrame(loop);

  activeCleanup = () => {
    alive = false;
    cancelAnimationFrame(raf);
    ro.disconnect();
    themeObserver.disconnect();
    controls.dispose();
    nameplateTex?.dispose();
    ribbonTex?.dispose();
    fabric.bumpMap.dispose();
    fabric.roughnessMap.dispose();
    envRT.dispose();
    pmrem.dispose();
    renderer.dispose();
  };
}
