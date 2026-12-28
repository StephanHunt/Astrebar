export type UniformBranchId = 'prep' | 'army' | 'navy' | 'airforce' | 'police';
export type UniformStyleId = 'service' | 'white' | 'ceremonial';
export type MannequinFinishId = 'obsidian' | 'ivory' | 'chrome';
export type LightingPresetId = 'softbox' | 'runway' | 'golden';
export type CameraPresetId = 'full' | 'torso' | 'cap' | 'profile';

export interface UniformConfig {
	branch: UniformBranchId;
	style: UniformStyleId;
	year: 1 | 2 | 3 | 4;
	showCap: boolean;
	showSash: boolean;
	showHotspots: boolean;
	nameplateText: string;
	mannequinFinish: MannequinFinishId;
	lighting: LightingPresetId;
	cameraPreset: CameraPresetId;
	autoRotate: boolean;
}

/** lapel = open-collar service jacket + shirt & tie, standing = closed-collar tunic, shirt = shirt-only (no jacket). */
export type CollarStyle = 'lapel' | 'standing' | 'shirt';

export interface StylePalette {
	jacket: string;
	trousers: string;
	shirt: string;
	tie: string;
	collar: CollarStyle;
	collarTrim: string;
	cuffTrim: string;
	cuffMetal: number;
	epauletteBg: string;
	capCrown: string;
	capBand: string;
	chinstrap: string;
	headgear: 'peaked' | 'plumed';
	helmet: string;
	plume: string;
	belt: string;
	showBelt: boolean;
	sash: string;
	sashTrim: string;
	sideStripe: string;
	showSideStripe: boolean;
	showBullion: boolean;
	showRibbons: boolean;
	hardware: string;
	metalness: number;
	shoes: string;
	nameplateBg: string;
	nameplateBorder: string;
	ribbonColors: string[];
}

export interface BranchPreset {
	id: UniformBranchId;
	labelKey: string;
	badgeSrc: string | null;
	accentColor: string;
	emblemColor: string;
	styles: Record<UniformStyleId, StylePalette>;
}

/*
 * Colors follow public Thai uniform regulations (see Progress.md → 3D Uniform Atelier):
 * กากีแกมเขียว (army/prep), กากี (navy), เทา (air force), กากีตำรวจ (police), white tunics with metal buttons.
 */
const GOLD = '#D4AF37';
const SILVER = '#D5DAE0';
const WHITE = '#F4F5F2';
const BLACK = '#17181B';
const LEATHER = '#121316';
const KHAKI_GREEN = '#5E5F43';
const NAVY_KHAKI = '#B49A68';
const POLICE_KHAKI = '#7B6A4E';
const AF_GRAY = '#6F7E8E';

const RIBBONS_GOLD = ['#8E1B24', GOLD, '#2B5B3F', '#204575', '#F2F2F2'];
const RIBBONS_SILVER = ['#6E1A26', SILVER, '#3A2A2E', '#204575', '#F2F2F2'];

const BASE: StylePalette = {
	jacket: WHITE,
	trousers: WHITE,
	shirt: '#FFFFFF',
	tie: '#1E1F22',
	collar: 'standing',
	collarTrim: WHITE,
	cuffTrim: WHITE,
	cuffMetal: 0.05,
	epauletteBg: '#1F2328',
	capCrown: '#F7F7F5',
	capBand: '#1A1A1C',
	chinstrap: GOLD,
	headgear: 'peaked',
	helmet: '#F7F7F5',
	plume: '#111111',
	belt: LEATHER,
	showBelt: false,
	sash: '#E9E4D6',
	sashTrim: GOLD,
	sideStripe: GOLD,
	showSideStripe: false,
	showBullion: false,
	showRibbons: true,
	hardware: GOLD,
	metalness: 0.9,
	shoes: LEATHER,
	nameplateBg: '#1C1D1F',
	nameplateBorder: GOLD,
	ribbonColors: RIBBONS_GOLD,
};

const style = (overrides: Partial<StylePalette>): StylePalette => ({ ...BASE, ...overrides });

