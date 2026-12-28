import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {
	CAMERA_PRESETS,
	MANNEQUIN_FINISH_SWATCHES,
	UNIFORM_BRANCHES,
	UNIFORM_HOTSPOTS,
	UNIFORM_MODEL_MANIFEST_URL,
	type CameraPresetId,
	type LightingPresetId,
	type UniformConfig,
	type UniformModelAnchor,
	type UniformModelEntry,
	type UniformModelManifest,
	type UniformModelStatus,
} from './uniform-presets';

export interface UniformEngineCallbacks {
	onHotspotPositions?: (positions: Record<string, { x: number; y: number; visible: boolean }>) => void;
	onUserInteract?: () => void;
	onCustomModelChange?: (active: boolean) => void;
	onModelStatus?: (status: UniformModelStatus) => void;
}

const DRACO_DECODER_PATH = 'https://www.gstatic.com/draco/versioned/decoders/1.5.7/';
const KTX2_TRANSCODER_PATH = `https://cdn.jsdelivr.net/npm/three@0.${THREE.REVISION}.0/examples/jsm/libs/basis/`;

interface FabricTexturePair {
	bumpMap: THREE.CanvasTexture;
	roughnessMap: THREE.CanvasTexture;
}

function createFabricTextures(): FabricTexturePair {
	const size = 256;

	const bumpCanvas = document.createElement('canvas');
	bumpCanvas.width = size;
	bumpCanvas.height = size;
	const bCtx = bumpCanvas.getContext('2d')!;
	bCtx.fillStyle = '#808080';
	bCtx.fillRect(0, 0, size, size);

	const roughCanvas = document.createElement('canvas');
	roughCanvas.width = size;
	roughCanvas.height = size;
	const rCtx = roughCanvas.getContext('2d')!;
	rCtx.fillStyle = '#d4d4d4';
	rCtx.fillRect(0, 0, size, size);

	// Diagonal gabardine/twill uniform cloth weave
	for (let y = 0; y < size; y += 2) {
		for (let x = 0; x < size; x += 2) {
			const diag = (x + y) % 8;
			const cross = (x - y + size) % 8;
			const micro = Math.sin(x * 0.45) * 6 + Math.cos(y * 0.45) * 6;
			const bumpVal = Math.max(90, Math.min(180, Math.round(128 + (diag < 3 ? 22 : -14) + (cross < 2 ? 8 : 0) + micro * 0.4)));
			const roughVal = Math.max(175, Math.min(242, Math.round(212 + (diag < 3 ? -16 : 12))));
			bCtx.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
			bCtx.fillRect(x, y, 2, 2);
			rCtx.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
			rCtx.fillRect(x, y, 2, 2);
		}
	}

	const bumpMap = new THREE.CanvasTexture(bumpCanvas);
	bumpMap.wrapS = THREE.RepeatWrapping;
	bumpMap.wrapT = THREE.RepeatWrapping;
	bumpMap.repeat.set(9, 9);
	bumpMap.anisotropy = 4;

	const roughnessMap = new THREE.CanvasTexture(roughCanvas);
	roughnessMap.wrapS = THREE.RepeatWrapping;
	roughnessMap.wrapT = THREE.RepeatWrapping;
	roughnessMap.repeat.set(9, 9);
	roughnessMap.anisotropy = 4;

	return { bumpMap, roughnessMap };
}

function createPedestalRingTexture(): THREE.CanvasTexture {
	const w = 1024;
	const h = 64;
	const canvas = document.createElement('canvas');
	canvas.width = w;
	canvas.height = h;
	const ctx = canvas.getContext('2d')!;
	ctx.clearRect(0, 0, w, h);

	ctx.strokeStyle = 'rgba(255,255,255,0.22)';
	for (let i = 0; i < 72; i++) {
		const x = (i / 72) * w;
		const major = i % 6 === 0;
		ctx.lineWidth = major ? 2 : 1;
		ctx.beginPath();
		ctx.moveTo(x, major ? 16 : 26);
		ctx.lineTo(x, major ? 48 : 38);
		ctx.stroke();
	}

	const tex = new THREE.CanvasTexture(canvas);
	tex.wrapS = THREE.RepeatWrapping;
	tex.wrapT = THREE.ClampToEdgeWrapping;
	tex.colorSpace = THREE.SRGBColorSpace;
	return tex;
}

function createNameplateTexture(text: string, bgHex: string, borderHex: string): THREE.CanvasTexture {
	const w = 512;
	const h = 144;
	const canvas = document.createElement('canvas');
	canvas.width = w;
	canvas.height = h;
	const ctx = canvas.getContext('2d')!;

	ctx.fillStyle = bgHex;
	ctx.fillRect(0, 0, w, h);

	// Subtle sheen gradient
	const grad = ctx.createLinearGradient(0, 0, w, h);
	grad.addColorStop(0, 'rgba(255,255,255,0.14)');
	grad.addColorStop(0.5, 'rgba(255,255,255,0.0)');
	grad.addColorStop(1, 'rgba(0,0,0,0.22)');
	ctx.fillStyle = grad;
	ctx.fillRect(0, 0, w, h);

	// Engraved metallic border
	ctx.strokeStyle = borderHex;
	ctx.lineWidth = 10;
	ctx.strokeRect(8, 8, w - 16, h - 16);

	const label = (text || 'ASTREBAR').trim().slice(0, 22).toUpperCase();
	let fontSize = 54;
	ctx.font = `700 ${fontSize}px Inter, "Noto Sans Thai", system-ui, sans-serif`;
	while (ctx.measureText(label).width > w - 68 && fontSize > 24) {
		fontSize -= 2;
		ctx.font = `700 ${fontSize}px Inter, "Noto Sans Thai", system-ui, sans-serif`;
	}
	ctx.fillStyle = '#FFFFFF';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.fillText(label, w / 2, h / 2 + 2);

	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 4;
	return tex;
}

function createRibbonRackTexture(colors: string[]): THREE.CanvasTexture {
	const w = 256;
	const h = 96;
	const canvas = document.createElement('canvas');
	canvas.width = w;
	canvas.height = h;
	const ctx = canvas.getContext('2d')!;
	ctx.fillStyle = '#18181b';
	ctx.fillRect(0, 0, w, h);

	const cols = 3;
	const rows = 2;
	const pad = 4;
	const rw = (w - pad * (cols + 1)) / cols;
	const rh = (h - pad * (rows + 1)) / rows;
	let idx = 0;

	for (let r = 0; r < rows; r++) {
		for (let c = 0; c < cols; c++) {
			const x = pad + c * (rw + pad);
			const y = pad + r * (rh + pad);
			const base = colors[idx % colors.length] || '#8E1B24';
			const alt = colors[(idx + 1) % colors.length] || '#D4AF37';
			ctx.fillStyle = base;
			ctx.fillRect(x, y, rw, rh);
			ctx.fillStyle = alt;
			ctx.fillRect(x + rw * 0.22, y, rw * 0.14, rh);
			ctx.fillRect(x + rw * 0.64, y, rw * 0.14, rh);
			ctx.fillStyle = 'rgba(255,255,255,0.65)';
			ctx.fillRect(x + rw * 0.46, y, rw * 0.08, rh);
			// Fine horizontal silk grain
			ctx.fillStyle = 'rgba(0,0,0,0.08)';
			for (let gy = y; gy < y + rh; gy += 3) {
				ctx.fillRect(x, gy, rw, 1);
			}
			idx++;
		}
	}

	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 4;
	return tex;
}

