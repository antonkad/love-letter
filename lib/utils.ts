import { Card } from '@/models/Card';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

export const deck: Card[] = [
	{ value: 0, label: 'Espionne' },
	{ value: 0, label: 'Espionne' },
	// { value: 1, label: 'Garde' },
	// { value: 1, label: 'Garde' },
	// { value: 1, label: 'Garde' },
	// { value: 1, label: 'Garde' },
	// { value: 1, label: 'Garde' },
	// { value: 1, label: 'Garde' },
	// { value: 2, label: 'Prêtre' },
	// { value: 2, label: 'Prêtre' },
	{ value: 3, label: 'Baron' },
	{ value: 3, label: 'Baron' },
	{ value: 4, label: 'Servante' },
	{ value: 4, label: 'Servante' },
	{ value: 5, label: 'Prince' },
	{ value: 5, label: 'Prince' },
	// { value: 6, label: 'Chancelier' },
	// { value: 6, label: 'Chancelier' },
	{ value: 7, label: 'Roi' },
	{ value: 8, label: 'Comtesse' },
	{ value: 9, label: 'Princesse' }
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
