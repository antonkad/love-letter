/* eslint-disable react-hooks/exhaustive-deps */
'use client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { getSocket } from '@/lib/socket';
import { Room } from '@/models/Room';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

const WaitingRoom = ({ params }: { params: { roomId: string } }) => {
	const [room, setRoom] = useState<Room>();
	const [roomError, setRoomError] = useState<string | undefined>();

	const socket = getSocket();
	const router = useRouter();

	useEffect(() => {
		// Rejoindre la session
		socket.emit('joinRoom', params.roomId);

		socket.on('roomUpdated', (rooms: Room[]) => {
			console.log('roomUpdated', rooms);
			const session = rooms.find((room) => room.roomId === params.roomId);
			if (!session) {
				setRoomError('Room not found');
			} else {
				setRoom(session);
				if (session.gameStarted) {
					router.push(`/game/${session.roomId}`);
				}
			}
		});
	}, []);

	const startGame = (r: Room) => {
		socket.emit('startGame', r);
		router.push(`/game/${r.roomId}`);
	};

	return (
		<div>
			{roomError && <p> La session n&apos;existe pas </p>}
			{!roomError && room && (
				<div className="flex-center m-auto flex h-screen items-center gap-10">
					<Card className={'w-[380px] text-center'}>
						<CardHeader>
							<CardTitle className="text-2xl">{room.roomName}</CardTitle>
						</CardHeader>
						<CardContent className="flex flex-col gap-4">
							{room?.players.map((player, i) => (
								<div key={player.id} className="flex justify-center gap-2">
									<p className="font-bold">Joueur {i + 1} : </p>
									{player.name}
								</div>
							))}
						</CardContent>
						<CardFooter>
							<Button
								disabled={room.players.length < 2}
								className="mx-auto"
								onClick={() => startGame(room)}
							>
								Commencer la partie
							</Button>
						</CardFooter>
					</Card>
				</div>
			)}
		</div>
	);
};

export default WaitingRoom;