function createUniformTorsoGeometry(): THREE.LatheGeometry {
	// Carefully proportioned tailored jacket silhouette (chest ~ 0.19 radius, waist ~ 0.145, skirt ~ 0.19)
	const pts: THREE.Vector2[] = [
		new THREE.Vector2(0.0, 0.72),
		new THREE.Vector2(0.188, 0.725),
		new THREE.Vector2(0.192, 0.78),
		new THREE.Vector2(0.175, 0.87),
		new THREE.Vector2(0.152, 0.96), // waist taper
		new THREE.Vector2(0.156, 1.04),
		new THREE.Vector2(0.176, 1.15),
		new THREE.Vector2(0.194, 1.27), // chest fullness
		new THREE.Vector2(0.198, 1.36),
		new THREE.Vector2(0.182, 1.43), // shoulder edge
		new THREE.Vector2(0.11, 1.455), // trapezius
		new THREE.Vector2(0.068, 1.472), // neck base
		new THREE.Vector2(0.0, 1.472),
	];
	const geo = new THREE.LatheGeometry(pts, 44);
	// Flatten Z slightly for realistic anatomical front-to-back chest depth
	geo.scale(1.06, 1, 0.72);
	geo.computeVertexNormals();
	return geo;
}

function createMannequinHeadGeometry(): THREE.LatheGeometry {
	// Smooth sculpted couture mannequin head (egg/jaw silhouette)
	const pts: THREE.Vector2[] = [
		new THREE.Vector2(0.0, 1.54),
		new THREE.Vector2(0.056, 1.55), // chin
		new THREE.Vector2(0.076, 1.585), // jaw
		new THREE.Vector2(0.088, 1.635), // cheek
		new THREE.Vector2(0.092, 1.685), // temple
		new THREE.Vector2(0.088, 1.735),
		new THREE.Vector2(0.066, 1.775),
		new THREE.Vector2(0.032, 1.796),
		new THREE.Vector2(0.0, 1.802),
	];
	const geo = new THREE.LatheGeometry(pts, 36);
	geo.scale(0.95, 1, 1.08);
	geo.computeVertexNormals();
	return geo;
}

function createCapCrownGeometry(): THREE.LatheGeometry {
	const pts: THREE.Vector2[] = [
		new THREE.Vector2(0.095, 0.0),
		new THREE.Vector2(0.105, 0.032),
		new THREE.Vector2(0.128, 0.068),
		new THREE.Vector2(0.14, 0.095),
		new THREE.Vector2(0.132, 0.112),
		new THREE.Vector2(0.09, 0.119),
		new THREE.Vector2(0.0, 0.121),
	];
	const geo = new THREE.LatheGeometry(pts, 40);
	geo.scale(0.98, 1, 1.08);
	geo.computeVertexNormals();
	return geo;
}

function createStandingCollarGeo(): THREE.CylinderGeometry {
	const geo = new THREE.CylinderGeometry(0.072, 0.078, 0.064, 32, 1, false);
	geo.scale(1.02, 1, 0.92);
	return geo;
}

export class UniformStudioEngine {
	private container: HTMLElement;
	private callbacks: UniformEngineCallbacks;
	private renderer: THREE.WebGLRenderer;
	private scene: THREE.Scene;
	private camera: THREE.PerspectiveCamera;
	private controls: OrbitControls;
	private pmrem: THREE.PMREMGenerator;
	private envRT: THREE.WebGLRenderTarget;
	private resizeObserver: ResizeObserver;
	private rafId: number | null = null;
	private disposed = false;

	// Lights
	private hemiLight: THREE.HemisphereLight;
	private keyLight: THREE.DirectionalLight;
	private fillLight: THREE.DirectionalLight;
	private rimLight: THREE.DirectionalLight;
	private spotFloorLight: THREE.PointLight;

	// Stage
	private plinthTopMat: THREE.MeshStandardMaterial;
	private plinthSideMat: THREE.MeshStandardMaterial;
	private plinthRingMat: THREE.MeshStandardMaterial;
	private floorRingTex: THREE.CanvasTexture;

	// Shared textures & materials
	private fabricTex: FabricTexturePair;
	private badgeTextures = new Map<string, THREE.Texture>();
	private texLoader = new THREE.TextureLoader();

	private matJacket: THREE.MeshPhysicalMaterial;
	private matTrousers: THREE.MeshPhysicalMaterial;
	private matShirt: THREE.MeshPhysicalMaterial;
	private matTie: THREE.MeshPhysicalMaterial;
	private matCollarTrim: THREE.MeshStandardMaterial;
	private matCuffTrim: THREE.MeshStandardMaterial;
	private matEpauletteBg: THREE.MeshPhysicalMaterial;
	private matHardware: THREE.MeshStandardMaterial;
	private matBelt: THREE.MeshPhysicalMaterial;
	private matSash: THREE.MeshPhysicalMaterial;
	private matSashTrim: THREE.MeshStandardMaterial;
	private matSideStripe: THREE.MeshStandardMaterial;
	private matCapCrown: THREE.MeshPhysicalMaterial;
	private matCapBand: THREE.MeshPhysicalMaterial;
	private matLeatherGloss: THREE.MeshPhysicalMaterial;
	private matShoes: THREE.MeshPhysicalMaterial;
	private matChinstrap: THREE.MeshStandardMaterial;
	private matHelmet: THREE.MeshPhysicalMaterial;
	private matPlume: THREE.MeshPhysicalMaterial;
	private matMannequin: THREE.MeshPhysicalMaterial;
	private matNameplate: THREE.MeshStandardMaterial;
	private matRibbon: THREE.MeshStandardMaterial;
	private matEmblemDisc: THREE.MeshStandardMaterial;

	// Scene Groups
	private rootGroup = new THREE.Group();
	private proceduralGroup = new THREE.Group();
	private customModelGroup: THREE.Group | null = null;
	private standingCollarGroup = new THREE.Group();
	private lapelCollarGroup = new THREE.Group();
	private shirtCollarGroup = new THREE.Group();
	private hipPocketGroup = new THREE.Group();
	private ribbonGroup = new THREE.Group();
	private capGroup = new THREE.Group();
	private helmetGroup = new THREE.Group();
	private sashGroup = new THREE.Group();
	private beltGroup = new THREE.Group();
	private sideStripeGroup = new THREE.Group();
	private bullionGroup = new THREE.Group();
	private yearRankGroup = new THREE.Group();
	private emblemFaceMesh!: THREE.Mesh;

	// State & Camera tweening
	private currentConfig: UniformConfig;
	private isDark = false;
	private camTween: {
		startTime: number;
		duration: number;
		fromPos: THREE.Vector3;
		toPos: THREE.Vector3;
		fromTarget: THREE.Vector3;
		toTarget: THREE.Vector3;
	} | null = null;
	private scratchVec = new THREE.Vector3();
	private nameplateTex: THREE.CanvasTexture | null = null;
	private ribbonTex: THREE.CanvasTexture | null = null;
	private nameplateKey = '';
	private ribbonKey = '';

	// Realistic per-uniform .glb models (from /models/uniforms/manifest.json)
	private gltfLoader: GLTFLoader | null = null;
	private dracoLoader: DRACOLoader | null = null;
	private ktx2Loader: KTX2Loader | null = null;
	private manifest: UniformModelManifest['models'] = {};
	private modelCache = new Map<string, THREE.Group>();
	private manifestModel: THREE.Group | null = null;
	private manifestModelKey: string | null = null;
	private manifestEntry: UniformModelEntry | null = null;
	private modelOverlay = new THREE.Group();
	private modelLoadToken = 0;

