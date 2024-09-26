export interface Card {
	value: number;
	label: string;
}

export enum CardLabel {
	ESPIONNE = 'Espionne',
	GARDE = 'Garde',
	PRETRE = 'Prêtre',
	BARON = 'Baron',
	SERVANTE = 'Servante',
	PRINCE = 'Prince',
	CHANCELIER = 'Chancelier',
	ROI = 'Roi',
	COMTESSE = 'Comtesse',
	PRINCESSE = 'Princesse'
}

export const guardGuessList: Card[] = [
	{ value: 0, label: 'Espionne' },
	{ value: 2, label: 'Prêtre' },
	{ value: 3, label: 'Baron' },
	{ value: 4, label: 'Servante' },
	{ value: 5, label: 'Prince' },
	{ value: 6, label: 'Chancelier' },
	{ value: 7, label: 'Roi' },
	{ value: 8, label: 'Comtesse' },
	{ value: 9, label: 'Princesse' }
];
