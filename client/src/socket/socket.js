import { io } from "socket.io-client";

// Connect to backend server
const socket = io("http://localhost:5000", {
  autoConnect: false, // We connect manually when user enters a room
});

export default socket;