	constructor(container: HTMLElement, initialConfig: UniformConfig, isDark: boolean, callbacks: UniformEngineCallbacks = {}) {
		this.container = container;
		this.currentConfig = { ...initialConfig };
		this.isDark = isDark;
		this.callbacks = callbacks;

		const width = Math.max(container.clientWidth, 320);
		const height = Math.max(container.clientHeight, 360);

		this.renderer = new THREE.WebGLRenderer({
			antialias: true,
			alpha: true,
			preserveDrawingBuffer: true,
			powerPreference: 'high-performance',
		});
		this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
		this.renderer.setSize(width, height);
		this.renderer.shadowMap.enabled = true;
		this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
		this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
		this.renderer.toneMappingExposure = 1.06;
		this.renderer.outputColorSpace = THREE.SRGBColorSpace;
		this.renderer.domElement.style.display = 'block';
		this.renderer.domElement.style.width = '100%';
		this.renderer.domElement.style.height = '100%';
		this.container.appendChild(this.renderer.domElement);

		this.scene = new THREE.Scene();

		// Studio IBL environment
		this.pmrem = new THREE.PMREMGenerator(this.renderer);
		const roomEnv = new RoomEnvironment();
		this.envRT = this.pmrem.fromScene(roomEnv, 0.04);
		this.scene.environment = this.envRT.texture;
		this.scene.environmentIntensity = 0.72;
		roomEnv.dispose();

		const initCam = CAMERA_PRESETS[initialConfig.cameraPreset] || CAMERA_PRESETS.full;
		this.camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
		this.camera.position.set(...initCam.position);

		this.controls = new OrbitControls(this.camera, this.renderer.domElement);
		this.controls.target.set(...initCam.target);
		this.controls.enableDamping = true;
		this.controls.dampingFactor = 0.06;
		this.controls.enablePan = false;
		this.controls.minDistance = 1.05;
		this.controls.maxDistance = 4.6;
		this.controls.minPolarAngle = 0.28;
		this.controls.maxPolarAngle = Math.PI / 2 - 0.02;
		this.controls.autoRotate = Boolean(initialConfig.autoRotate);
		this.controls.autoRotateSpeed = 1.15;
		this.controls.addEventListener('start', () => {
			this.camTween = null;
			this.callbacks.onUserInteract?.();
		});
		this.controls.update();

		// Lighting rig
		this.hemiLight = new THREE.HemisphereLight('#F7F9FC', '#2B2D30', 0.65);
		this.scene.add(this.hemiLight);

		this.keyLight = new THREE.DirectionalLight('#FFF7EC', 2.1);
		this.keyLight.position.set(2.4, 3.6, 2.8);
		this.keyLight.castShadow = true;
		this.keyLight.shadow.mapSize.set(2048, 2048);
		this.keyLight.shadow.camera.near = 0.5;
		this.keyLight.shadow.camera.far = 12;
		this.keyLight.shadow.camera.left = -1.6;
		this.keyLight.shadow.camera.right = 1.6;
		this.keyLight.shadow.camera.top = 2.4;
		this.keyLight.shadow.camera.bottom = -0.4;
		this.keyLight.shadow.bias = -0.0004;
		this.keyLight.shadow.normalBias = 0.02;
		this.scene.add(this.keyLight);

		this.fillLight = new THREE.DirectionalLight('#DCE8F8', 0.9);
		this.fillLight.position.set(-2.6, 1.9, 1.6);
		this.scene.add(this.fillLight);

		this.rimLight = new THREE.DirectionalLight('#B8D8A3', 1.35);
		this.rimLight.position.set(-0.6, 2.7, -2.9);
		this.scene.add(this.rimLight);

		this.spotFloorLight = new THREE.PointLight('#FFFFFF', 0.6, 6, 1.8);
		this.spotFloorLight.position.set(0, 0.35, 1.6);
		this.scene.add(this.spotFloorLight);

		// Shared procedural cloth textures
		this.fabricTex = createFabricTextures();
		this.floorRingTex = createPedestalRingTexture();

		// Materials
		const makeCloth = (color: string, sheen = 0.34) =>
			new THREE.MeshPhysicalMaterial({
				color,
				roughness: 0.78,
				metalness: 0.02,
				sheen,
				sheenRoughness: 0.68,
				sheenColor: new THREE.Color('#FFFFFF').multiplyScalar(0.85),
				bumpMap: this.fabricTex.bumpMap,
				bumpScale: 0.0045,
				roughnessMap: this.fabricTex.roughnessMap,
			});

		this.matJacket = makeCloth('#5B6144', 0.36);
		this.matTrousers = makeCloth('#52583D', 0.3);
		this.matShirt = makeCloth('#D4CAAE', 0.22);
		this.matTie = makeCloth('#2B3021', 0.28);
		this.matEpauletteBg = makeCloth('#8E1B24', 0.45);
		this.matCapCrown = makeCloth('#5B6144', 0.34);
		this.matCapBand = makeCloth('#8E1B24', 0.45);
		this.matSash = makeCloth('#8E1B24', 0.55);

		this.matCollarTrim = new THREE.MeshStandardMaterial({ color: '#8E1B24', roughness: 0.55, metalness: 0.12 });
		this.matCuffTrim = new THREE.MeshStandardMaterial({ color: '#D9B347', roughness: 0.34, metalness: 0.78 });
		this.matHardware = new THREE.MeshStandardMaterial({ color: '#D9B347', roughness: 0.22, metalness: 0.92 });
		this.matBelt = new THREE.MeshPhysicalMaterial({ color: '#221C16', roughness: 0.32, metalness: 0.05, clearcoat: 0.35, clearcoatRoughness: 0.3 });
		this.matSashTrim = new THREE.MeshStandardMaterial({ color: '#D9B347', roughness: 0.28, metalness: 0.85 });
		this.matSideStripe = new THREE.MeshStandardMaterial({ color: '#9E1F2A', roughness: 0.42, metalness: 0.28 });
		this.matLeatherGloss = new THREE.MeshPhysicalMaterial({
			color: '#111214',
			roughness: 0.16,
			metalness: 0.08,
			clearcoat: 0.78,
			clearcoatRoughness: 0.14,
		});
		this.matShoes = this.matLeatherGloss.clone();
		this.matChinstrap = new THREE.MeshStandardMaterial({ color: '#D4AF37', roughness: 0.3, metalness: 0.85 });
		this.matHelmet = new THREE.MeshPhysicalMaterial({ color: '#F7F7F5', roughness: 0.38, metalness: 0.02, clearcoat: 0.5, clearcoatRoughness: 0.25 });
		this.matPlume = new THREE.MeshPhysicalMaterial({
			color: '#111111',
			roughness: 0.9,
			sheen: 0.8,
			sheenRoughness: 0.5,
			side: THREE.DoubleSide,
		});
		this.matMannequin = new THREE.MeshPhysicalMaterial({
			color: '#26292E',
			roughness: 0.54,
			metalness: 0.08,
			clearcoat: 0.12,
			clearcoatRoughness: 0.4,
		});
		this.matNameplate = new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.45 });
		this.matRibbon = new THREE.MeshStandardMaterial({ roughness: 0.65, metalness: 0.05 });
		this.matEmblemDisc = new THREE.MeshStandardMaterial({
			color: '#D9B347',
			roughness: 0.28,
			metalness: 0.72,
		});

		this.plinthTopMat = new THREE.MeshStandardMaterial({ color: '#242629', roughness: 0.42, metalness: 0.18 });
		this.plinthSideMat = new THREE.MeshStandardMaterial({
			color: '#1A1C1F',
			roughness: 0.5,
			metalness: 0.3,
			map: this.floorRingTex,
		});
		this.plinthRingMat = new THREE.MeshStandardMaterial({
			color: '#93C572',
			emissive: '#93C572',
			emissiveIntensity: 0.35,
			roughness: 0.35,
			metalness: 0.6,
		});

		this.buildStage();
		this.buildMannequin();
		this.scene.add(this.rootGroup);

		this.applyTheme(isDark);
		this.applyLighting(initialConfig.lighting);
		this.applyConfig(initialConfig, false);

		this.resizeObserver = new ResizeObserver(() => this.handleResize());
		this.resizeObserver.observe(this.container);

		this.startLoop();
		void this.loadManifest();
	}

	private buildStage() {
		// Architectural studio turntable plinth
		const plinth = new THREE.Mesh(
			new THREE.CylinderGeometry(0.62, 0.66, 0.09, 64),
			[this.plinthSideMat, this.plinthTopMat, this.plinthTopMat],
		);
		plinth.position.y = -0.045;
		plinth.receiveShadow = true;
		this.rootGroup.add(plinth);

		// Subtle Pistachio Green accent ring on plinth lip
		const ring = new THREE.Mesh(new THREE.TorusGeometry(0.625, 0.006, 12, 96), this.plinthRingMat);
		ring.rotation.x = Math.PI / 2;
		ring.position.y = -0.002;
		this.rootGroup.add(ring);

		// Outer studio shadow-catcher plane
		const floor = new THREE.Mesh(
			new THREE.CircleGeometry(4.5, 64),
			new THREE.ShadowMaterial({ opacity: 0.24 }),
		);
		floor.rotation.x = -Math.PI / 2;
		floor.position.y = -0.091;
		floor.receiveShadow = true;
		this.rootGroup.add(floor);
	}

	private enableShadow(obj: THREE.Object3D) {
		obj.traverse((child) => {
			if ((child as THREE.Mesh).isMesh) {
				child.castShadow = true;
				child.receiveShadow = true;
			}
		});
	}

	private buildMannequin() {
		const g = this.proceduralGroup;

		// Sculpted atelier head & neck
		const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.066, 0.14, 28), this.matMannequin);
		neck.position.set(0, 1.5, 0);
		g.add(neck);

		const head = new THREE.Mesh(createMannequinHeadGeometry(), this.matMannequin);
		g.add(head);

		// Subtle sculpted ears for silhouette realism
		const earGeo = new THREE.SphereGeometry(0.021, 14, 14);
		earGeo.scale(0.55, 1.2, 0.72);
		for (const side of [-1, 1]) {
			const ear = new THREE.Mesh(earGeo, this.matMannequin);
			ear.position.set(side * 0.089, 1.655, -0.005);
			g.add(ear);
		}

		// Tailored uniform torso tunic
		const torso = new THREE.Mesh(createUniformTorsoGeometry(), this.matJacket);
		g.add(torso);

		// Front placket seam
		const placket = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.72, 0.012), this.matJacket);
		placket.position.set(0, 1.09, 0.141);
		g.add(placket);

		// 5 center front metallic buttons
		const btnGeo = new THREE.SphereGeometry(0.0115, 16, 12);
		btnGeo.scale(1, 1, 0.45);
		for (let i = 0; i < 5; i++) {
			const btn = new THREE.Mesh(btnGeo, this.matHardware);
			const y = 0.99 + i * 0.088;
			const z = i === 0 ? 0.118 : i === 1 ? 0.125 : i === 2 ? 0.136 : i === 3 ? 0.144 : 0.145;
			btn.position.set(0, y, z);
			g.add(btn);
		}

		// 4 tailored patch pockets (2 chest + 2 hip) with pointed flaps & buttons
		const miniBtnGeo = new THREE.SphereGeometry(0.0072, 12, 10);
		miniBtnGeo.scale(1, 1, 0.45);
		for (const side of [-1, 1]) {
			// Chest pocket
			const cPocket = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.085, 0.016), this.matJacket);
			cPocket.position.set(side * 0.095, 1.215, 0.131);
			cPocket.rotation.y = side * -0.22;
			g.add(cPocket);
			const cFlap = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.026, 0.021), this.matJacket);
			cFlap.position.set(side * 0.096, 1.253, 0.134);
			cFlap.rotation.y = side * -0.22;
			g.add(cFlap);
			const cBtn = new THREE.Mesh(miniBtnGeo, this.matHardware);
			cBtn.position.set(side * 0.098, 1.246, 0.145);
			g.add(cBtn);

			// Hip pocket (jackets/tunics only)
			const hPocket = new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.095, 0.018), this.matJacket);
			hPocket.position.set(side * 0.115, 0.855, 0.121);
			hPocket.rotation.y = side * -0.24;
			this.hipPocketGroup.add(hPocket);
			const hFlap = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.028, 0.022), this.matJacket);
			hFlap.position.set(side * 0.116, 0.898, 0.124);
			hFlap.rotation.y = side * -0.24;
			this.hipPocketGroup.add(hFlap);
			const hBtn = new THREE.Mesh(miniBtnGeo, this.matHardware);
			hBtn.position.set(side * 0.118, 0.89, 0.136);
			this.hipPocketGroup.add(hBtn);
		}
		g.add(this.hipPocketGroup);

		// Right chest (viewer's left side x < 0? Anatomical right chest is x < 0 when facing +Z) 3D nameplate
		const plateFrame = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.025, 0.008), this.matHardware);
		plateFrame.position.set(-0.095, 1.292, 0.136);
		plateFrame.rotation.y = 0.22;
		g.add(plateFrame);

		const plateFace = new THREE.Mesh(new THREE.PlaneGeometry(0.082, 0.022), this.matNameplate);
		plateFace.position.set(-0.096, 1.292, 0.141);
		plateFace.rotation.y = 0.22;
		g.add(plateFace);

		// Left chest (anatomical left: +X) ribbon rack
		const ribbonMesh = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.03, 0.008), this.matRibbon);
		ribbonMesh.position.set(0.096, 1.295, 0.136);
		ribbonMesh.rotation.y = -0.22;
		this.ribbonGroup.add(ribbonMesh);

		// Subtle academy badge pin above ribbon rack
		const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.006, 20), this.matEmblemDisc);
		pin.rotation.x = Math.PI / 2;
		pin.rotation.z = 0.18;
		pin.position.set(0.095, 1.335, 0.133);
		this.ribbonGroup.add(pin);
		g.add(this.ribbonGroup);

		// Shirt-only fold collar (e.g. AFAPS white shirt, Navy khaki shirt)
		const shirtBand = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.009, 10, 40), this.matJacket);
		shirtBand.rotation.x = Math.PI / 2;
		shirtBand.scale.set(1.02, 0.92, 1);
		shirtBand.position.set(0, 1.478, 0.002);
		this.shirtCollarGroup.add(shirtBand);
		for (const side of [-1, 1]) {
			const point = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.034, 0.008), this.matJacket);
			point.position.set(side * 0.04, 1.462, 0.074);
			point.rotation.set(-0.35, side * -0.5, side * 0.62);
			this.shirtCollarGroup.add(point);
		}
		g.add(this.shirtCollarGroup);

		// Standing Collar Group (White Dress & Ceremonial)
		const stCollar = new THREE.Mesh(createStandingCollarGeo(), this.matJacket);
		stCollar.position.set(0, 1.482, 0.002);
		this.standingCollarGroup.add(stCollar);
		const stTrim = new THREE.Mesh(new THREE.TorusGeometry(0.073, 0.0045, 10, 40), this.matCollarTrim);
		stTrim.rotation.x = Math.PI / 2;
		stTrim.scale.set(1.02, 0.92, 1);
		stTrim.position.set(0, 1.508, 0.002);
		this.standingCollarGroup.add(stTrim);
		for (const side of [-1, 1]) {
			const tab = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.022, 0.008), this.matCollarTrim);
			tab.position.set(side * 0.042, 1.484, 0.064);
			tab.rotation.y = side * 0.55;
			this.standingCollarGroup.add(tab);
			const tabPip = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 10, 10), this.matHardware);
			tabPip.position.set(side * 0.045, 1.484, 0.069);
			this.standingCollarGroup.add(tabPip);
		}
		g.add(this.standingCollarGroup);

		// Open Lapel Collar Group (Service Dress)
		const shirtPanel = new THREE.Mesh(new THREE.ConeGeometry(0.076, 0.25, 4), this.matShirt);
		shirtPanel.rotation.x = Math.PI;
		shirtPanel.rotation.y = Math.PI / 4;
		shirtPanel.scale.set(1.05, 1, 0.24);
		shirtPanel.position.set(0, 1.355, 0.132);
		this.lapelCollarGroup.add(shirtPanel);

		const tieKnot = new THREE.Mesh(new THREE.OctahedronGeometry(0.017, 1), this.matTie);
		tieKnot.scale.set(1.05, 1.1, 0.65);
		tieKnot.position.set(0, 1.452, 0.125);
		this.lapelCollarGroup.add(tieKnot);

		const tieBlade = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.185, 0.012), this.matTie);
		tieBlade.position.set(0, 1.358, 0.136);
		tieBlade.rotation.x = -0.06;
		this.lapelCollarGroup.add(tieBlade);

		const tieBar = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.006, 0.016), this.matHardware);
		tieBar.position.set(0, 1.34, 0.141);
		this.lapelCollarGroup.add(tieBar);

		for (const side of [-1, 1]) {
			const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.22, 0.018), this.matJacket);
			lapel.position.set(side * 0.058, 1.362, 0.128);
			lapel.rotation.z = side * -0.29;
			lapel.rotation.y = side * -0.22;
			this.lapelCollarGroup.add(lapel);

			const lapelTrim = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.024, 0.008), this.matCollarTrim);
			lapelTrim.position.set(side * 0.068, 1.418, 0.139);
			lapelTrim.rotation.z = side * -0.29;
			lapelTrim.rotation.y = side * -0.22;
			this.lapelCollarGroup.add(lapelTrim);
		}
		g.add(this.lapelCollarGroup);

		// Shoulders, sculpted arms, cuffs, and mannequin wrists
		for (const side of [-1, 1]) {
			const armPivot = new THREE.Group();
			armPivot.position.set(side * 0.228, 1.375, -0.005);
			armPivot.rotation.z = side * 0.115;

			const cap = new THREE.Mesh(new THREE.SphereGeometry(0.072, 20, 16), this.matJacket);
			cap.scale.set(0.95, 0.92, 0.96);
			armPivot.add(cap);

			const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.05, 0.56, 24), this.matJacket);
			sleeve.position.y = -0.28;
			armPivot.add(sleeve);

			const cuffBand = new THREE.Mesh(new THREE.CylinderGeometry(0.0518, 0.0512, 0.018, 24), this.matCuffTrim);
			cuffBand.position.y = -0.525;
			armPivot.add(cuffBand);

			// 2 cuff buttons
			for (let b = 0; b < 2; b++) {
				const cb = new THREE.Mesh(miniBtnGeo, this.matHardware);
				cb.position.set(side * 0.048, -0.51 + b * 0.028, -0.018);
				cb.rotation.z = Math.PI / 2;
				armPivot.add(cb);
			}

			// Sculpted mannequin wrist/hand silhouette
			const hand = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 14), this.matMannequin);
			hand.scale.set(0.75, 1.55, 0.95);
			hand.position.y = -0.605;
			armPivot.add(hand);

			g.add(armPivot);

			// Rigid sculpted epaulette / shoulder board
			const board = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.016, 0.064), this.matEpauletteBg);
			board.position.set(side * 0.175, 1.445, 0.0);
			board.rotation.z = side * -0.17;
			g.add(board);

			const boardPipe = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.006, 0.068), this.matCuffTrim);
			boardPipe.position.set(side * 0.175, 1.439, 0.0);
			boardPipe.rotation.z = side * -0.17;
			g.add(boardPipe);

			const boardBtn = new THREE.Mesh(miniBtnGeo, this.matHardware);
			boardBtn.rotation.x = Math.PI / 2;
			boardBtn.position.set(side * 0.118, 1.466, 0.0);
			g.add(boardBtn);

			// Ceremonial shoulder bullion fringe
			for (let k = -2; k <= 2; k++) {
				const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.004, 0.048, 8), this.matHardware);
				strand.position.set(side * 0.252, 1.408, k * 0.012);
				strand.rotation.z = side * 0.18;
				this.bullionGroup.add(strand);
			}
		}
		g.add(this.bullionGroup);
		g.add(this.yearRankGroup);

		// Waist Belt + Polished Buckle
		const beltBand = new THREE.Mesh(new THREE.CylinderGeometry(0.159, 0.161, 0.046, 40), this.matBelt);
		beltBand.scale.set(1.06, 1, 0.75);
		beltBand.position.set(0, 0.96, 0);
		this.beltGroup.add(beltBand);

		const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.052, 0.014), this.matHardware);
		buckle.position.set(0, 0.96, 0.123);
		this.beltGroup.add(buckle);

		const buckleInner = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.032, 0.018), this.matBelt);
		buckleInner.position.set(0, 0.96, 0.124);
		this.beltGroup.add(buckleInner);
		g.add(this.beltGroup);

		// Ceremonial Diagonal Sash / Sam Browne Strap
		const sashCurve = new THREE.CatmullRomCurve3([
			new THREE.Vector3(-0.14, 1.445, 0.03),
			new THREE.Vector3(-0.07, 1.29, 0.15),
			new THREE.Vector3(0.03, 1.12, 0.145),
			new THREE.Vector3(0.13, 0.96, 0.11),
			new THREE.Vector3(0.16, 0.94, 0.0),
			new THREE.Vector3(0.08, 1.12, -0.13),
			new THREE.Vector3(-0.06, 1.32, -0.13),
			new THREE.Vector3(-0.14, 1.445, 0.03),
		]);
		const sashMesh = new THREE.Mesh(new THREE.TubeGeometry(sashCurve, 64, 0.024, 10, true), this.matSash);
		sashMesh.scale.set(1, 1, 0.98);
		this.sashGroup.add(sashMesh);

		const sashRim = new THREE.Mesh(new THREE.TubeGeometry(sashCurve, 64, 0.027, 8, true), this.matSashTrim);
		sashRim.scale.set(0.99, 1.002, 0.94);
		this.sashGroup.add(sashRim);
		g.add(this.sashGroup);

		// Tailored Trousers (Pelvis + Left/Right creased legs)
		const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.156, 0.162, 0.16, 36), this.matTrousers);
		pelvis.scale.set(1.04, 1, 0.72);
		pelvis.position.set(0, 0.72, 0);
		g.add(pelvis);

		for (const side of [-1, 1]) {
			const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.064, 0.64, 28), this.matTrousers);
			leg.position.set(side * 0.092, 0.39, 0);
			g.add(leg);

			// Formal side-seam stripe (visible in ceremonial dress)
			const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.65, 0.02), this.matSideStripe);
			stripe.position.set(side * 0.168, 0.395, 0);
			stripe.rotation.z = side * 0.031;
			this.sideStripeGroup.add(stripe);

			// Glossy Parade Dress Boots / Shoes
			const shoeAnkle = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.058, 0.1, 20), this.matShoes);
			shoeAnkle.position.set(side * 0.092, 0.052, 0);
			g.add(shoeAnkle);

			const shoeToe = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.056, 0.21), this.matShoes);
			shoeToe.position.set(side * 0.092, 0.028, 0.058);
			g.add(shoeToe);

			const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.046, 18, 12), this.matShoes);
			toeCap.scale.set(1, 0.56, 1.15);
			toeCap.position.set(side * 0.092, 0.026, 0.155);
			g.add(toeCap);
		}
		g.add(this.sideStripeGroup);

		// Peaked Visor Military Cap (positioned snugly over brow)
		this.capGroup.position.set(0, 1.715, 0.008);
		this.capGroup.rotation.x = -0.09;

		const crown = new THREE.Mesh(createCapCrownGeometry(), this.matCapCrown);
		this.capGroup.add(crown);

		const capBand = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.097, 0.044, 40), this.matCapBand);
		capBand.scale.set(0.98, 1, 1.08);
		capBand.position.y = 0.014;
		this.capGroup.add(capBand);

		const capPiping = new THREE.Mesh(new THREE.TorusGeometry(0.136, 0.0038, 10, 48), this.matHardware);
		capPiping.rotation.x = Math.PI / 2;
		capPiping.scale.set(0.99, 1.08, 1);
		capPiping.position.y = 0.097;
		this.capGroup.add(capPiping);

		// Curved Patent Leather Visor Peak
		const visor = new THREE.Mesh(
			new THREE.CylinderGeometry(0.125, 0.142, 0.014, 32, 1, false, -Math.PI * 0.36, Math.PI * 0.72),
			this.matLeatherGloss,
		);
		visor.position.set(0, -0.004, 0.036);
		visor.rotation.x = 0.28;
		this.capGroup.add(visor);

		// Braided Metallic Chinstrap
		const strap = new THREE.Mesh(
			new THREE.TorusGeometry(0.102, 0.0065, 10, 32, Math.PI),
			this.matChinstrap,
		);
		strap.rotation.z = Math.PI;
		strap.rotation.x = -1.25;
		strap.position.set(0, 0.002, 0.012);
		this.capGroup.add(strap);

		// Front Academy Emblem Medallion (shows real /badges/{branch}.webp)
		const emblemRim = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.01, 28), this.matHardware);
		emblemRim.rotation.x = Math.PI / 2 - 0.18;
		emblemRim.position.set(0, 0.068, 0.124);
		this.capGroup.add(emblemRim);

		this.emblemFaceMesh = new THREE.Mesh(new THREE.CircleGeometry(0.021, 28), this.matEmblemDisc);
		this.emblemFaceMesh.rotation.x = -0.18;
		this.emblemFaceMesh.position.set(0, 0.069, 0.13);
		this.capGroup.add(this.emblemFaceMesh);

		g.add(this.capGroup);

		// Full-dress spiked helmet with plume (หมวกยอด + พู่) for Royal Guard ceremonial dress
		this.helmetGroup.position.set(0, 1.7, 0.004);
		this.helmetGroup.rotation.x = -0.06;
		const shell = new THREE.Mesh(new THREE.SphereGeometry(0.112, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), this.matHelmet);
		shell.scale.set(0.96, 1.18, 1.1);
		this.helmetGroup.add(shell);
		const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.14, 0.012, 40, 1, true), this.matHelmet);
		brim.scale.set(0.98, 1, 1.12);
		brim.position.y = -0.002;
		this.helmetGroup.add(brim);
		const helmetBand = new THREE.Mesh(new THREE.CylinderGeometry(0.109, 0.109, 0.02, 40, 1, true), this.matHardware);
		helmetBand.scale.set(0.97, 1, 1.1);
		helmetBand.position.y = 0.012;
		this.helmetGroup.add(helmetBand);
		const helmetPlate = new THREE.Mesh(new THREE.CircleGeometry(0.03, 28), this.matEmblemDisc);
		helmetPlate.position.set(0, 0.06, 0.118);
		helmetPlate.rotation.x = -0.35;
		this.helmetGroup.add(helmetPlate);
		const spikeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.034, 0.02, 24), this.matHardware);
		spikeBase.position.y = 0.134;
		this.helmetGroup.add(spikeBase);
		const spikeCone = new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.05, 20), this.matHardware);
		spikeCone.position.y = 0.168;
		this.helmetGroup.add(spikeCone);
		const plume = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.19, 40, 6, true), this.matPlume);
		plume.position.y = 0.19 - 0.095 + 0.02;
		this.helmetGroup.add(plume);
		g.add(this.helmetGroup);

		this.enableShadow(g);
		this.rootGroup.add(g);
	}

	private rebuildYearRank(year: number) {
		while (this.yearRankGroup.children.length > 0) {
			const child = this.yearRankGroup.children[0] as THREE.Mesh;
			this.yearRankGroup.remove(child);
			if (child.geometry) child.geometry.dispose();
		}

		// Cadet year bars on BOTH shoulder boards + sleeve chevrons
		for (const side of [-1, 1]) {
			for (let i = 0; i < year; i++) {
				const bar = new THREE.Mesh(new THREE.BoxGeometry(0.0085, 0.006, 0.044), this.matHardware);
				const offset = -0.022 + i * 0.0155;
				bar.position.set(side * (0.175 + offset), 1.454 + offset * side * -0.17, 0);
				bar.rotation.z = side * -0.17;
				bar.castShadow = true;
				this.yearRankGroup.add(bar);

				// Matching rank stripe on upper arm sleeve
				const chev = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.009, 0.06), this.matHardware);
				chev.position.set(side * (0.292 + i * 0.003), 1.19 - i * 0.024, 0);
				chev.rotation.z = side * 0.115;
				this.yearRankGroup.add(chev);
			}
		}
	}

	private updateBadgeTexture(badgeSrc: string | null, fallbackColor: string) {
		if (!badgeSrc) {
			this.matEmblemDisc.map = null;
			this.matEmblemDisc.color.set(fallbackColor);
			this.matEmblemDisc.metalness = 0.85;
			this.matEmblemDisc.roughness = 0.24;
			this.matEmblemDisc.needsUpdate = true;
			return;
		}
		const cached = this.badgeTextures.get(badgeSrc);
		if (cached) {
			this.matEmblemDisc.map = cached;
			this.matEmblemDisc.color.set('#FFFFFF');
			this.matEmblemDisc.metalness = 0.15;
			this.matEmblemDisc.roughness = 0.35;
			this.matEmblemDisc.needsUpdate = true;
			return;
		}
		this.texLoader.load(
			badgeSrc,
			(tex) => {
				tex.colorSpace = THREE.SRGBColorSpace;
				tex.anisotropy = 4;
				this.badgeTextures.set(badgeSrc, tex);
				if (UNIFORM_BRANCHES[this.currentConfig.branch]?.badgeSrc === badgeSrc) {
					this.matEmblemDisc.map = tex;
					this.matEmblemDisc.color.set('#FFFFFF');
					this.matEmblemDisc.metalness = 0.15;
					this.matEmblemDisc.roughness = 0.35;
					this.matEmblemDisc.needsUpdate = true;
				}
			},
			undefined,
			() => {
				this.matEmblemDisc.map = null;
				this.matEmblemDisc.color.set(fallbackColor);
				this.matEmblemDisc.needsUpdate = true;
			},
		);
	}

	public applyConfig(cfg: UniformConfig, allowTween = true) {
		const prevCam = this.currentConfig.cameraPreset;
		const prevLight = this.currentConfig.lighting;
		this.currentConfig = { ...cfg };

		const branchPreset = UNIFORM_BRANCHES[cfg.branch] || UNIFORM_BRANCHES.prep;
		const pal = branchPreset.styles[cfg.style] || branchPreset.styles.service;

		this.matJacket.color.set(pal.jacket);
		this.matTrousers.color.set(pal.trousers);
		this.matShirt.color.set(pal.shirt);
		this.matTie.color.set(pal.tie);
		this.matCollarTrim.color.set(pal.collarTrim);
		this.matCuffTrim.color.set(pal.cuffTrim);
		this.matEpauletteBg.color.set(pal.epauletteBg);
		this.matCapCrown.color.set(pal.capCrown);
		this.matCapBand.color.set(pal.capBand);
		this.matChinstrap.color.set(pal.chinstrap);
		const isLeatherStrap = this.matChinstrap.color.getHSL({ h: 0, s: 0, l: 0 }).l < 0.2;
		this.matChinstrap.metalness = isLeatherStrap ? 0.1 : 0.85;
		this.matChinstrap.roughness = isLeatherStrap ? 0.2 : 0.3;
		this.matHelmet.color.set(pal.helmet);
		this.matPlume.color.set(pal.plume);
		this.matShoes.color.set(pal.shoes);
		this.matCuffTrim.metalness = pal.cuffMetal;
		this.matBelt.color.set(pal.belt);
		this.matSash.color.set(pal.sash);
		this.matSashTrim.color.set(pal.sashTrim);
		this.matSideStripe.color.set(pal.sideStripe);
		this.matHardware.color.set(pal.hardware);
		this.matHardware.metalness = pal.metalness;

		// Mannequin finish
		const finish = MANNEQUIN_FINISH_SWATCHES[cfg.mannequinFinish] || MANNEQUIN_FINISH_SWATCHES.obsidian;
		this.matMannequin.color.set(finish.color);
		this.matMannequin.roughness = finish.roughness;
		this.matMannequin.metalness = finish.metalness;
		this.matMannequin.clearcoat = finish.clearcoat;

		// Live 3D nameplate texture
		const nextNameKey = `${cfg.nameplateText}|${pal.nameplateBg}|${pal.nameplateBorder}`;
		if (nextNameKey !== this.nameplateKey) {
			this.nameplateKey = nextNameKey;
			this.nameplateTex?.dispose();
			this.nameplateTex = createNameplateTexture(cfg.nameplateText, pal.nameplateBg, pal.nameplateBorder);
			this.matNameplate.map = this.nameplateTex;
			this.matNameplate.needsUpdate = true;
		}

		// Live ribbon rack texture
		const nextRibbonKey = pal.ribbonColors.join(',');
		if (nextRibbonKey !== this.ribbonKey) {
			this.ribbonKey = nextRibbonKey;
			this.ribbonTex?.dispose();
			this.ribbonTex = createRibbonRackTexture(pal.ribbonColors);
			this.matRibbon.map = this.ribbonTex;
			this.matRibbon.needsUpdate = true;
		}

		this.updateBadgeTexture(branchPreset.badgeSrc, pal.hardware);

		// Visibility toggles
		this.lapelCollarGroup.visible = pal.collar === 'lapel';
		this.standingCollarGroup.visible = pal.collar === 'standing';
		this.shirtCollarGroup.visible = pal.collar === 'shirt';
		this.hipPocketGroup.visible = pal.collar !== 'shirt';
		this.ribbonGroup.visible = pal.showRibbons;
		this.capGroup.visible = cfg.showCap && pal.headgear === 'peaked';
		this.helmetGroup.visible = cfg.showCap && pal.headgear === 'plumed';
		this.sashGroup.visible = cfg.showSash;
		this.beltGroup.visible = cfg.showSash || pal.showBelt;
		this.sideStripeGroup.visible = pal.showSideStripe;
		this.bullionGroup.visible = pal.showBullion;

		this.rebuildYearRank(cfg.year);
		this.syncManifestModel();

		this.controls.autoRotate = Boolean(cfg.autoRotate);

		if (prevLight !== cfg.lighting) {
			this.applyLighting(cfg.lighting);
		}
		if (allowTween && prevCam !== cfg.cameraPreset) {
			this.setCameraPreset(cfg.cameraPreset);
		}
	}

	public applyTheme(isDark: boolean) {
		this.isDark = isDark;
		if (isDark) {
			this.plinthTopMat.color.set('#232528');
			this.plinthSideMat.color.set('#181A1C');
			this.hemiLight.groundColor.set('#181B18');
			this.plinthRingMat.emissiveIntensity = 0.52;
		} else {
			this.plinthTopMat.color.set('#E6E8EC');
			this.plinthSideMat.color.set('#CFD3DA');
			this.hemiLight.groundColor.set('#8E949E');
			this.plinthRingMat.emissiveIntensity = 0.25;
		}
	}

	public applyLighting(preset: LightingPresetId) {
		if (preset === 'runway') {
			this.hemiLight.intensity = 0.35;
			this.keyLight.color.set('#FFFFFF');
			this.keyLight.intensity = 2.75;
			this.keyLight.position.set(1.9, 3.8, 2.2);
			this.fillLight.color.set('#9CC2FF');
			this.fillLight.intensity = 0.72;
			this.rimLight.color.set('#93C572');
			this.rimLight.intensity = 2.35;
			this.spotFloorLight.intensity = 1.1;
			this.renderer.toneMappingExposure = 1.02;
		} else if (preset === 'golden') {
			this.hemiLight.intensity = 0.52;
			this.keyLight.color.set('#FFD8A6');
			this.keyLight.intensity = 2.55;
			this.keyLight.position.set(3.2, 2.5, 2.2);
			this.fillLight.color.set('#B4CCF0');
			this.fillLight.intensity = 0.75;
			this.rimLight.color.set('#FFE3B3');
			this.rimLight.intensity = 1.65;
			this.spotFloorLight.intensity = 0.55;
			this.renderer.toneMappingExposure = 1.08;
		} else {
			// softbox (neutral studio accuracy)
			this.hemiLight.intensity = this.isDark ? 0.62 : 0.78;
			this.keyLight.color.set('#FFF9F0');
			this.keyLight.intensity = 2.05;
			this.keyLight.position.set(2.4, 3.6, 2.8);
			this.fillLight.color.set('#DCE8F8');
			this.fillLight.intensity = 1.05;
			this.rimLight.color.set('#D2E8C4');
			this.rimLight.intensity = 1.3;
			this.spotFloorLight.intensity = 0.5;
			this.renderer.toneMappingExposure = 1.06;
		}
	}

	public setCameraPreset(preset: CameraPresetId) {
		const target = CAMERA_PRESETS[preset] || CAMERA_PRESETS.full;
		this.camTween = {
			startTime: performance.now(),
			duration: 560,
			fromPos: this.camera.position.clone(),
			toPos: new THREE.Vector3(...target.position),
			fromTarget: this.controls.target.clone(),
			toTarget: new THREE.Vector3(...target.target),
		};
	}

	private getGltfLoader(): GLTFLoader {
		if (!this.gltfLoader) {
			this.dracoLoader = new DRACOLoader().setDecoderPath(DRACO_DECODER_PATH);
			this.ktx2Loader = new KTX2Loader().setTranscoderPath(KTX2_TRANSCODER_PATH).detectSupport(this.renderer);
			this.gltfLoader = new GLTFLoader()
				.setDRACOLoader(this.dracoLoader)
				.setKTX2Loader(this.ktx2Loader)
				.setMeshoptDecoder(MeshoptDecoder);
		}
		return this.gltfLoader;
	}

	private async loadManifest() {
		try {
			const res = await fetch(UNIFORM_MODEL_MANIFEST_URL, { cache: 'no-cache' });
			if (!res.ok) return;
			const data = (await res.json()) as UniformModelManifest;
			if (this.disposed) return;
			this.manifest = data.models || {};
			this.manifestModelKey = null;
			this.syncManifestModel();
		} catch {
			// No manifest: keep the procedural mannequin.
		}
	}

	/** Wrap a glTF scene so its feet sit on the plinth, centered, scaled to standing height. */
	private fitModel(scene: THREE.Object3D, height: number): THREE.Group {
		const box = new THREE.Box3().setFromObject(scene);
		const size = box.getSize(new THREE.Vector3());
		const center = box.getCenter(new THREE.Vector3());
		const scale = height / Math.max(size.y, 0.001);
		scene.scale.multiplyScalar(scale);
		scene.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
		const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
		scene.traverse((child) => {
			const mesh = child as THREE.Mesh;
			if (!mesh.isMesh) return;
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
				const std = mat as THREE.MeshStandardMaterial;
				for (const tex of [std.map, std.normalMap, std.roughnessMap]) {
					if (tex) tex.anisotropy = maxAniso;
				}
			}
		});
		const wrapper = new THREE.Group();
		wrapper.add(scene);
		return wrapper;
	}

	private disposeObject(obj: THREE.Object3D) {
		obj.traverse((child) => {
			const mesh = child as THREE.Mesh;
			if (!mesh.isMesh) return;
			mesh.geometry?.dispose();
			for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
				if (!mat) continue;
				for (const value of Object.values(mat)) {
					if (value instanceof THREE.Texture) value.dispose();
				}
				mat.dispose();
			}
		});
	}

	private setModelStatus(status: UniformModelStatus) {
		this.callbacks.onModelStatus?.(status);
	}

	/** Swap in the realistic .glb for the current branch × style if the manifest lists one. */
	private syncManifestModel() {
		const key = `${this.currentConfig.branch}-${this.currentConfig.style}` as const;
		if (key !== this.manifestModelKey) {
			const entry = this.manifest?.[key] || null;
			this.manifestModelKey = key;
			this.manifestEntry = entry;
			this.detachManifestModel();
			const token = ++this.modelLoadToken;
			const cached = this.modelCache.get(key);
			if (!entry) this.setModelStatus({ state: 'mannequin' });
			else if (cached) this.attachManifestModel(cached, entry);
			else this.fetchManifestModel(key, entry, token);
		}
		this.updateModelOverlay();
	}

	private fetchManifestModel(key: string, entry: UniformModelEntry, token: number) {
		this.setModelStatus({ state: 'loading', progress: 0 });
		this.getGltfLoader().load(
			entry.url,
			(gltf) => {
				const wrapper = this.fitModel(gltf.scene, entry.height ?? 1.78);
				if (this.disposed) {
					this.disposeObject(wrapper);
					return;
				}
				this.modelCache.set(key, wrapper);
				if (token === this.modelLoadToken) this.attachManifestModel(wrapper, entry);
			},
			(e) => {
				if (token !== this.modelLoadToken || !e.total) return;
				this.setModelStatus({ state: 'loading', progress: Math.min(99, Math.round((e.loaded / e.total) * 100)) });
			},
			() => {
				if (token === this.modelLoadToken) this.setModelStatus({ state: 'error' });
			},
		);
	}

	private attachManifestModel(wrapper: THREE.Group, entry: UniformModelEntry) {
		this.manifestModel = wrapper;
		wrapper.add(this.modelOverlay);
		this.rootGroup.add(wrapper);
		this.refreshModelVisibility();
		this.updateModelOverlay();
		this.setModelStatus({ state: 'ready', credit: entry.credit || null, hasCap: Boolean(this.findCapNode()) });
	}

	private detachManifestModel() {
		if (!this.manifestModel) return;
		this.rootGroup.remove(this.manifestModel);
		this.manifestModel.remove(this.modelOverlay);
		this.manifestModel = null;
		this.refreshModelVisibility();
	}

	private refreshModelVisibility() {
		if (this.manifestModel) this.manifestModel.visible = !this.customModelGroup;
		this.proceduralGroup.visible = !this.customModelGroup && !this.manifestModel;
	}

	private findCapNode(): THREE.Object3D | null {
		return this.manifestModel?.getObjectByName(this.manifestEntry?.capNode || 'Cap') || null;
	}

	/** Cap toggle + nameplate / year-rank overlays placed at the manifest anchors. */
	private updateModelOverlay() {
		const overlay = this.modelOverlay;
		for (const child of [...overlay.children]) {
			overlay.remove(child);
			child.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
		}
		if (!this.manifestModel) return;
		const cap = this.findCapNode();
		if (cap) cap.visible = this.currentConfig.showCap;
		const anchors = this.manifestEntry?.anchors;
		if (!anchors) return;

		const place = (obj: THREE.Object3D, a: UniformModelAnchor) => {
			obj.position.set(...a.position);
			if (a.rotation) obj.rotation.set(...a.rotation);
			overlay.add(obj);
		};
		if (anchors.nameplate) {
			place(new THREE.Mesh(new THREE.PlaneGeometry(0.082, 0.022), this.matNameplate), anchors.nameplate);
		}
		for (const a of [anchors.rankLeft, anchors.rankRight]) {
			if (!a) continue;
			const bars = new THREE.Group();
			for (let i = 0; i < this.currentConfig.year; i++) {
				const bar = new THREE.Mesh(new THREE.BoxGeometry(0.0085, 0.004, 0.044), this.matHardware);
				bar.position.x = -0.022 + i * 0.0155;
				bars.add(bar);
			}
			place(bars, a);
		}
	}

	public async loadCustomGlb(url: string): Promise<void> {
		const gltf = await this.getGltfLoader().loadAsync(url);
		this.clearCustomGlb();
		const wrapper = this.fitModel(gltf.scene, 1.78);
		this.customModelGroup = wrapper;
		this.rootGroup.add(wrapper);
		this.refreshModelVisibility();
		this.callbacks.onCustomModelChange?.(true);
		this.setCameraPreset('full');
	}

	public clearCustomGlb() {
		if (!this.customModelGroup) return;
		this.rootGroup.remove(this.customModelGroup);
		this.disposeObject(this.customModelGroup);
		this.customModelGroup = null;
		this.refreshModelVisibility();
		this.callbacks.onCustomModelChange?.(false);
	}

	public captureSnapshot(branchLabel: string, styleLabel: string, nameplate: string): string {
		this.renderer.render(this.scene, this.camera);
		const src = this.renderer.domElement;
		const out = document.createElement('canvas');
		out.width = src.width;
		out.height = src.height;
		const ctx = out.getContext('2d')!;

		// Studio gradient backdrop matching current theme
		const bg = ctx.createRadialGradient(out.width * 0.5, out.height * 0.42, out.width * 0.06, out.width * 0.5, out.height * 0.5, out.width * 0.72);
		if (this.isDark) {
			bg.addColorStop(0, '#2B2F2A');
			bg.addColorStop(1, '#141516');
		} else {
			bg.addColorStop(0, '#FFFFFF');
			bg.addColorStop(1, '#E6EAE4');
		}
		ctx.fillStyle = bg;
		ctx.fillRect(0, 0, out.width, out.height);
		ctx.drawImage(src, 0, 0);

		// Minimal branded corner watermark
		const pad = Math.round(out.width * 0.032);
		const fontSize = Math.max(18, Math.round(out.width * 0.022));
		ctx.fillStyle = this.isDark ? 'rgba(255,255,255,0.88)' : 'rgba(31,29,26,0.9)';
		ctx.font = `700 ${fontSize}px Inter, "Noto Sans Thai", system-ui, sans-serif`;
		ctx.fillText(`ASTREBAR · ${branchLabel}`, pad, out.height - pad - fontSize * 1.1);
		ctx.fillStyle = this.isDark ? 'rgba(255,255,255,0.58)' : 'rgba(55,53,47,0.65)';
		ctx.font = `500 ${Math.round(fontSize * 0.78)}px Inter, "Noto Sans Thai", system-ui, sans-serif`;
		ctx.fillText(`${styleLabel}${nameplate ? ` · ${nameplate}` : ''}`, pad, out.height - pad);

		return out.toDataURL('image/png');
	}

	private handleResize() {
		if (this.disposed) return;
		const w = Math.max(this.container.clientWidth, 1);
		const h = Math.max(this.container.clientHeight, 1);
		this.camera.aspect = w / h;
		this.camera.updateProjectionMatrix();
		this.renderer.setSize(w, h);
	}

	private projectHotspots() {
		if (!this.callbacks.onHotspotPositions) return;
		const w = this.container.clientWidth;
		const h = this.container.clientHeight;
		const out: Record<string, { x: number; y: number; visible: boolean }> = {};
		for (const hs of UNIFORM_HOTSPOTS) {
			this.scratchVec.set(...hs.anchor);
			this.scratchVec.project(this.camera);
			const visible =
				this.scratchVec.z > -1 &&
				this.scratchVec.z < 1 &&
				!this.customModelGroup &&
				!this.manifestModel &&
				(hs.id !== 'cap' || this.currentConfig.showCap);
			out[hs.id] = {
				x: (this.scratchVec.x * 0.5 + 0.5) * w,
				y: (-this.scratchVec.y * 0.5 + 0.5) * h,
				visible,
			};
		}
		this.callbacks.onHotspotPositions(out);
	}

	private startLoop() {
		const tick = (now: number) => {
			if (this.disposed) return;
			this.rafId = requestAnimationFrame(tick);

			if (this.camTween) {
				const t = Math.min(1, (now - this.camTween.startTime) / this.camTween.duration);
				const ease = 1 - Math.pow(1 - t, 3);
				this.camera.position.lerpVectors(this.camTween.fromPos, this.camTween.toPos, ease);
				this.controls.target.lerpVectors(this.camTween.fromTarget, this.camTween.toTarget, ease);
				if (t >= 1) this.camTween = null;
			}

			this.controls.update();
			this.renderer.render(this.scene, this.camera);
			if (this.currentConfig.showHotspots) {
				this.projectHotspots();
			}
		};
		this.rafId = requestAnimationFrame(tick);
	}

	public dispose() {
		this.disposed = true;
		if (this.rafId !== null) cancelAnimationFrame(this.rafId);
		this.resizeObserver.disconnect();
		this.controls.dispose();
		this.clearCustomGlb();
		this.detachManifestModel();
		this.modelCache.forEach((wrapper) => this.disposeObject(wrapper));
		this.modelCache.clear();
		this.dracoLoader?.dispose();
		this.ktx2Loader?.dispose();

		this.scene.traverse((obj) => {
			const m = obj as THREE.Mesh;
			if (m.isMesh) {
				m.geometry?.dispose();
			}
		});
		this.fabricTex.bumpMap.dispose();
		this.fabricTex.roughnessMap.dispose();
		this.floorRingTex.dispose();
		this.nameplateTex?.dispose();
		this.ribbonTex?.dispose();
		this.badgeTextures.forEach((t) => t.dispose());
		this.envRT.dispose();
		this.pmrem.dispose();
		this.renderer.dispose();
		if (this.renderer.domElement.parentElement === this.container) {
			this.container.removeChild(this.renderer.domElement);
		}
	}
}
