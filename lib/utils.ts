import { Card, CardLabel } from '@/models/Card';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

export const deck: Card[] = [
	...Array(2).fill({ value: 0, label: CardLabel.ESPIONNE }),
	...Array(6).fill({ value: 1, label: CardLabel.GARDE }),
	...Array(20).fill({ value: 2, label: CardLabel.PRETRE }),
	...Array(2).fill({ value: 3, label: CardLabel.BARON }),
	...Array(2).fill({ value: 4, label: CardLabel.SERVANTE }),
	...Array(2).fill({ value: 5, label: CardLabel.PRINCE }),
	...Array(2).fill({ value: 6, label: CardLabel.CHANCELIER }),
	{ value: 7, label: CardLabel.ROI },
	{ value: 8, label: CardLabel.COMTESSE },
	{ value: 9, label: CardLabel.PRINCESSE }
];

export const guardGuessList: Card[] = [
	{ value: 0, label: CardLabel.ESPIONNE },
	{ value: 2, label: CardLabel.PRETRE },
	{ value: 3, label: CardLabel.BARON },
	{ value: 4, label: CardLabel.SERVANTE },
	{ value: 5, label: CardLabel.PRINCE },
	{ value: 6, label: CardLabel.CHANCELIER },
	{ value: 7, label: CardLabel.ROI },
	{ value: 8, label: CardLabel.COMTESSE },
	{ value: 9, label: CardLabel.PRINCESSE }
];

export function shuffleDeck(array: Card[]): Card[] {
	let currentIndex = array.length,
		randomIndex;

	// Tant qu'il reste des éléments à mélanger
	while (currentIndex !== 0) {
		// Choisir un élément restant au hasard
		randomIndex = Math.floor(Math.random() * currentIndex);
		currentIndex--;

		// Et échanger cet élément avec l'élément actuel
		[array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
	}

	return array;
}

export const reorder = (list: Card[], startIndex: number, endIndex: number) => {
	const result = Array.from(list);
	const [removed] = result.splice(startIndex, 1);
	result.splice(endIndex, 0, removed);

	return result;
};
