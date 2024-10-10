'use client';

import { CardLabel } from '@/models/Card';
import { Player } from '@/models/Player';
import Badge from './Badge';
import CardComponent from './CardComponent';
import PlayerNameAndPoint from './PlayerNameAndPoint';

interface Props {
	players: Player[];
	currentPlayerId: string | undefined;
}

const Players = ({ players, currentPlayerId }: Props) => {
	return (
		<div className="flex w-full items-center justify-center gap-12">
			{players.map((player) => (
				<div key={player.id} className="flex flex-col flex-wrap items-center gap-1">
					<PlayerNameAndPoint player={player} currentPlayerId={currentPlayerId} />
					{/* carte de dos  */}
					<CardComponent className="flex flex-col items-center justify-center gap-1">
						{player.hasSpy && <Badge type={CardLabel.ESPIONNE} />}
						{player.isProtected && <Badge type={CardLabel.SERVANTE} />}
					</CardComponent>
				</div>
			))}
		</div>
	);
};
export default Players;
