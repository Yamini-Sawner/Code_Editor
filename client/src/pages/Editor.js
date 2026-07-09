import React, { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import socket from "../socket/socket";
import UserList from "../components/UserList";
import styles from "./Editor.module.css";

const LANGUAGES = [
  { value: "javascript", label: "JavaScript" },
  { value: "python", label: "Python" },
  { value: "java", label: "Java" },
  { value: "cpp", label: "C++" },
  { value: "html", label: "HTML" },
  { value: "css", label: "CSS" },
];

function Editor() {
  const { roomId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const username = location.state?.username;

  const [code, setCode] = useState("// Start coding here...\n");
  const [language, setLanguage] = useState("javascript");
  const [users, setUsers] = useState([]);
  const [copied, setCopied] = useState(false);
  const [connected, setConnected] = useState(false);
  const [socketError, setSocketError] = useState("");

  // Ref to avoid sending back received updates (prevent echo loop)
  const isRemoteUpdate = useRef(false);

  // If someone lands here directly without a username, send them home
  useEffect(() => {
    if (!username) {
      navigate("/");
    }
  }, [username, navigate]);

  // Connect socket and join room
  useEffect(() => {
    if (!username) return;

    socket.connect();

    socket.on("connect", () => {
      setConnected(true);
      socket.emit("join-room", { roomId, username });
    });

    socket.on("disconnect", () => {
      setConnected(false);
    });

    socket.on("connect_error", () => {
      setConnected(false);
      setSocketError("Unable to connect to the server. Make sure the backend is running.");
    });

    // Server sends existing code when we join
    socket.on("load-code", ({ code: savedCode, language: savedLang }) => {
      setCode(savedCode);
      setLanguage(savedLang);
    });

    // Another user changed the code
    socket.on("code-update", ({ code: newCode }) => {
      isRemoteUpdate.current = true;
      setCode(newCode);
    });

    // Another user changed the language
    socket.on("language-update", ({ language: newLang }) => {
      setLanguage(newLang);
    });

    // Updated list of users in room
    socket.on("room-users", ({ users: roomUsers }) => {
      setUsers(roomUsers);
    });

    socket.on("error", ({ message }) => {
      setSocketError(message);
    });

    return () => {
      socket.off("connect");
      socket.off("disconnect");
      socket.off("connect_error");
      socket.off("load-code");
      socket.off("code-update");
      socket.off("language-update");
      socket.off("room-users");
      socket.off("error");
      socket.disconnect();
    };
  }, [roomId, username]);

  // Handle local code changes
  const handleCodeChange = useCallback(
    (e) => {
      const newCode = e.target.value;

      // If this change was triggered by a remote update, don't re-emit
      if (isRemoteUpdate.current) {
        isRemoteUpdate.current = false;
        setCode(newCode);
        return;
      }

      setCode(newCode);
      socket.emit("code-change", { roomId, code: newCode });
    },
    [roomId]
  );

  // Handle language change
  const handleLanguageChange = (e) => {
    const newLang = e.target.value;
    setLanguage(newLang);
    socket.emit("language-change", { roomId, language: newLang });
  };

  // Copy Room ID to clipboard
  const handleCopyRoomId = () => {
    navigator.clipboard.writeText(roomId).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // Leave room
  const handleLeave = () => {
    socket.disconnect();
    navigate("/");
  };

  if (socketError) {
    return (
      <div className={styles.errorScreen}>
        <p>❌ {socketError}</p>
        <button onClick={() => navigate("/")} className={styles.btnBack}>
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className={styles.editorPage}>
      {/* Top Navbar */}
      <div className={styles.navbar}>
        <div className={styles.navLeft}>
          <span className={styles.logo}>💻 Code Editor</span>
          <span className={styles.roomBadge}>
            Room: <strong>{roomId}</strong>
          </span>
          <button onClick={handleCopyRoomId} className={styles.copyBtn}>
            {copied ? "✅ Copied!" : "📋 Copy ID"}
          </button>
        </div>

        <div className={styles.navRight}>
          <span
            className={`${styles.statusDot} ${
              connected ? styles.statusOnline : styles.statusOffline
            }`}
          >
            {connected ? "● Connected" : "● Disconnected"}
          </span>
          <select
            value={language}
            onChange={handleLanguageChange}
            className={styles.langSelect}
          >
            {LANGUAGES.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
          <button onClick={handleLeave} className={styles.leaveBtn}>
            Leave Room
          </button>
        </div>
      </div>

      {/* Main Area */}
      <div className={styles.mainArea}>
        {/* Sidebar: user list */}
        <aside className={styles.sidebar}>
          <UserList users={users} currentUser={username} />
        </aside>

        {/* Code textarea */}
        <main className={styles.codeArea}>
          <textarea
            className={styles.codeTextarea}
            value={code}
            onChange={handleCodeChange}
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            placeholder="// Start coding here..."
          />
        </main>
      </div>
    </div>
  );
}

export default Editor;
