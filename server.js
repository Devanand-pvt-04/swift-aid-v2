const { createServer } = require("http");
const { parse } = require("url");
const next = require("next");
const { Server } = require("socket.io");

const dev = process.env.NODE_NODE !== "production";
const app = next({ dev });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url, true);
    handle(req, res, parsedUrl);
  });

  const io = new Server(httpServer, {
    cors: {
      origin: "*", // Adjust for production
    },
  });

  const socketRoomMap = {};

  io.on("connection", (socket) => {
    console.log("Client connected to integrated server:", socket.id);

    socket.on("join-room", (roomId) => {
      socket.join(roomId);
      socketRoomMap[socket.id] = roomId;
      socket.to(roomId).emit("user-joined", socket.id);
    });

    socket.on("offer", (data) =>
      socket.to(data.roomId).emit("offer", data.offer),
    );
    socket.on("answer", (data) =>
      socket.to(data.roomId).emit("answer", data.answer),
    );
    socket.on("ice-candidate", (data) =>
      socket.to(data.roomId).emit("ice-candidate", data.candidate),
    );
    socket.on("chat-message", (data) =>
      socket.to(data.roomId).emit("chat-message", data),
    );
    socket.on("mute-status", (data) =>
      socket.to(data.roomId).emit("mute-status", data.isMuted),
    );

    socket.on("leave-room", (roomId) => {
      socket.leave(roomId);
      delete socketRoomMap[socket.id];
      socket.to(roomId).emit("user-left", socket.id);
    });

    socket.on("disconnect", () => {
      const roomId = socketRoomMap[socket.id];
      if (roomId) {
        socket.to(roomId).emit("user-left", socket.id);
        delete socketRoomMap[socket.id];
      }
    });
  });

  httpServer.listen(3000, () => {
    console.log("> Ready on http://localhost:3000");
  });
});