export const UNIFORM_BRANCHES: Record<UniformBranchId, BranchPreset> = {
	prep: {
		id: 'prep',
		labelKey: 'uniform.branchPrep',
		badgeSrc: null,
		accentColor: '#8A8F96',
		emblemColor: GOLD,
		styles: {
			// เสื้อเชิ้ตขาวคอพับ + กางเกงกากีแกมเขียว + หมวกหม้อตาลสีเทา + เข็มขัดด้ายถัก
			service: style({
				jacket: '#F4F4F1',
				shirt: '#F4F4F1',
				trousers: KHAKI_GREEN,
				collar: 'shirt',
				cuffTrim: '#F4F4F1',
				epauletteBg: '#3B3F2C',
				capCrown: '#8A8F96',
				capBand: '#6F747B',
				chinstrap: LEATHER,
				belt: KHAKI_GREEN,
				showBelt: true,
				showRibbons: false,
			}),
			white: style({}),
			ceremonial: style({ trousers: BLACK }),
		},
	},
	army: {
		id: 'army',
		labelKey: 'uniform.branchArmy',
		badgeSrc: '/badges/army.webp',
		accentColor: '#A3212B',
		emblemColor: GOLD,
		styles: {
			// เสื้อนอกคอแบะกากีแกมเขียว + เชิ้ต + เนกไท + หมวกหม้อตาลกากีแกมเขียว
			service: style({
				jacket: KHAKI_GREEN,
				trousers: KHAKI_GREEN,
				shirt: '#7B7A5C',
				tie: '#1E1F18',
				collar: 'lapel',
				collarTrim: GOLD,
				cuffTrim: KHAKI_GREEN,
				epauletteBg: '#A3212B',
				capCrown: KHAKI_GREEN,
				capBand: '#4C4D36',
				chinstrap: LEATHER,
			}),
			white: style({ epauletteBg: '#A3212B', chinstrap: LEATHER }),
			// เต็มยศรักษาพระองค์: เสื้อสักหลาดแดง คอ/ข้อมือกำมะหยี่ดำ กางเกงดำแถบแดง หมวกยอดขาวพู่ดำ
			ceremonial: style({
				jacket: '#B3202A',
				trousers: BLACK,
				collarTrim: '#141416',
				cuffTrim: '#141416',
				epauletteBg: '#B3202A',
				headgear: 'plumed',
				plume: '#111111',
				belt: '#F2F2EE',
				showBelt: true,
				sash: '#F4F4F0',
				sideStripe: '#C0242E',
				showSideStripe: true,
				showBullion: true,
			}),
		},
	},
	navy: {
		id: 'navy',
		labelKey: 'uniform.branchNavy',
		badgeSrc: '/badges/navy.webp',
		accentColor: '#1B2A44',
		emblemColor: GOLD,
		styles: {
			// เชิ้ตกากีคอพับ + กางเกงกากี + ปลอกหมวกกากี สายรัดคางไหมทอง + เข็มขัดหนังดำ
			service: style({
				jacket: NAVY_KHAKI,
				shirt: NAVY_KHAKI,
				trousers: NAVY_KHAKI,
				collar: 'shirt',
				cuffTrim: NAVY_KHAKI,
				epauletteBg: '#1B2A44',
				capCrown: NAVY_KHAKI,
				belt: LEATHER,
				showBelt: true,
			}),
			// ปกติขาว: รองเท้าหุ้มส้นหนังสีขาว
			white: style({ epauletteBg: '#1B2A44', shoes: '#ECECE8' }),
			// เต็มยศ: เหมือนปกติขาว + กระบี่/สายกระบี่ + รองเท้าหุ้มข้อดำ
			ceremonial: style({ epauletteBg: '#1B2A44', sash: LEATHER, sashTrim: GOLD }),
		},
	},
	airforce: {
		id: 'airforce',
		labelKey: 'uniform.branchAirforce',
		badgeSrc: '/badges/airforce.webp',
		accentColor: '#6E9FCF',
		emblemColor: GOLD,
		styles: {
			// เสื้อนอกคอแบะเทา + เชิ้ตเทาอ่อน + ผ้าผูกคอน้ำเงินดำ + หมวกหม้อตาลเทา
			service: style({
				jacket: AF_GRAY,
				trousers: AF_GRAY,
				shirt: '#C9D3DC',
				tie: '#1A2233',
				collar: 'lapel',
				collarTrim: GOLD,
				cuffTrim: AF_GRAY,
				epauletteBg: '#2B3A4F',
				capCrown: AF_GRAY,
				capBand: '#56636F',
				chinstrap: LEATHER,
			}),
			white: style({ epauletteBg: '#2B3A4F' }),
			// เต็มยศรักษาพระองค์: เสื้อฟ้า คอ/ข้อมือเทาแถบทอง กางเกงเทาแถบ หมวกยอดพู่ฟ้า
			ceremonial: style({
				jacket: '#6E9FCF',
				trousers: '#7E8790',
				collarTrim: '#7E8790',
				cuffTrim: '#7E8790',
				epauletteBg: '#2B3A4F',
				headgear: 'plumed',
				plume: '#8EC1EC',
				belt: '#F2F2EE',
				showBelt: true,
				sash: '#F4F4F0',
				sideStripe: '#E3B53D',
				showSideStripe: true,
				showBullion: true,
			}),
		},
	},
	police: {
		id: 'police',
		labelKey: 'uniform.branchPolice',
		badgeSrc: '/badges/police.webp',
		accentColor: '#6E1A26',
		emblemColor: SILVER,
		styles: {
			// เสื้อนอกคอแบะกากี + อินทรธนูแข็งแดงเลือดหมู สายพาดดิ้นเงิน + อาร์มคอเสื้อสีเงิน
			service: style({
				jacket: POLICE_KHAKI,
				trousers: POLICE_KHAKI,
				shirt: '#A8977A',
				tie: '#2A2219',
				collar: 'lapel',
				collarTrim: SILVER,
				cuffTrim: POLICE_KHAKI,
				epauletteBg: '#6E1A26',
				capCrown: POLICE_KHAKI,
				capBand: '#5E5039',
				chinstrap: LEATHER,
				hardware: SILVER,
				nameplateBorder: SILVER,
				ribbonColors: RIBBONS_SILVER,
			}),
			white: style({
				epauletteBg: '#6E1A26',
				chinstrap: SILVER,
				hardware: SILVER,
				sashTrim: SILVER,
				nameplateBorder: SILVER,
				ribbonColors: RIBBONS_SILVER,
			}),
			ceremonial: style({
				epauletteBg: '#6E1A26',
				chinstrap: SILVER,
				hardware: SILVER,
				sash: '#E9ECEF',
				sashTrim: SILVER,
				nameplateBorder: SILVER,
				ribbonColors: RIBBONS_SILVER,
			}),
		},
	},
};

