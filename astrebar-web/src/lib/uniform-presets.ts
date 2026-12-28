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

export interface StylePalette {
	jacket: string;
	trousers: string;
	shirt: string;
	tie: string;
	collarTrim: string;
	cuffTrim: string;
	epauletteBg: string;
	epauletteTrim: string;
	capCrown: string;
	capBand: string;
	capPiping: string;
	belt: string;
	sash: string;
	sashTrim: string;
	sideStripe: string;
	hardware: string;
	metalness: number;
	nameplateBg: string;
	nameplateBorder: string;
	ribbonColors: string[];
	isOpenLapel: boolean;
	ceremonialSpike?: boolean;
	showSideStripe: boolean;
	showBullion: boolean;
}

export interface BranchPreset {
	id: UniformBranchId;
	labelKey: string;
	badgeSrc: string | null;
	accentColor: string;
	emblemColor: string;
	styles: Record<UniformStyleId, StylePalette>;
}

export const UNIFORM_BRANCHES: Record<UniformBranchId, BranchPreset> = {
	prep: {
		id: 'prep',
		labelKey: 'uniform.branchPrep',
		badgeSrc: null,
		accentColor: '#6B7E3A',
		emblemColor: '#D4AF37',
		styles: {
			service: {
				jacket: '#5D6347',
				trousers: '#565C42',
				shirt: '#D8CEB4',
				tie: '#2D3324',
				collarTrim: '#B48A3E',
				cuffTrim: '#B48A3E',
				epauletteBg: '#4A5D23',
				epauletteTrim: '#D4AF37',
				capCrown: '#5D6347',
				capBand: '#4A5D23',
				capPiping: '#D4AF37',
				belt: '#2A2118',
				sash: '#7F2323',
				sashTrim: '#D4AF37',
				sideStripe: '#D4AF37',
				hardware: '#D4AF37',
				metalness: 0.88,
				nameplateBg: '#1D221A',
				nameplateBorder: '#D4AF37',
				ribbonColors: ['#8E1B24', '#D4AF37', '#2B5B3F', '#204575', '#8E1B24'],
				isOpenLapel: true,
				showSideStripe: false,
				showBullion: false,
			},
			white: {
				jacket: '#F4F5F2',
				trousers: '#F1F2EE',
				shirt: '#FFFFFF',
				tie: '#2D3324',
				collarTrim: '#4A5D23',
				cuffTrim: '#D4AF37',
				epauletteBg: '#4A5D23',
				epauletteTrim: '#D4AF37',
				capCrown: '#F6F7F4',
				capBand: '#4A5D23',
				capPiping: '#D4AF37',
				belt: '#F2F2EE',
				sash: '#7F2323',
				sashTrim: '#D4AF37',
				sideStripe: '#D4AF37',
				hardware: '#D4AF37',
				metalness: 0.9,
				nameplateBg: '#1E211D',
				nameplateBorder: '#D4AF37',
				ribbonColors: ['#8E1B24', '#2B5B3F', '#D4AF37', '#204575', '#6B7E3A'],
				isOpenLapel: false,
				showSideStripe: false,
				showBullion: false,
			},
			ceremonial: {
				jacket: '#F7F8F5',
				trousers: '#17191C',
				shirt: '#FFFFFF',
				tie: '#2D3324',
				collarTrim: '#8E1B24',
				cuffTrim: '#D4AF37',
				epauletteBg: '#4A5D23',
				epauletteTrim: '#E2C058',
				capCrown: '#F8F9F6',
				capBand: '#4A5D23',
				capPiping: '#E2C058',
				belt: '#181A1D',
				sash: '#8E1B24',
				sashTrim: '#E2C058',
				sideStripe: '#D4AF37',
				hardware: '#E2C058',
				metalness: 0.92,
				nameplateBg: '#1B1D1B',
				nameplateBorder: '#E2C058',
				ribbonColors: ['#8E1B24', '#D4AF37', '#2B5B3F', '#1E3F6E', '#D4AF37', '#8E1B24'],
				isOpenLapel: false,
				showSideStripe: true,
				showBullion: true,
			},
		},
	},
	army: {
		id: 'army',
		labelKey: 'uniform.branchArmy',
		badgeSrc: '/badges/army.webp',
		accentColor: '#8E1B24',
		emblemColor: '#D9B347',
		styles: {
			service: {
				jacket: '#5B6144',
				trousers: '#52583D',
				shirt: '#D4CAAE',
				tie: '#2B3021',
				collarTrim: '#8E1B24',
				cuffTrim: '#D9B347',
				epauletteBg: '#8E1B24',
				epauletteTrim: '#D9B347',
				capCrown: '#5B6144',
				capBand: '#8E1B24',
				capPiping: '#D9B347',
				belt: '#35261A',
				sash: '#8E1B24',
				sashTrim: '#D9B347',
				sideStripe: '#9E1F2A',
				hardware: '#D9B347',
				metalness: 0.9,
				nameplateBg: '#1E1D1A',
				nameplateBorder: '#D9B347',
				ribbonColors: ['#8E1B24', '#D9B347', '#2B6644', '#8E1B24', '#D9B347'],
				isOpenLapel: true,
				showSideStripe: false,
				showBullion: false,
			},
			white: {
				jacket: '#F5F6F3',
				trousers: '#F1F2EE',
				shirt: '#FFFFFF',
				tie: '#2B3021',
				collarTrim: '#8E1B24',
				cuffTrim: '#D9B347',
				epauletteBg: '#8E1B24',
				epauletteTrim: '#D9B347',
				capCrown: '#F8F8F6',
				capBand: '#8E1B24',
				capPiping: '#D9B347',
				belt: '#F2F2EE',
				sash: '#8E1B24',
				sashTrim: '#D9B347',
				sideStripe: '#9E1F2A',
				hardware: '#D9B347',
				metalness: 0.9,
				nameplateBg: '#1E1D1A',
				nameplateBorder: '#D9B347',
				ribbonColors: ['#8E1B24', '#2B6644', '#D9B347', '#204B7A', '#8E1B24'],
				isOpenLapel: false,
				showSideStripe: false,
				showBullion: false,
			},
			ceremonial: {
				jacket: '#F8F8F5',
				trousers: '#15171A',
				shirt: '#FFFFFF',
				tie: '#2B3021',
				collarTrim: '#8E1B24',
				cuffTrim: '#8E1B24',
				epauletteBg: '#8E1B24',
				epauletteTrim: '#E5BF52',
				capCrown: '#F9F9F7',
				capBand: '#8E1B24',
				capPiping: '#E5BF52',
				belt: '#18181A',
				sash: '#9E1F2A',
				sashTrim: '#E5BF52',
				sideStripe: '#9E1F2A',
				hardware: '#E5BF52',
				metalness: 0.92,
				nameplateBg: '#1A1A1A',
				nameplateBorder: '#E5BF52',
				ribbonColors: ['#8E1B24', '#E5BF52', '#2B6644', '#8E1B24', '#1F4B7A', '#E5BF52'],
				isOpenLapel: false,
				showSideStripe: true,
				showBullion: true,
			},
		},
	},
	navy: {
		id: 'navy',
		labelKey: 'uniform.branchNavy',
		badgeSrc: '/badges/navy.webp',
		accentColor: '#1E3F6E',
		emblemColor: '#E0BC4B',
		styles: {
			service: {
				jacket: '#192946',
				trousers: '#15233C',
				shirt: '#E8EDF3',
				tie: '#0E182B',
				collarTrim: '#E0BC4B',
				cuffTrim: '#E0BC4B',
				epauletteBg: '#13203A',
				epauletteTrim: '#E0BC4B',
				capCrown: '#F6F7FA',
				capBand: '#162642',
				capPiping: '#E0BC4B',
				belt: '#131820',
				sash: '#1A3461',
				sashTrim: '#E0BC4B',
				sideStripe: '#DFB948',
				hardware: '#E0BC4B',
				metalness: 0.92,
				nameplateBg: '#111A2B',
				nameplateBorder: '#E0BC4B',
				ribbonColors: ['#162642', '#E0BC4B', '#235991', '#8E1B24', '#E0BC4B'],
				isOpenLapel: true,
				showSideStripe: false,
				showBullion: false,
			},
			white: {
				jacket: '#F7F8FA',
				trousers: '#F2F4F7',
				shirt: '#FFFFFF',
				tie: '#13203A',
				collarTrim: '#13203A',
				cuffTrim: '#E0BC4B',
				epauletteBg: '#13203A',
				epauletteTrim: '#E0BC4B',
				capCrown: '#FAFBFD',
				capBand: '#13203A',
				capPiping: '#E0BC4B',
				belt: '#F2F4F7',
				sash: '#1A3461',
				sashTrim: '#E0BC4B',
				sideStripe: '#DFB948',
				hardware: '#E0BC4B',
				metalness: 0.92,
				nameplateBg: '#111A2B',
				nameplateBorder: '#E0BC4B',
				ribbonColors: ['#162642', '#2B72B3', '#E0BC4B', '#8E1B24', '#162642'],
				isOpenLapel: false,
				showSideStripe: false,
				showBullion: false,
			},
			ceremonial: {
				jacket: '#FAFBFC',
				trousers: '#14171D',
				shirt: '#FFFFFF',
				tie: '#13203A',
				collarTrim: '#13203A',
				cuffTrim: '#E0BC4B',
				epauletteBg: '#13203A',
				epauletteTrim: '#E9C85C',
				capCrown: '#FCFDFF',
				capBand: '#13203A',
				capPiping: '#E9C85C',
				belt: '#14171D',
				sash: '#1A3768',
				sashTrim: '#E9C85C',
				sideStripe: '#DFB948',
				hardware: '#E9C85C',
				metalness: 0.94,
				nameplateBg: '#111A2B',
				nameplateBorder: '#E9C85C',
				ribbonColors: ['#162642', '#E9C85C', '#2B72B3', '#E9C85C', '#8E1B24', '#162642'],
				isOpenLapel: false,
				showSideStripe: true,
				showBullion: true,
			},
		},
	},
	airforce: {
		id: 'airforce',
		labelKey: 'uniform.branchAirforce',
		badgeSrc: '/badges/airforce.webp',
		accentColor: '#2C6291',
		emblemColor: '#D8DFE6',
		styles: {
			service: {
				jacket: '#7E8FA3',
				trousers: '#718296',
				shirt: '#D9E4EF',
				tie: '#1E2D45',
				collarTrim: '#2C6291',
				cuffTrim: '#D8DFE6',
				epauletteBg: '#2C6291',
				epauletteTrim: '#D8DFE6',
				capCrown: '#7E8FA3',
				capBand: '#2C6291',
				capPiping: '#D8DFE6',
				belt: '#1C2430',
				sash: '#2C6291',
				sashTrim: '#E0E6ED',
				sideStripe: '#4D8BC2',
				hardware: '#D8DFE6',
				metalness: 0.93,
				nameplateBg: '#1B2838',
				nameplateBorder: '#DCE3EB',
				ribbonColors: ['#2C6291', '#D8DFE6', '#4D8BC2', '#1E2D45', '#D8DFE6'],
				isOpenLapel: true,
				showSideStripe: false,
				showBullion: false,
			},
			white: {
				jacket: '#F6F8FA',
				trousers: '#F1F4F7',
				shirt: '#FFFFFF',
				tie: '#1E2D45',
				collarTrim: '#275B8A',
				cuffTrim: '#D8DFE6',
				epauletteBg: '#275B8A',
				epauletteTrim: '#DCE3EB',
				capCrown: '#F9FBFD',
				capBand: '#275B8A',
				capPiping: '#DCE3EB',
				belt: '#F1F4F7',
				sash: '#275B8A',
				sashTrim: '#E2E8F0',
				sideStripe: '#4D8BC2',
				hardware: '#DCE3EB',
				metalness: 0.93,
				nameplateBg: '#1B2838',
				nameplateBorder: '#DCE3EB',
				ribbonColors: ['#275B8A', '#73B2E6', '#DCE3EB', '#1E2D45', '#275B8A'],
				isOpenLapel: false,
				showSideStripe: false,
				showBullion: false,
			},
			ceremonial: {
				jacket: '#F9FBFD',
				trousers: '#151820',
				shirt: '#FFFFFF',
				tie: '#1E2D45',
				collarTrim: '#275B8A',
				cuffTrim: '#4D8BC2',
				epauletteBg: '#275B8A',
				epauletteTrim: '#E6ECF2',
				capCrown: '#FBFCFE',
				capBand: '#275B8A',
				capPiping: '#E6ECF2',
				belt: '#161A22',
				sash: '#275B8A',
				sashTrim: '#E6ECF2',
				sideStripe: '#4D8BC2',
				hardware: '#E6ECF2',
				metalness: 0.95,
				nameplateBg: '#182433',
				nameplateBorder: '#E6ECF2',
				ribbonColors: ['#275B8A', '#E6ECF2', '#4D8BC2', '#1E2D45', '#E6ECF2', '#275B8A'],
				isOpenLapel: false,
				showSideStripe: true,
				showBullion: true,
			},
		},
	},
	police: {
		id: 'police',
		labelKey: 'uniform.branchPolice',
		badgeSrc: '/badges/police.webp',
		accentColor: '#7D1A2B',
		emblemColor: '#DCE2E8',
		styles: {
			service: {
				jacket: '#625A49',
				trousers: '#585040',
				shirt: '#D1C4A8',
				tie: '#26211B',
				collarTrim: '#7D1A2B',
				cuffTrim: '#DCE2E8',
				epauletteBg: '#7D1A2B',
				epauletteTrim: '#DCE2E8',
				capCrown: '#625A49',
				capBand: '#7D1A2B',
				capPiping: '#DCE2E8',
				belt: '#1D1815',
				sash: '#7D1A2B',
				sashTrim: '#E2E7EC',
				sideStripe: '#8A1E30',
				hardware: '#DCE2E8',
				metalness: 0.94,
				nameplateBg: '#231618',
				nameplateBorder: '#DCE2E8',
				ribbonColors: ['#7D1A2B', '#DCE2E8', '#4A121C', '#7D1A2B', '#B7BFC7'],
				isOpenLapel: true,
				showSideStripe: false,
				showBullion: false,
			},
			white: {
				jacket: '#F5F5F4',
				trousers: '#F0F0EE',
				shirt: '#FFFFFF',
				tie: '#26211B',
				collarTrim: '#7D1A2B',
				cuffTrim: '#DCE2E8',
				epauletteBg: '#7D1A2B',
				epauletteTrim: '#E0E5EB',
				capCrown: '#F8F8F7',
				capBand: '#7D1A2B',
				capPiping: '#E0E5EB',
				belt: '#F0F0EE',
				sash: '#7D1A2B',
				sashTrim: '#E2E7EC',
				sideStripe: '#8A1E30',
				hardware: '#E0E5EB',
				metalness: 0.94,
				nameplateBg: '#231618',
				nameplateBorder: '#E0E5EB',
				ribbonColors: ['#7D1A2B', '#E0E5EB', '#2D2A2E', '#7D1A2B', '#C9CED4'],
				isOpenLapel: false,
				showSideStripe: false,
				showBullion: false,
			},
			ceremonial: {
				jacket: '#F8F8F7',
				trousers: '#161618',
				shirt: '#FFFFFF',
				tie: '#26211B',
				collarTrim: '#7D1A2B',
				cuffTrim: '#8A1E30',
				epauletteBg: '#7D1A2B',
				epauletteTrim: '#E8ECF0',
				capCrown: '#F9F9F8',
				capBand: '#7D1A2B',
				capPiping: '#E8ECF0',
				belt: '#181617',
				sash: '#7D1A2B',
				sashTrim: '#E8ECF0',
				sideStripe: '#8A1E30',
				hardware: '#E8ECF0',
				metalness: 0.96,
				nameplateBg: '#231618',
				nameplateBorder: '#E8ECF0',
				ribbonColors: ['#7D1A2B', '#E8ECF0', '#4A121C', '#E8ECF0', '#7D1A2B', '#202226'],
				isOpenLapel: false,
				ceremonialSpike: true,
				showSideStripe: true,
				showBullion: true,
			},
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
