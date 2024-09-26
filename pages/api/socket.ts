import { Server as NetServer } from 'http';
import { NextApiRequest, NextApiResponse } from 'next';
import { Server } from 'socket.io';

import { Room } from '@/models/Room';

let sessions: Room[] = []; // Sessions stockées en mémoire

export default function handler(req: NextApiRequest, res: NextApiResponse) {
	if (!res.socket.server.io) {
		console.log('Starting Socket.IO server...');

		const httpServer = res.socket.server as NetServer;
		const io = new Server(httpServer, {
			path: '/api/socket'
		});

		res.socket.server.io = io;

		io.on('connection', (socket) => {
			console.log('New client connected', socket.id);
			console.log('sessions', sessions);
			socket.emit('roomUpdated', sessions);

			socket.on(
				'createRoom',
				function (data: { roomId: string; roomName: string; username: string }) {
					socket.join(data.roomId);
					sessions.push({
						roomId: data.roomId,
						hostId: socket.id,
						roomName: data.roomName,
						players: [{ id: socket.id, name: data.username }]
					});
					io.emit('roomUpdated', sessions);
				}
			);

			// Rejoindre une session
			socket.on('joinRoom', (roomId: string, playerName: string) => {
				const session = sessions.find((s) => s.roomId === roomId);
				if (session) {
					session.players.push({ id: socket.id, name: playerName });
					console.log(`${playerName} joined session: ${roomId}`);
					io.emit('roomUpdated', sessions);
				}
			});

			socket.on('disconnect', () => {
				console.log('Client disconnected', socket.id);
				// Supprimer la session si l'hôte quitte
				sessions = sessions.filter((s) => s.hostId !== socket.id);
				// Mettre à jour la liste des sessions pour tous les clients
				io.emit('sessionsUpdated', sessions);
				//TODO:
				//mettre a jour les joueurs de la room si un joueur quitte
				// players = players.filter(player => player.id !== socket.id);
				// io.emit("playersUpdated", players);
			});
		});
	}

	res.end();
}
