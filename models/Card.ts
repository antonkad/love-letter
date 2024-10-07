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
