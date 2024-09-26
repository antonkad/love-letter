import { Player } from './Player';

export interface Room {
	roomId: string;
	roomName: string;
	hostId: string;
	players: Player[];
}
