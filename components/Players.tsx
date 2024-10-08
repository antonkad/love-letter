'use client';

import { Player } from '@/models/Player';

interface Props {
	players: Player[];
	currentPlayerId: string | undefined;
}

const Players = ({ players, currentPlayerId }: Props) => {
	return (
		<div className="flex w-full items-center justify-center gap-12">
			{players.map((player) => (
				<div key={player.id} className="flex flex-col flex-wrap items-center gap-2">
					<p className={`${currentPlayerId === player.id ? 'font-bold' : ''}`}>{player.name}</p>
					{/* carte de dos  */}
					<div className="h-20 w-12 rounded-md bg-primary shadow-lg"></div>
				</div>
			))}
		</div>
	);
};
export default Players;
