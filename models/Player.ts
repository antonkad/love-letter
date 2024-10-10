import { Card } from './Card';

export interface Player {
	id: string;
	name: string;
	cards: Card[];
	isProtected?: boolean;
	hasSpy?: boolean;
	isDead?: boolean;
	points: number;
}
