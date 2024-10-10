'use client';

import { CardLabel } from '@/models/Card';
import { Coins, ShieldPlus } from 'lucide-react';
import { Tooltip } from 'react-tooltip';

interface Props {
	type: CardLabel.ESPIONNE | CardLabel.SERVANTE;
}

const Badge = ({ type }: Props) => {
	const getColors = () => {
		return type === CardLabel.SERVANTE
			? 'bg-gradient-to-br from-yellow-300 to-red-400'
			: 'bg-gradient-to-br from-purple-400 to-blue-400';
	};
	return (
		<>
			<div
				data-tooltip-id="title-tooltip"
				data-tooltip-content={type}
				className={`flex h-7 w-7 items-center justify-center rounded-full text-white shadow-lg ${getColors()}`}
			>
				{type === CardLabel.SERVANTE ? <ShieldPlus size={16} /> : <Coins size={16} />}
			</div>
			<Tooltip id="title-tooltip" />
		</>
	);
};
export default Badge;
