import { createServer } from "node:http";
import { WebSocketServer } from "ws";

const port = Number(process.env.PORT || 8080);
const rooms = new Map();

const httpServer = createServer((req, res) => {
  if (req.url === "/health" || req.url === "/") {
    res.writeHead(200, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
    res.end(JSON.stringify({ ok: true, service: "ABANDONED multiplayer", rooms: rooms.size }));
    return;
  }
  res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
  res.end("Not found");
});

const wss = new WebSocketServer({ server: httpServer, maxPayload: 16 * 1024 });
function send(socket, data) {
  if (socket.readyState === 1) socket.send(JSON.stringify(data));
}
function broadcast(room, data, except) {
  for (const client of room.clients) if (client !== except) send(client, data);
}
function cleanText(value, max) {
  return String(value ?? "").replace(/[<>]/g, "").trim().slice(0, max);
}

wss.on("connection", socket => {
  socket.roomId = null;
  socket.playerId = Math.random().toString(36).slice(2, 10);

  socket.on("message", raw => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }

    if (msg.type === "join") {
      if (socket.roomId) return;
      const roomId = cleanText(msg.room || "cave-1", 16) || "cave-1";
      const nickname = cleanText(msg.nickname, 20);
      const uid = cleanText(msg.uid, 128);
      if (!/^[A-Za-z0-9_]{3,20}$/.test(nickname) || !uid) {
        return send(socket, { type: "error", message: "Войди через Chatly ID, чтобы использовать свой игровой ник." });
      }
      let room = rooms.get(roomId);
      if (!room) { room = { clients: new Set() }; rooms.set(roomId, room); }
      if (room.clients.size >= 3) {
        if (!room.clients.size) rooms.delete(roomId);
        return send(socket, { type: "error", message: "Комната уже заполнена (максимум 3 игрока)." });
      }
      socket.roomId = roomId;
      socket.nickname = nickname;
      socket.uid = uid;
      room.clients.add(socket);
      send(socket, {
        type: "joined",
        playerId: socket.playerId,
        players: [...room.clients].filter(c => c !== socket).map(c => ({
          id: c.playerId, nickname: c.nickname
        }))
      });
      broadcast(room, { type: "player-joined", id: socket.playerId, nickname }, socket);
      return;
    }

    const room = rooms.get(socket.roomId);
    if (!room) return;
    if (msg.type === "state") {
      const p = msg.position || {};
      broadcast(room, {
        type: "state",
        id: socket.playerId,
        position: {
          x: Math.max(-100, Math.min(100, Number(p.x) || 0)),
          z: Math.max(-100, Math.min(100, Number(p.z) || 0)),
          rotation: Number(p.rotation) || 0
        },
        action: cleanText(msg.action || "idle", 12)
      }, socket);
    }
    if (msg.type === "chat") {
      const text = cleanText(msg.text, 120);
      if (text) broadcast(room, { type: "chat", nickname: socket.nickname, text });
    }
  });

  socket.on("close", () => {
    const room = rooms.get(socket.roomId);
    if (!room) return;
    room.clients.delete(socket);
    broadcast(room, { type: "player-left", id: socket.playerId });
    if (!room.clients.size) rooms.delete(socket.roomId);
  });
});

httpServer.listen(port, "0.0.0.0", () => {
  console.log("ABANDONED multiplayer server listening on " + port);
});
