import { WebSocketServer } from "ws";

const port = Number(process.env.PORT || 8080);
const wss = new WebSocketServer({ port });
const rooms = new Map();

function send(socket, data) {
  if (socket.readyState === 1) socket.send(JSON.stringify(data));
}
function broadcast(room, data, except) {
  for (const client of room.clients) if (client !== except) send(client, data);
}
wss.on("connection", socket => {
  socket.roomId = null;
  socket.playerId = Math.random().toString(36).slice(2, 10);
  socket.on("message", raw => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }
    if (msg.type === "join") {
      const roomId = String(msg.room || "cave-1").slice(0, 16);
      let room = rooms.get(roomId);
      if (!room) { room = { clients: new Set() }; rooms.set(roomId, room); }
      if (room.clients.size >= 3) return send(socket, { type: "error", message: "Комната уже заполнена (максимум 3 игрока)." });
      socket.roomId = roomId;
      socket.nickname = String(msg.nickname || "Игрок").slice(0, 18);
      room.clients.add(socket);
      send(socket, { type: "joined", playerId: socket.playerId, players: [...room.clients].filter(c => c !== socket).map(c => ({ id: c.playerId, nickname: c.nickname })) });
      broadcast(room, { type: "player-joined", id: socket.playerId, nickname: socket.nickname }, socket);
      return;
    }
    const room = rooms.get(socket.roomId);
    if (!room) return;
    if (msg.type === "state") {
      const p = msg.position || {};
      broadcast(room, { type: "state", id: socket.playerId, position: { x: Number(p.x) || 0, z: Number(p.z) || 0, rotation: Number(p.rotation) || 0 }, action: String(msg.action || "idle") }, socket);
    }
    if (msg.type === "chat") broadcast(room, { type: "chat", nickname: socket.nickname, text: String(msg.text || "").slice(0, 120) });
  });
  socket.on("close", () => {
    const room = rooms.get(socket.roomId);
    if (!room) return;
    room.clients.delete(socket);
    broadcast(room, { type: "player-left", id: socket.playerId });
    if (!room.clients.size) rooms.delete(socket.roomId);
  });
});
console.log("ABANDONED multiplayer server listening on " + port);