export const UNIFORM_BRANCH_ORDER: UniformBranchId[] = ['prep', 'army', 'navy', 'airforce', 'police'];

export const CAMERA_PRESETS: Record<CameraPresetId, { position: [number, number, number]; target: [number, number, number] }> = {
	full: { position: [0.65, 1.32, 3.05], target: [0, 0.92, 0] },
	torso: { position: [0.28, 1.36, 1.52], target: [0, 1.24, 0] },
	cap: { position: [0.32, 1.72, 1.18], target: [0, 1.62, 0] },
	profile: { position: [2.65, 1.18, 0.45], target: [0, 0.95, 0] },
};

export interface HotspotDef {
	id: 'cap' | 'epaulette' | 'chest' | 'belt';
	anchor: [number, number, number];
	cameraPreset: CameraPresetId;
	titleKey: string;
	descKey: string;
}

export const UNIFORM_HOTSPOTS: HotspotDef[] = [
	{
		id: 'cap',
		anchor: [0, 1.81, 0.14],
		cameraPreset: 'cap',
		titleKey: 'uniform.hsCapTitle',
		descKey: 'uniform.hsCapDesc',
	},
	{
		id: 'epaulette',
		anchor: [-0.21, 1.46, 0.04],
		cameraPreset: 'torso',
		titleKey: 'uniform.hsEpauletteTitle',
		descKey: 'uniform.hsEpauletteDesc',
	},
	{
		id: 'chest',
		anchor: [0.11, 1.28, 0.145],
		cameraPreset: 'torso',
		titleKey: 'uniform.hsChestTitle',
		descKey: 'uniform.hsChestDesc',
	},
	{
		id: 'belt',
		anchor: [0, 0.96, 0.135],
		cameraPreset: 'full',
		titleKey: 'uniform.hsBeltTitle',
		descKey: 'uniform.hsBeltDesc',
	},
];

export const MANNEQUIN_FINISH_SWATCHES: Record<MannequinFinishId, { color: string; roughness: number; metalness: number; clearcoat: number; swatch: string }> = {
	obsidian: { color: '#26292E', roughness: 0.54, metalness: 0.08, clearcoat: 0.12, swatch: '#26292E' },
	ivory: { color: '#E6E1D6', roughness: 0.44, metalness: 0.04, clearcoat: 0.18, swatch: '#E6E1D6' },
	chrome: { color: '#C7CED6', roughness: 0.18, metalness: 0.92, clearcoat: 0.35, swatch: '#BFC8D1' },
};

/* ── Realistic .glb models (optional, per branch × style) ─────────────────────────── */

export const UNIFORM_MODEL_MANIFEST_URL = '/models/uniforms/manifest.json';

export interface UniformModelAnchor {
	position: [number, number, number];
	rotation?: [number, number, number];
}

export interface UniformModelEntry {
	/** Same-origin path or CORS-enabled URL to a .glb/.gltf file. */
	url: string;
	/** Attribution shown under the stage (required for CC-BY assets). */
	credit?: string;
	/** Target standing height in meters after auto-fit (default 1.78). */
	height?: number;
	/** Name of the node holding the cap/helmet so the cap toggle can hide it. */
	capNode?: string;
	/** Overlay anchors in fitted model space (meters, feet at y=0, facing +Z). */
	anchors?: {
		nameplate?: UniformModelAnchor;
		rankLeft?: UniformModelAnchor;
		rankRight?: UniformModelAnchor;
	};
}

export interface UniformModelManifest {
	models?: Partial<Record<`${UniformBranchId}-${UniformStyleId}`, UniformModelEntry>>;
}

export type UniformModelStatus =
	| { state: 'mannequin' }
	| { state: 'loading'; progress: number }
	| { state: 'ready'; credit: string | null; hasCap: boolean }
	| { state: 'error' };
