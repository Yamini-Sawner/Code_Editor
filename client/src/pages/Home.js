import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import styles from "./Home.module.css";

function Home() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [roomId, setRoomId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Create a new room, then go to editor
  const handleCreateRoom = async () => {
    if (!username.trim()) {
      setError("Please enter your name first.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await axios.post("/api/rooms/create");
      const newRoomId = res.data.roomId;
      navigate(`/editor/${newRoomId}`, { state: { username: username.trim() } });
    } catch (err) {
      setError("Failed to create room. Is the server running?");
    } finally {
      setLoading(false);
    }
  };

  // Join existing room
  const handleJoinRoom = async () => {
    if (!username.trim()) {
      setError("Please enter your name first.");
      return;
    }
    if (!roomId.trim()) {
      setError("Please enter a Room ID.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await axios.get(`/api/rooms/${roomId.trim().toUpperCase()}`);
      navigate(`/editor/${roomId.trim().toUpperCase()}`, {
        state: { username: username.trim() },
      });
    } catch (err) {
      if (err.response && err.response.status === 404) {
        setError("Room not found. Please check the Room ID.");
      } else {
        setError("Failed to join room. Is the server running?");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <h1 className={styles.title}>💻 Code Editor</h1>
        <p className={styles.subtitle}>Real-time collaborative coding</p>

        <div className={styles.formGroup}>
          <label>Your Name</label>
          <input
            type="text"
            placeholder="Enter your name"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className={styles.input}
            maxLength={20}
          />
        </div>

        <div className={styles.divider}>
          <button
            onClick={handleCreateRoom}
            disabled={loading}
            className={styles.btnPrimary}
          >
            {loading ? "Creating..." : "Create New Room"}
          </button>
        </div>

        <div className={styles.orText}>— OR —</div>

        <div className={styles.formGroup}>
          <label>Room ID</label>
          <input
            type="text"
            placeholder="Enter Room ID to join"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value.toUpperCase())}
            className={styles.input}
            maxLength={8}
            onKeyDown={(e) => e.key === "Enter" && handleJoinRoom()}
          />
        </div>

        <button
          onClick={handleJoinRoom}
          disabled={loading}
          className={styles.btnSecondary}
        >
          {loading ? "Joining..." : "Join Room"}
        </button>

        {error && <p className={styles.error}>{error}</p>}
      </div>
    </div>
  );
}

export default Home;
