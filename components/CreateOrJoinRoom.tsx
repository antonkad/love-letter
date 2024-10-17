/* eslint-disable react-hooks/exhaustive-deps */
'use client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { getSocket } from '@/lib/socket';
import { Room } from '@/models/Room';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
const CreateOrJoinRoom = () => {
	const userName = useRef<HTMLInputElement>(null);
	const userNameJoining = useRef<HTMLInputElement>(null);
	const roomName = useRef<HTMLInputElement>(null);

	const [rooms, setRooms] = useState<Room[]>([]);
	const router = useRouter();

	const socket = getSocket();

	useEffect(() => {
		socket.on('roomUpdated', (rooms: Room[]) => {
			setRooms(rooms);
		});
	}, []);

	const createRoom = () => {
		if (!userName?.current?.value || !roomName?.current?.value) return;
		const roomId = Math.random().toString(36).substring(2, 13);
		socket.emit('createRoom', {
			roomId,
			roomName: roomName.current.value,
			username: userName.current.value
		});
		sessionStorage.removeItem('playerId');
		router.push(`/waiting/${roomId}`);
	};

	const joinRoom = (roomId: string) => {
		if (!userNameJoining?.current?.value) return;
		socket.emit('joinRoom', roomId, userNameJoining?.current?.value);
		sessionStorage.removeItem('playerId');
		router.push(`/waiting/${roomId}`);
	};

	const cantJoin = (room: Room) => {
		return room.players.length === 6 || room.gameStarted;
	};

	return (
		<div className="flex h-screen flex-col items-center justify-center gap-6 sm:flex-row">
			<Card className={'h-[250px] w-full max-w-[350px]'}>
				<CardHeader>
					<CardTitle>Nouveau jeu</CardTitle>
				</CardHeader>
				<CardContent className="flex flex-col gap-4">
					<Input ref={userName} placeholder="Nom du joueur" required />
					<Input ref={roomName} placeholder="Nom de la session" required />
				</CardContent>
				<CardFooter>
					<Button type="submit" className="w-full" onClick={() => createRoom()}>
						Créer une partie
					</Button>
				</CardFooter>
			</Card>
			<p>ou</p>
			<Card className={'w-full max-w-[350px]'}>
				<CardHeader>
					<CardTitle>Rejoindre un jeu</CardTitle>
				</CardHeader>
				<CardContent className="h-[180px] overflow-y-auto pb-6">
					{rooms.length === 0 ? (
						<p className="font-light text-slate-500">Aucune salle disponible</p>
					) : (
						<>
							{rooms.map((room) => (
								<div key={room.roomId} className="flex items-center justify-between">
									<div className="flex flex-col">
										<p className="text-bold">{room.roomName}</p>
										<p className="font-light text-slate-500">
											{room.players.length} joueur(s) dans la salle
										</p>
									</div>

									<Dialog>
										<DialogTrigger asChild>
											<Button disabled={cantJoin(room)}>Rejoindre</Button>
										</DialogTrigger>
										<DialogContent className="sm:max-w-[425px]">
											<DialogHeader>
												<DialogTitle>Nom du joueur</DialogTitle>
											</DialogHeader>
											<DialogDescription>
												<Input ref={userNameJoining} required />
											</DialogDescription>
											<DialogFooter>
												<Button type="submit" onClick={() => joinRoom(room.roomId)}>
													Rejoindre
												</Button>
											</DialogFooter>
										</DialogContent>
									</Dialog>
								</div>
							))}
						</>
					)}
				</CardContent>
			</Card>
		</div>
	);
};
export default CreateOrJoinRoom;
