'use client';
import { Room } from '@/models/Room';
import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';

let socket: Socket;

const WaitingRoom = ({ params }: { params: { roomId: string } }) => {
	const [room, setRoom] = useState<Room | undefined>();

	const [roomError, setRoomError] = useState<string | undefined>();

	useEffect(() => {
		// Initialisation de Socket.IO côté client
		socket = io({
			path: '/api/socket'
		});
		socket.on('roomUpdated', (rooms: Room[]) => {
			console.log('room updated', rooms);
			const room = rooms.find((room) => room.roomId === params.roomId);
			if (!room) {
				setRoomError('Room not found');
			} else {
				setRoom(room);
			}
		});
	}, []);

	return (
		<div>
			{roomError && <p> La session n&apos;existe pas </p>}
			{!roomError && room && (
				<>
					<p className="text-bold text-lg">{room.roomName}</p>

					{room?.players.map((player) => <div key={player.id}> {player.name}</div>)}
				</>
			)}
		</div>
	);
};

export default WaitingRoom;
