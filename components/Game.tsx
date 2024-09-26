// "use client";
// import { socket } from "@/socket";
// import { useEffect, useState } from "react";

// interface Player {
//   id: string;
//   hand: string[];
//   score: number;
// }

// export default function Game() {
//   const [players, setPlayers] = useState<Player[]>([]);

//   const [cards, setCards] = useState<string[]>([
//     "Garde",
//     "Prêtre",
//     "Baron",
//     "Servante",
//     "Prince",
//     "Roi",
//     "Comtesse",
//     "Princesse",
//   ]);

//   const [isConnected, setIsConnected] = useState(false);

//   useEffect(() => {
//     // socket.on("playersUpdated", (playersList: Player[]) => {
//     //   setPlayers(playersList);
//     // });

//     // socket.on("cardPlayed", (data: { playerId: string; card: string }) => {
//     //   console.log(`${data.playerId} played a card: ${data.card}`);
//     //   // Mettre à jour l'état du jeu ici si nécessaire
//     // });

//     if (socket.connected) {
//            onConnect();
//       }

//       function onConnect() {
//         setIsConnected(true);

//       }

//       function onDisconnect() {
//         setIsConnected(false);
//       }

//       socket.on("connect", onConnect);
//       socket.on("disconnect", onDisconnect);

//           // Mise à jour de la liste des joueurs
//     socket.on("playersUpdated", (players: Player[]) => {
//         console.log('ooooo player', players)
//       setPlayers(players);
//     //   const player = players.find((p) => p.id === socket.id);
//     //   if (player) {
//     //     setHand(player.hand);
//     //   }
//     });

//     // // Réception d'une carte jouée
//     // socket.on("cardPlayed", (data: { card: string; playerId: string }) => {
//     //   console.log(`Player ${data.playerId} played ${data.card}`);
//     // });

//       return () => {
//         socket.off("connect", onConnect);
//         socket.off("disconnect", onDisconnect);
//       };
//   }, []);

//   const handleJoinGame = (name: string) => {
//     socket.emit("joinGame", name);
//   };

// //   // Fonction pour jouer une carte
// //   const playCard = (card: string) => {
// //     socket.emit("playCard", { card, playerId: socket.id });
// //   };

//   const handlePlayCard = (card: string) => {
//     socket.emit("playCard", card);
//     // Retirer la carte jouée de la main du joueur
//     setCards(cards.filter(c => c !== card));
//   };

//   return (
//     <div>
//       <h1>Love Letter Online</h1>
//       <p>Status: { isConnected ? "connected" : "disconnected" }</p>

//       {isConnected ? (
//         <div>
//           <h2>Players</h2>
//           <ul>
//             {players.map(player => (
//               <li key={player.id}>{player.id}</li>
//             ))}
//           </ul>

//           {/* <h3>Your Cards</h3>
//           <ul>
//             {cards.map((card, index) => (
//               <li key={index} onClick={() => handlePlayCard(card)}>
//                 {card}
//               </li>
//             ))}
//           </ul> */}
//         </div>
//       ) : (
//         <p>Connecting to the game...</p>
//       )}
//     </div>
//   );
// }
