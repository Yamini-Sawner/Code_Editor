require("dotenv").config();
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const mongoose = require("mongoose");
const { v4: uuidv4 } = require("uuid");
const Room = require("./models/Room");

const app = express();
const server = http.createServer(app);

process.env.MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/collaborative-editor";
process.env.CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000,http://localhost:3001,http://127.0.0.1:3000,http://127.0.0.1:3001";
process.env.PORT = process.env.PORT || "5000";

const allowedOrigins = process.env.CLIENT_URL.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

let useMemoryStore = false;
const memoryRooms = new Map();

const getRoomRecord = async (roomId) => {
  if (useMemoryStore) {
    return memoryRooms.get(roomId) || null;
  }

  return Room.findOne({ roomId });
};

const createRoomRecord = async (roomId) => {
  if (useMemoryStore) {
    const room = {
      roomId,
      code: "// Start coding here...\n",
      language: "javascript",
    };
    memoryRooms.set(roomId, room);
    return room;
  }

  const room = new Room({ roomId });
  await room.save();
  return room;
};

const updateRoomRecord = async (roomId, updates) => {
  if (useMemoryStore) {
    const existing = memoryRooms.get(roomId);
    if (!existing) return null;

    const updated = { ...existing, ...updates };
    memoryRooms.set(roomId, updated);
    return updated;
  }

  return Room.findOneAndUpdate({ roomId }, updates, { new: true, upsert: true });
};

const corsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser requests (no Origin header)
    if (!origin) {
      callback(null, true);
      return;
    }

    // Normalize trailing slash differences
    const normalized = origin.replace(/\/$/, "");
    if (allowedOrigins.includes(normalized)) {
      callback(null, true);
      return;
    }

    // Allow proxy/backend-origin (webpack dev-server may forward with backend origin)
    const serverOrigin = `http://localhost:${process.env.PORT}`.replace(/\/$/, "");
    if (normalized === serverOrigin) {
      callback(null, true);
      return;
    }

    callback(new Error(`Origin not allowed: ${origin}`));
  },
  credentials: true,
  methods: ["GET", "POST"],
};

// Setup Socket.IO with CORS
const io = new Server(server, {
  cors: corsOptions,
});

app.use(cors(corsOptions));
app.use(express.json());

process.on("uncaughtException", (err) => {
  console.error("Uncaught exception:", err);
  process.exit(1);
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled promise rejection:", { reason, promise });
  process.exit(1);
});

const startServer = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");
  } catch (err) {
    console.warn("MongoDB connection unavailable; using in-memory room storage.");
    useMemoryStore = true;
  }

  const requestedPort = Number(process.env.PORT) || 5000;
  const listenOnPort = (port, attempt = 0) => {
    const maxAttempts = 10;

    server.once("error", (err) => {
      if (err.code === "EADDRINUSE" && attempt < maxAttempts) {
        const nextPort = port + 1;
        console.warn(`Port ${port} is busy; trying ${nextPort} instead.`);
        listenOnPort(nextPort, attempt + 1);
        return;
      }

      console.error("Failed to start server:", err);
      process.exit(1);
    });

    server.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
      console.log(`Allowed client origin: ${process.env.CLIENT_URL}`);
    });
  };

  listenOnPort(requestedPort);
};

startServer();

// ─── REST Routes ────────────────────────────────────────────────

// Create a new room and return its ID
app.post("/api/rooms/create", async (req, res) => {
  try {
    const roomId = uuidv4().slice(0, 8).toUpperCase(); // short readable ID e.g. A1B2C3D4
    await createRoomRecord(roomId);
    res.json({ roomId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create room" });
  }
});

// Check if a room exists before joining
app.get("/api/rooms/:roomId", async (req, res) => {
  try {
    const room = await getRoomRecord(req.params.roomId);
    if (!room) return res.status(404).json({ error: "Room not found" });
    res.json({ roomId: room.roomId, language: room.language });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});


const socketUserMap = {};

// roomId -> Set of usernames
const roomUsersMap = {};

// ─── Socket.IO Events ───────────────────────────────────────────
io.on("connection", (socket) => {
  console.log(` Socket connected: ${socket.id}`);

  // User joins a room
  socket.on("join-room", async ({ roomId, username }) => {
    try {
      const room = await getRoomRecord(roomId);
      if (!room) {
        socket.emit("error", { message: "Room not found" });
        return;
      }

      // Track this socket
      socket.join(roomId);
      socketUserMap[socket.id] = { username, roomId };

      if (!roomUsersMap[roomId]) roomUsersMap[roomId] = new Set();
      roomUsersMap[roomId].add(username);

      // Send current code to the newly joined user
      socket.emit("load-code", { code: room.code, language: room.language });

      const roomUsers = Array.from(roomUsersMap[roomId]);

      // Tell everyone in room about updated user list
      io.to(roomId).emit("room-users", {
        users: roomUsers,
      });
      socket.emit("room-users", { users: roomUsers });

      console.log(` ${username} joined room ${roomId}`);
    } catch (err) {
      console.error("join-room error:", err);
      socket.emit("error", { message: "Failed to join room" });
    }
  });

  // Someone typed code
  socket.on("code-change", async ({ roomId, code }) => {
    // Broadcast to everyone else in the room (not the sender)
    socket.to(roomId).emit("code-update", { code });

    // Save latest code to DB (debounced by MongoDB — just overwrite)
    try {
      await updateRoomRecord(roomId, { code });
    } catch (err) {
      console.error("code-change save error:", err);
    }
  });

  // Language change
  socket.on("language-change", async ({ roomId, language }) => {
    socket.to(roomId).emit("language-update", { language });
    try {
      await updateRoomRecord(roomId, { language });
    } catch (err) {
      console.error("language-change save error:", err);
    }
  });

  // User disconnects
  socket.on("disconnect", () => {
    const userInfo = socketUserMap[socket.id];
    if (userInfo) {
      const { username, roomId } = userInfo;
      delete socketUserMap[socket.id];

      if (roomUsersMap[roomId]) {
        roomUsersMap[roomId].delete(username);
        if (roomUsersMap[roomId].size === 0) {
          delete roomUsersMap[roomId];
        } else {
          io.to(roomId).emit("room-users", {
            users: Array.from(roomUsersMap[roomId]),
          });
        }
      }

      console.log(` ${username} left room ${roomId}`);
    }
  });
});

