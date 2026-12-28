import * as THREE from "https://esm.sh/three@0.174.0";
import { OrbitControls } from "https://esm.sh/three@0.174.0/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "https://esm.sh/three@0.174.0/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "https://esm.sh/three@0.174.0/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "https://esm.sh/three@0.174.0/examples/jsm/loaders/DRACOLoader.js";
import { KTX2Loader } from "https://esm.sh/three@0.174.0/examples/jsm/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "https://esm.sh/three@0.174.0/examples/jsm/libs/meshopt_decoder.module.js";

const MANIFEST_URL = "/models/uniforms/manifest.json";
const DRACO_DECODER_PATH = "https://www.gstatic.com/draco/versioned/decoders/1.5.7/";
const KTX2_TRANSCODER_PATH = "https://cdn.jsdelivr.net/npm/three@0.174.0/examples/jsm/libs/basis/";

const GOLD = "#D4AF37";
const SILVER = "#D5DAE0";
const WHITE = "#F4F5F2";
const BLACK = "#17181B";
const LEATHER = "#121316";
const KHAKI_GREEN = "#5E5F43";
const NAVY_KHAKI = "#B49A68";
const POLICE_KHAKI = "#7B6A4E";
const AF_GRAY = "#6F7E8E";

const RIBBONS_GOLD = ["#8E1B24", GOLD, "#2B5B3F", "#204575", "#F2F2F2"];
const RIBBONS_SILVER = ["#6E1A26", SILVER, "#3A2A2E", "#204575", "#F2F2F2"];

const BASE_STYLE = {
  jacket: WHITE,
  trousers: WHITE,
  shirt: "#FFFFFF",
  tie: "#1E1F22",
  collar: "standing",
  collarTrim: WHITE,
  cuffTrim: WHITE,
  cuffMetal: 0.05,
  epauletteBg: "#1F2328",
  capCrown: "#F7F7F5",
  capBand: "#1A1A1C",
  chinstrap: GOLD,
  headgear: "peaked",
  helmet: "#F7F7F5",
  plume: "#111111",
  belt: LEATHER,
  showBelt: false,
  sash: "#E9E4D6",
  sashTrim: GOLD,
  sideStripe: GOLD,
  showSideStripe: false,
  showBullion: false,
  showRibbons: true,
  hardware: GOLD,
  metalness: 0.9,
  shoes: LEATHER,
  nameplateBg: "#1C1D1F",
  nameplateBorder: GOLD,
  ribbonColors: RIBBONS_GOLD
};

const mkStyle = (ov) => ({ ...BASE_STYLE, ...ov });

