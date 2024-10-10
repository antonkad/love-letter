'use client';

import { Player } from '@/models/Player';

interface Props {
	player: Player | undefined;
	currentPlayerId: string | undefined;
}

const PlayerNameAndPoint = ({ player, currentPlayerId }: Props) => {
	return (
		<p className={`${currentPlayerId === player?.id ? 'font-bold' : ''}`}>
			{player?.name} ({player?.points})
		</p>
	);
};
export default PlayerNameAndPoint;
