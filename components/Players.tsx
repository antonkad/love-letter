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
					<div className="flex items-end gap-2">
						<div className="flex flex-col gap-2">
							{player.hasSpy && <Badge type={CardLabel.ESPIONNE} />}
							{player.isProtected && <Badge type={CardLabel.SERVANTE} />}
						</div>
						<div className="flex flex-col gap-1 text-center">
							<PlayerNameAndPoint player={player} currentPlayerId={currentPlayerId} />
							<CardComponent></CardComponent>
						</div>
					</div>
				</div>
			))}
		</div>
	);
};
export default Players;
