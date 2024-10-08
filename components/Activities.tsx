'use client';

import { CardContent, CardHeader, CardTitle, Card as CardUi } from '@/components/ui/card';
import { useEffect, useRef } from 'react';

interface Props {
	activities: string[];
}

const Activities = ({ activities }: Props) => {
	const activitiesContentRef = useRef(null);

	useEffect(() => {
		if (activitiesContentRef.current) {
			const el = activitiesContentRef.current as HTMLDivElement;
			el.scrollTop = el.scrollHeight;
		}
	}, [activities]);

	return (
		<CardUi className={'w-[380px] rounded-sm'}>
			<CardHeader>
				<CardTitle>Activité</CardTitle>
			</CardHeader>
			<CardContent
				ref={activitiesContentRef}
				className="h-[200px] overflow-auto scroll-smooth pb-0"
			>
				<div className="flex flex-col gap-2">
					{activities.map((act) => (
						<p key={act} className="typing-text">
							{act}
						</p>
					))}
				</div>
			</CardContent>
		</CardUi>
	);
};
export default Activities;