const BRANCHES = {
  prep: {
    id: "prep",
    labelKey: "uniform.branchPrep",
    badgeSrc: null,
    accentColor: "#8A8F96",
    styles: {
      service: mkStyle({
        jacket: "#F4F4F1",
        shirt: "#F4F4F1",
        trousers: KHAKI_GREEN,
        collar: "shirt",
        cuffTrim: "#F4F4F1",
        epauletteBg: "#3B3F2C",
        capCrown: "#8A8F96",
        capBand: "#6F747B",
        chinstrap: LEATHER,
        belt: KHAKI_GREEN,
        showBelt: true,
        showRibbons: false
      }),
      white: mkStyle({}),
      ceremonial: mkStyle({ trousers: BLACK })
    }
  },
  army: {
    id: "army",
    labelKey: "uniform.branchArmy",
    badgeSrc: "/badges/army.webp",
    accentColor: "#A3212B",
    styles: {
      service: mkStyle({
        jacket: KHAKI_GREEN,
        trousers: KHAKI_GREEN,
        shirt: "#7B7A5C",
        tie: "#1E1F18",
        collar: "lapel",
        collarTrim: GOLD,
        cuffTrim: KHAKI_GREEN,
        epauletteBg: "#A3212B",
        capCrown: KHAKI_GREEN,
        capBand: "#4C4D36",
        chinstrap: LEATHER
      }),
      white: mkStyle({ epauletteBg: "#A3212B", chinstrap: LEATHER }),
      ceremonial: mkStyle({
        jacket: "#B3202A",
        trousers: BLACK,
        collarTrim: "#141416",
        cuffTrim: "#141416",
        epauletteBg: "#B3202A",
        headgear: "plumed",
        plume: "#111111",
        belt: "#F2F2EE",
        showBelt: true,
        sash: "#F4F4F0",
        sideStripe: "#C0242E",
        showSideStripe: true,
        showBullion: true
      })
    }
  },
  navy: {
    id: "navy",
    labelKey: "uniform.branchNavy",
    badgeSrc: "/badges/navy.webp",
    accentColor: "#1B2A44",
    styles: {
      service: mkStyle({
        jacket: NAVY_KHAKI,
        shirt: NAVY_KHAKI,
        trousers: NAVY_KHAKI,
        collar: "shirt",
        cuffTrim: NAVY_KHAKI,
        epauletteBg: "#1B2A44",
        capCrown: NAVY_KHAKI,
        belt: LEATHER,
        showBelt: true
      }),
      white: mkStyle({ epauletteBg: "#1B2A44", shoes: "#ECECE8" }),
      ceremonial: mkStyle({ epauletteBg: "#1B2A44", sash: LEATHER, sashTrim: GOLD })
    }
  },
  airforce: {
    id: "airforce",
    labelKey: "uniform.branchAirforce",
    badgeSrc: "/badges/airforce.webp",
    accentColor: "#6E9FCF",
    styles: {
      service: mkStyle({
        jacket: AF_GRAY,
        trousers: AF_GRAY,
        shirt: "#C9D3DC",
        tie: "#1A2233",
        collar: "lapel",
        collarTrim: GOLD,
        cuffTrim: AF_GRAY,
        epauletteBg: "#2B3A4F",
        capCrown: AF_GRAY,
        capBand: "#56636F",
        chinstrap: LEATHER
      }),
      white: mkStyle({ epauletteBg: "#2B3A4F" }),
      ceremonial: mkStyle({
        jacket: "#6E9FCF",
        trousers: "#7E8790",
        collarTrim: "#7E8790",
        cuffTrim: "#7E8790",
        epauletteBg: "#2B3A4F",
        headgear: "plumed",
        plume: "#8EC1EC",
        belt: "#F2F2EE",
        showBelt: true,
        sash: "#F4F4F0",
        sideStripe: "#E3B53D",
        showSideStripe: true,
        showBullion: true
      })
    }
  },
  police: {
    id: "police",
    labelKey: "uniform.branchPolice",
    badgeSrc: "/badges/police.webp",
    accentColor: "#6E1A26",
    styles: {
      service: mkStyle({
        jacket: POLICE_KHAKI,
        trousers: POLICE_KHAKI,
        shirt: "#A8977A",
        tie: "#2A2219",
        collar: "lapel",
        collarTrim: SILVER,
        cuffTrim: POLICE_KHAKI,
        epauletteBg: "#6E1A26",
        capCrown: POLICE_KHAKI,
        capBand: "#5E5039",
        chinstrap: LEATHER,
        hardware: SILVER,
        nameplateBorder: SILVER,
        ribbonColors: RIBBONS_SILVER
      }),
      white: mkStyle({
        epauletteBg: "#6E1A26",
        chinstrap: SILVER,
        hardware: SILVER,
        sashTrim: SILVER,
        nameplateBorder: SILVER,
        ribbonColors: RIBBONS_SILVER
      }),
      ceremonial: mkStyle({
        epauletteBg: "#6E1A26",
        chinstrap: SILVER,
        hardware: SILVER,
        sash: "#E9ECEF",
        sashTrim: SILVER,
        nameplateBorder: SILVER,
        ribbonColors: RIBBONS_SILVER
      })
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

  document.querySelectorAll("#uniformBranchGrid [data-ubranch]").forEach((x) => {
    x.classList.toggle("active", x.getAttribute("data-ubranch") === state.branch);
  });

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

  const matJacket = makeCloth("#F4F4F1", 0.36);
  const matTrousers = makeCloth(KHAKI_GREEN, 0.3);
  const matShirt = makeCloth("#F4F4F1", 0.22);
  const matTie = makeCloth("#1E1F22", 0.28);
  const matEpBg = makeCloth("#3B3F2C", 0.45);
  const matCapCrown = makeCloth("#8A8F96", 0.34);
  const matCapBand = makeCloth("#6F747B", 0.45);
  const matSash = makeCloth("#E9E4D6", 0.55);
  const matCollarTrim = new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.55, metalness: 0.12 });
  const matCuffTrim = new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.34, metalness: 0.05 });
  const matHardware = new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.22, metalness: 0.9 });
  const matBelt = new THREE.MeshPhysicalMaterial({ color: LEATHER, roughness: 0.32, clearcoat: 0.35 });
  const matSashTrim = new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.28, metalness: 0.85 });
  const matSideStripe = new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.42, metalness: 0.28 });
  const matLeather = new THREE.MeshPhysicalMaterial({ color: "#111214", roughness: 0.16, clearcoat: 0.78, clearcoatRoughness: 0.14 });
  const matShoes = matLeather.clone();
  const matChinstrap = new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.3, metalness: 0.85 });
  const matHelmet = new THREE.MeshPhysicalMaterial({ color: "#F7F7F5", roughness: 0.38, metalness: 0.02, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  const matPlume = new THREE.MeshPhysicalMaterial({ color: "#111111", roughness: 0.9, sheen: 0.8, sheenRoughness: 0.5, side: THREE.DoubleSide });
  const matMannequin = new THREE.MeshPhysicalMaterial({ color: "#26292E", roughness: 0.54, metalness: 0.08, clearcoat: 0.12 });
  const matNameplate = new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.45 });
  const matRibbon = new THREE.MeshStandardMaterial({ roughness: 0.65 });
  const matEmblem = new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.28, metalness: 0.72 });
  const plinthTopMat = new THREE.MeshStandardMaterial({ color: "#232528", roughness: 0.42, metalness: 0.18 });
  const plinthSideMat = new THREE.MeshStandardMaterial({ color: "#181A1C", roughness: 0.5, metalness: 0.3 });

  const rootGroup = new THREE.Group();
  const procGroup = new THREE.Group();
  const stCollarG = new THREE.Group();
  const lapelG = new THREE.Group();
  const shirtCollarG = new THREE.Group();
  const hipPocketG = new THREE.Group();
  const ribbonG = new THREE.Group();
  const capG = new THREE.Group();
  const helmetG = new THREE.Group();
  const sashG = new THREE.Group();
  const beltG = new THREE.Group();
  const sideStripeG = new THREE.Group();
  const bullionG = new THREE.Group();
  const yearRankG = new THREE.Group();
  const modelOverlay = new THREE.Group();

  let customModel = null;
  let gltfLoader = null, dracoLoader = null, ktx2Loader = null;
  let manifest = {};
  const modelCache = new Map();
  let manifestModel = null;
  let manifestModelKey = null;
  let manifestEntry = null;
  let modelLoadToken = 0;
  let modelStatus = { state: "mannequin" };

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
  const miniBtnGeo = new THREE.SphereGeometry(0.0072, 12, 10); miniBtnGeo.scale(1, 1, 0.45);
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Mesh(btnGeo, matHardware);
    b.position.set(0, 0.99 + i * 0.088, [0.118, 0.125, 0.136, 0.144, 0.145][i]);
    procGroup.add(b);
  }

  for (const s of [-1, 1]) {
    const cPocket = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.085, 0.016), matJacket);
    cPocket.position.set(s * 0.095, 1.215, 0.131); cPocket.rotation.y = s * -0.22; procGroup.add(cPocket);
    const cFlap = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.026, 0.021), matJacket);
    cFlap.position.set(s * 0.096, 1.253, 0.134); cFlap.rotation.y = s * -0.22; procGroup.add(cFlap);
    const cBtn = new THREE.Mesh(miniBtnGeo, matHardware);
    cBtn.position.set(s * 0.098, 1.246, 0.145); procGroup.add(cBtn);

    const hPocket = new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.095, 0.018), matJacket);
    hPocket.position.set(s * 0.115, 0.855, 0.121); hPocket.rotation.y = s * -0.24; hipPocketG.add(hPocket);
    const hFlap = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.028, 0.022), matJacket);
    hFlap.position.set(s * 0.116, 0.898, 0.124); hFlap.rotation.y = s * -0.24; hipPocketG.add(hFlap);
    const hBtn = new THREE.Mesh(miniBtnGeo, matHardware);
    hBtn.position.set(s * 0.118, 0.89, 0.136); hipPocketG.add(hBtn);
  }
  procGroup.add(hipPocketG);

  const plateFrame = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.025, 0.008), matHardware);
  plateFrame.position.set(-0.095, 1.292, 0.136); plateFrame.rotation.y = 0.22; procGroup.add(plateFrame);
  const plateFace = new THREE.Mesh(new THREE.PlaneGeometry(0.082, 0.022), matNameplate);
  plateFace.position.set(-0.096, 1.292, 0.141); plateFace.rotation.y = 0.22; procGroup.add(plateFace);
  const ribbonMesh = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.03, 0.008), matRibbon);
  ribbonMesh.position.set(0.096, 1.295, 0.136); ribbonMesh.rotation.y = -0.22; ribbonG.add(ribbonMesh);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.006, 20), matEmblem);
  pin.rotation.x = Math.PI / 2; pin.rotation.z = 0.18; pin.position.set(0.095, 1.335, 0.133); ribbonG.add(pin);
  procGroup.add(ribbonG);

  // Shirt-only fold collar
  const shirtBand = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.009, 10, 40), matJacket);
  shirtBand.rotation.x = Math.PI / 2; shirtBand.scale.set(1.02, 0.92, 1); shirtBand.position.set(0, 1.478, 0.002); shirtCollarG.add(shirtBand);
  for (const s of [-1, 1]) {
    const pt = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.034, 0.008), matJacket);
    pt.position.set(s * 0.04, 1.462, 0.074); pt.rotation.set(-0.35, s * -0.5, s * 0.62); shirtCollarG.add(pt);
  }
  procGroup.add(shirtCollarG);

  // Standing collar
  const stCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.064, 32), matJacket);
  stCollar.scale.set(1.02, 1, 0.92); stCollar.position.set(0, 1.482, 0.002); stCollarG.add(stCollar);
  const stTrim = new THREE.Mesh(new THREE.TorusGeometry(0.073, 0.0045, 10, 40), matCollarTrim);
  stTrim.rotation.x = Math.PI / 2; stTrim.scale.set(1.02, 0.92, 1); stTrim.position.set(0, 1.508, 0.002); stCollarG.add(stTrim);
  for (const s of [-1, 1]) {
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.022, 0.008), matCollarTrim);
    tab.position.set(s * 0.042, 1.484, 0.064); tab.rotation.y = s * 0.55; stCollarG.add(tab);
  }
  procGroup.add(stCollarG);

  // Open lapel collar
  const shirtPanel = new THREE.Mesh(new THREE.ConeGeometry(0.076, 0.25, 4), matShirt);
  shirtPanel.rotation.x = Math.PI; shirtPanel.rotation.y = Math.PI / 4; shirtPanel.scale.set(1.05, 1, 0.24); shirtPanel.position.set(0, 1.355, 0.132); lapelG.add(shirtPanel);
  const tieBlade = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.185, 0.012), matTie);
  tieBlade.position.set(0, 1.358, 0.136); lapelG.add(tieBlade);
  const tieKnot = new THREE.Mesh(new THREE.OctahedronGeometry(0.017, 1), matTie);
  tieKnot.scale.set(1.05, 1.1, 0.65); tieKnot.position.set(0, 1.452, 0.125); lapelG.add(tieKnot);
  for (const s of [-1, 1]) {
    const lap = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.22, 0.018), matJacket);
    lap.position.set(s * 0.058, 1.362, 0.128); lap.rotation.z = s * -0.29; lap.rotation.y = s * -0.22; lapelG.add(lap);
    const lapTrim = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.024, 0.008), matCollarTrim);
    lapTrim.position.set(s * 0.068, 1.418, 0.139); lapTrim.rotation.z = s * -0.29; lapTrim.rotation.y = s * -0.22; lapelG.add(lapTrim);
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
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.056, 0.21), matShoes); shoe.position.set(s * 0.092, 0.028, 0.058); procGroup.add(shoe);
    const ank = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.058, 0.1, 20), matShoes); ank.position.set(s * 0.092, 0.052, 0); procGroup.add(ank);
  }
  procGroup.add(sideStripeG);

  // Peaked cap
  capG.position.set(0, 1.715, 0.008); capG.rotation.x = -0.09;
  const crownPts = [[0.095, 0], [0.105, 0.032], [0.128, 0.068], [0.14, 0.095], [0.132, 0.112], [0.09, 0.119], [0, 0.121]].map(([x, y]) => new THREE.Vector2(x, y));
  const crownGeo = new THREE.LatheGeometry(crownPts, 40); crownGeo.scale(0.98, 1, 1.08);
  capG.add(new THREE.Mesh(crownGeo, matCapCrown));
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.097, 0.044, 40), matCapBand); band.scale.set(0.98, 1, 1.08); band.position.y = 0.014; capG.add(band);
  const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.142, 0.014, 32, 1, false, -Math.PI * 0.36, Math.PI * 0.72), matLeather);
  visor.position.set(0, -0.004, 0.036); visor.rotation.x = 0.28; capG.add(visor);
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.102, 0.0065, 10, 32, Math.PI), matChinstrap);
  strap.rotation.z = Math.PI; strap.rotation.x = -1.25; strap.position.set(0, 0.002, 0.012); capG.add(strap);
  const emblemFace = new THREE.Mesh(new THREE.CircleGeometry(0.021, 28), matEmblem); emblemFace.rotation.x = -0.18; emblemFace.position.set(0, 0.069, 0.13); capG.add(emblemFace);
  procGroup.add(capG);

  // Royal Guard plumed helmet (หมวกยอด + พู่)
  helmetG.position.set(0, 1.7, 0.004); helmetG.rotation.x = -0.06;
  const hShell = new THREE.Mesh(new THREE.SphereGeometry(0.112, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), matHelmet);
  hShell.scale.set(0.96, 1.18, 1.1); helmetG.add(hShell);
  const hBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.14, 0.012, 40, 1, true), matHelmet);
  hBrim.scale.set(0.98, 1, 1.12); hBrim.position.y = -0.002; helmetG.add(hBrim);
  const hBand = new THREE.Mesh(new THREE.CylinderGeometry(0.109, 0.109, 0.02, 40, 1, true), matHardware);
  hBand.scale.set(0.97, 1, 1.1); hBand.position.y = 0.012; helmetG.add(hBand);
  const hPlate = new THREE.Mesh(new THREE.CircleGeometry(0.03, 28), matEmblem);
  hPlate.position.set(0, 0.06, 0.118); hPlate.rotation.x = -0.35; helmetG.add(hPlate);
  const sBase = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.034, 0.02, 24), matHardware); sBase.position.y = 0.134; helmetG.add(sBase);
  const sCone = new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.05, 20), matHardware); sCone.position.y = 0.168; helmetG.add(sCone);
  const plumeMesh = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.19, 40, 6, true), matPlume); plumeMesh.position.y = 0.115; helmetG.add(plumeMesh);
  procGroup.add(helmetG);

  procGroup.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  rootGroup.add(procGroup);
  scene.add(rootGroup);

  const badgeCache = new Map();
  const texLoader = new THREE.TextureLoader();
  let nameplateTex = null, ribbonTex = null;

  function getGltfLoader() {
    if (!gltfLoader) {
      dracoLoader = new DRACOLoader().setDecoderPath(DRACO_DECODER_PATH);
      ktx2Loader = new KTX2Loader().setTranscoderPath(KTX2_TRANSCODER_PATH).detectSupport(renderer);
      gltfLoader = new GLTFLoader().setDRACOLoader(dracoLoader).setKTX2Loader(ktx2Loader).setMeshoptDecoder(MeshoptDecoder);
    }
    return gltfLoader;
  }

  function fitModel(obj, height = 1.78) {
    const box = new THREE.Box3().setFromObject(obj);
    const sz = box.getSize(new THREE.Vector3());
    const ctr = box.getCenter(new THREE.Vector3());
    const scale = height / Math.max(sz.y, 0.001);
    obj.scale.multiplyScalar(scale);
    obj.position.set(-ctr.x * scale, -box.min.y * scale, -ctr.z * scale);
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    obj.traverse((ch) => {
      if (!ch.isMesh) return;
      ch.castShadow = true;
      ch.receiveShadow = true;
      for (const m of Array.isArray(ch.material) ? ch.material : [ch.material]) {
        if (!m) continue;
        for (const tx of [m.map, m.normalMap, m.roughnessMap]) {
          if (tx) tx.anisotropy = maxAniso;
        }
      }
    });
    const wrap = new THREE.Group();
    wrap.add(obj);
    return wrap;
  }

  function disposeObj(obj) {
    obj.traverse((ch) => {
      if (!ch.isMesh) return;
      ch.geometry?.dispose();
      for (const m of Array.isArray(ch.material) ? ch.material : [ch.material]) {
        if (!m) continue;
        for (const v of Object.values(m)) {
          if (v && v.isTexture) v.dispose();
        }
        m.dispose();
      }
    });
  }

  function findCapNode() {
    return manifestModel?.getObjectByName(manifestEntry?.capNode || "Cap") || null;
  }

  function refreshModelVisibility() {
    if (manifestModel) manifestModel.visible = !customModel;
    procGroup.visible = !customModel && !manifestModel;
  }

  function updateModelStatusUI() {
    const badgeEl = document.getElementById("uniformModelBadge");
    const loaderEl = document.getElementById("uniformModelLoader");
    const loaderTextEl = document.getElementById("uniformModelLoaderText");
    const loaderFillEl = document.getElementById("uniformModelLoaderFill");
    const dragHintEl = document.getElementById("uniformDragHint");
    const creditEl = document.getElementById("uniformModelCredit");
    const resetGlbBtn = document.getElementById("uniformResetGlbBtn");
    const loadGlbBtn = document.getElementById("uniformGlbBtn");
    const hsCardEl = document.getElementById("uniformHotspotCard");

    const manifestReady = !customModel && modelStatus.state === "ready";
    const externalActive = Boolean(customModel) || manifestReady;
    const capDisabled = Boolean(customModel) || (manifestReady && !modelStatus.hasCap);

    if (badgeEl) badgeEl.style.display = manifestReady ? "inline-flex" : "none";
    if (resetGlbBtn) resetGlbBtn.style.display = customModel ? "inline-flex" : "none";
    if (loadGlbBtn) loadGlbBtn.style.display = customModel ? "none" : "inline-flex";

    if (loaderEl) {
      const loading = modelStatus.state === "loading";
      loaderEl.style.display = loading ? "flex" : "none";
      if (dragHintEl) dragHintEl.style.display = loading ? "none" : "block";
      if (loading && loaderTextEl && loaderFillEl) {
        const pct = modelStatus.progress || 0;
        loaderTextEl.textContent = pct > 0 ? _tr("uniform.modelLoading", { pct }) : _tr("uniform.modelLoadingIndet");
        loaderFillEl.classList.toggle("indeterminate", pct === 0);
        loaderFillEl.style.width = pct > 0 ? `${pct}%` : "";
      }
    }

    if (creditEl) {
      const showCredit = manifestReady && Boolean(modelStatus.credit);
      creditEl.style.display = showCredit ? "block" : "none";
      if (showCredit) creditEl.textContent = _tr("uniform.modelCredit", { credit: modelStatus.credit });
    }

    if (externalActive && hsCardEl) {
      state.activeHotspot = null;
      hsCardEl.style.display = "none";
    }

    const capInput = document.getElementById("uniformCapToggle");
    const sashInput = document.getElementById("uniformSashToggle");
    const hsInput = document.getElementById("uniformHotspotsToggle");
    if (capInput) capInput.disabled = capDisabled;
    if (sashInput) sashInput.disabled = externalActive;
    if (hsInput) hsInput.disabled = externalActive;
    document.getElementById("uniformCapToggleLabel")?.classList.toggle("is-disabled", capDisabled);
    document.getElementById("uniformSashToggleLabel")?.classList.toggle("is-disabled", externalActive);
    document.getElementById("uniformHotspotsToggleLabel")?.classList.toggle("is-disabled", externalActive);
    document.querySelectorAll("#uniformFinishSeg [data-ufinish]").forEach((b) => { b.disabled = externalActive; });
  }

  function updateModelOverlay() {
    while (modelOverlay.children.length) {
      const ch = modelOverlay.children[0];
      modelOverlay.remove(ch);
      ch.traverse((o) => o.geometry?.dispose());
    }
    if (!manifestModel) return;
    const cap = findCapNode();
    if (cap) cap.visible = state.showCap;
    const anchors = manifestEntry?.anchors;
    if (!anchors) return;
    const place = (obj, a) => {
      obj.position.set(...a.position);
      if (a.rotation) obj.rotation.set(...a.rotation);
      modelOverlay.add(obj);
    };
    if (anchors.nameplate) {
      place(new THREE.Mesh(new THREE.PlaneGeometry(0.082, 0.022), matNameplate), anchors.nameplate);
    }
    for (const a of [anchors.rankLeft, anchors.rankRight]) {
      if (!a) continue;
      const bars = new THREE.Group();
      for (let i = 0; i < state.year; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.0085, 0.004, 0.044), matHardware);
        bar.position.x = -0.022 + i * 0.0155;
        bars.add(bar);
      }
      place(bars, a);
    }
  }

  function detachManifestModel() {
    if (!manifestModel) return;
    rootGroup.remove(manifestModel);
    manifestModel.remove(modelOverlay);
    manifestModel = null;
    refreshModelVisibility();
  }

  function attachManifestModel(wrap, entry) {
    manifestModel = wrap;
    wrap.add(modelOverlay);
    rootGroup.add(wrap);
    refreshModelVisibility();
    updateModelOverlay();
    modelStatus = { state: "ready", credit: entry.credit || null, hasCap: Boolean(findCapNode()) };
    updateModelStatusUI();
  }

  function syncManifestModel() {
    const keyName = `${state.branch}-${state.style}`;
    if (keyName !== manifestModelKey) {
      const entry = manifest?.[keyName] || null;
      manifestModelKey = keyName;
      manifestEntry = entry;
      detachManifestModel();
      const token = ++modelLoadToken;
      const cached = modelCache.get(keyName);
      if (!entry) {
        modelStatus = { state: "mannequin" };
        updateModelStatusUI();
      } else if (cached) {
        attachManifestModel(cached, entry);
      } else {
        modelStatus = { state: "loading", progress: 0 };
        updateModelStatusUI();
        getGltfLoader().load(
          entry.url,
          (gltf) => {
            const wrap = fitModel(gltf.scene, entry.height ?? 1.78);
            if (!alive) { disposeObj(wrap); return; }
            modelCache.set(keyName, wrap);
            if (token === modelLoadToken) attachManifestModel(wrap, entry);
          },
          (ev) => {
            if (token !== modelLoadToken || !ev.total) return;
            modelStatus = { state: "loading", progress: Math.min(99, Math.round((ev.loaded / ev.total) * 100)) };
            updateModelStatusUI();
          },
          () => {
            if (token !== modelLoadToken) return;
            modelStatus = { state: "error" };
            updateModelStatusUI();
            if (typeof window.showToast === "function") window.showToast({ type: "error", message: _tr("uniform.modelFallbackError") });
          }
        );
      }
    }
    updateModelOverlay();
  }

  async function loadManifest() {
    try {
      const res = await fetch(MANIFEST_URL, { cache: "no-cache" });
      if (!res.ok) return;
      const data = await res.json();
      if (!alive) return;
      manifest = data.models || {};
      manifestModelKey = null;
      syncManifestModel();
    } catch {
      // Keep procedural mannequin
    }
  }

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
    matCuffTrim.metalness = pal.cuffMetal;
    matEpBg.color.set(pal.epauletteBg); matCapCrown.color.set(pal.capCrown); matCapBand.color.set(pal.capBand);
    matChinstrap.color.set(pal.chinstrap);
    const isDarkStrap = matChinstrap.color.getHSL({ h: 0, s: 0, l: 0 }).l < 0.2;
    matChinstrap.metalness = isDarkStrap ? 0.1 : 0.85;
    matChinstrap.roughness = isDarkStrap ? 0.2 : 0.3;
    matHelmet.color.set(pal.helmet); matPlume.color.set(pal.plume); matShoes.color.set(pal.shoes);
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

    lapelG.visible = pal.collar === "lapel";
    stCollarG.visible = pal.collar === "standing";
    shirtCollarG.visible = pal.collar === "shirt";
    hipPocketG.visible = pal.collar !== "shirt";
    ribbonG.visible = pal.showRibbons;
    capG.visible = state.showCap && pal.headgear === "peaked";
    helmetG.visible = state.showCap && pal.headgear === "plumed";
    sashG.visible = state.showSash;
    beltG.visible = state.showSash || pal.showBelt;
    sideStripeG.visible = pal.showSideStripe;
    bullionG.visible = pal.showBullion;
    rebuildYear(state.year);
    syncManifestModel();
    controls.autoRotate = state.autoRotate;
    applyLighting();

    const styleKey = state.style === "white" ? "uniform.styleWhite" : state.style === "ceremonial" ? "uniform.styleCeremonial" : "uniform.styleService";
    const brEl = document.getElementById("uniformStageBranch");
    const stEl = document.getElementById("uniformStageStyle");
    const dotEl = document.getElementById("uniformStageDot");
    const embEl = document.getElementById("uniformStageEmblem");
    if (brEl) brEl.textContent = _tr(bp.labelKey);
    if (stEl) stEl.textContent = _tr(styleKey);
    if (bp.badgeSrc && embEl) {
      embEl.src = bp.badgeSrc;
      embEl.style.display = "block";
      if (dotEl) dotEl.style.display = "none";
    } else {
      if (embEl) embEl.style.display = "none";
      if (dotEl) { dotEl.style.display = "inline-block"; dotEl.style.background = bp.accentColor; }
    }
    document.querySelectorAll("#uniformYearSeg [data-uyear]").forEach((b) => {
      b.textContent = _tr("uniform.yearShort", { n: b.getAttribute("data-uyear") });
    });
    updateModelStatusUI();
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
    const pad = Math.round(out.width * 0.032);
    const fontSize = Math.max(18, Math.round(out.width * 0.022));
    const bp = BRANCHES[state.branch];
    const styleKey = state.style === "white" ? "uniform.styleWhite" : state.style === "ceremonial" ? "uniform.styleCeremonial" : "uniform.styleService";
    ctx.fillStyle = dark ? "rgba(255,255,255,0.88)" : "rgba(31,29,26,0.9)";
    ctx.font = `700 ${fontSize}px Inter, "Noto Sans Thai", system-ui, sans-serif`;
    ctx.fillText(`ASTREBAR · ${_tr(bp.labelKey)}`, pad, out.height - pad - fontSize * 1.1);
    ctx.fillStyle = dark ? "rgba(255,255,255,0.58)" : "rgba(55,53,47,0.65)";
    ctx.font = `500 ${Math.round(fontSize * 0.78)}px Inter, "Noto Sans Thai", system-ui, sans-serif`;
    ctx.fillText(`${_tr(styleKey)}${state.nameplateText ? ` · ${state.nameplateText}` : ""}`, pad, out.height - pad);
    const a = document.createElement("a");
    a.href = out.toDataURL("image/png");
    a.download = `astrebar-uniform-${state.branch}-${state.style}.png`;
    a.click();
    if (typeof window.showToast === "function") window.showToast({ type: "success", message: _tr("uniform.snapshotDone") });
  });

  // Custom .GLB import & reset
  const glbInput = document.getElementById("uniformGlbInput");
  document.getElementById("uniformGlbBtn")?.addEventListener("click", () => glbInput?.click());
  document.getElementById("uniformResetGlbBtn")?.addEventListener("click", () => {
    if (!customModel) return;
    rootGroup.remove(customModel);
    disposeObj(customModel);
    customModel = null;
    refreshModelVisibility();
    updateModelStatusUI();
  });
  glbInput?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      const gltf = await getGltfLoader().loadAsync(url);
      if (customModel) { rootGroup.remove(customModel); disposeObj(customModel); }
      customModel = fitModel(gltf.scene, 1.78);
      rootGroup.add(customModel);
      refreshModelVisibility();
      updateModelStatusUI();
      tweenCamera("full");
      if (typeof window.showToast === "function") window.showToast({ type: "success", message: _tr("uniform.glbLoaded", { name: file.name }) });
    } catch {
      if (typeof window.showToast === "function") window.showToast({ type: "error", message: _tr("uniform.glbError") });
    } finally {
      URL.revokeObjectURL(url);
    }
  });

  const projVec = new THREE.Vector3();
  let raf = 0, alive = true;

  applyTheme();
  syncUIAndScene();
  loadManifest();

  const ro = new ResizeObserver(() => {
    const nw = Math.max(host.clientWidth, 1), nh = Math.max(host.clientHeight, 1);
    camera.aspect = nw / nh; camera.updateProjectionMatrix(); renderer.setSize(nw, nh);
  });
  ro.observe(host);

  const themeObserver = new MutationObserver(applyTheme);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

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
    const externalActive = Boolean(customModel) || Boolean(manifestModel);
    if (hsLayer) hsLayer.style.display = (state.showHotspots && !externalActive) ? "block" : "none";
    if (state.showHotspots && !externalActive) {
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
    if (customModel) { rootGroup.remove(customModel); disposeObj(customModel); customModel = null; }
    detachManifestModel();
    modelCache.forEach((wrap) => disposeObj(wrap));
    modelCache.clear();
    dracoLoader?.dispose();
    ktx2Loader?.dispose();
    nameplateTex?.dispose();
    ribbonTex?.dispose();
    fabric.bumpMap.dispose();
    fabric.roughnessMap.dispose();
    envRT.dispose();
    pmrem.dispose();
    renderer.dispose();
  };
}
