import { Card } from '@/models/Card';
import { Room } from '@/models/Room';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

export const reorder = (list: Card[], startIndex: number, endIndex: number) => {
	const result = Array.from(list);
	const [removed] = result.splice(startIndex, 1);
	result.splice(endIndex, 0, removed);

	return result;
};

export const getPlayer = (session: Room, playerId: string) => {
	return session.players.find((p) => p.id === playerId);
};
