// import { Server as IOServer, Socket } from "socket.io";
// import type { Server as HTTPServer } from "http"
// import type { Socket as NetSocket } from "net"
// import type { NextApiRequest, NextApiResponse } from "next"
// interface Player {
//   id: string;
//   name: string;
// }

// let players: Player[] = [];



// interface SocketServer extends HTTPServer {
//     io?: IOServer | undefined
//   }
  
//   interface SocketWithIO extends NetSocket {
//     server: SocketServer
//   }
  
//   interface NextApiResponseWithSocket extends NextApiResponse {
//     socket: SocketWithIO
//   }

// export default function handler(req: NextApiRequest, res: NextApiResponseWithSocket) {
//   if (res.socket.server.io) {
//     res.end();
//     return;
//   }

//   const io = new IOServer(res.socket.server);

//   res.socket.server.io = io;

//   io.on("connection", (socket: Socket) => {
//     console.log("New client connected", socket.id);

//     // Ajout d'un joueur
//     socket.on("joinGame", (playerName: string) => {
//       players.push({ id: socket.id, name: playerName });
//       io.emit("playersUpdated", players);
//     });

//     // Lorsqu'une carte est jouée
//     socket.on("playCard", (card: string) => {
//       console.log(`${socket.id} played card: ${card}`);
//       io.emit("cardPlayed", { playerId: socket.id, card });
//     });

//     // Déconnexion d'un joueur
//     socket.on("disconnect", () => {
//       console.log("Client disconnected", socket.id);
//       players = players.filter(player => player.id !== socket.id);
//       io.emit("playersUpdated", players);
//     });
//   });

//   res.end();
// }