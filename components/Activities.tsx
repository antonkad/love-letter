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
		<CardUi className={'w-5/6 rounded-xl md:w-2/3 lg:w-2/5'}>
			<CardHeader>
				<CardTitle>Activités</CardTitle>
			</CardHeader>
			<CardContent ref={activitiesContentRef} className="h-[160px] overflow-auto scroll-smooth">
				<div className="flex flex-col gap-2">
					{activities.map((act, i) => (
						<p key={`${act}-${i}`}>{act}</p>
					))}
				</div>
			</CardContent>
		</CardUi>
	);
};
export default Activities;
