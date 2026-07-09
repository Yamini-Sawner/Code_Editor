import React from "react";
import styles from "./UserList.module.css";

function getInitial(name) {
  return name ? name.charAt(0).toUpperCase() : "?";
}

// Simple color palette for user avatars
const COLORS = [
  "#89b4fa", "#a6e3a1", "#fab387", "#f38ba8",
  "#cba6f7", "#94e2d5", "#f9e2af", "#89dceb",
];

function getColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return COLORS[Math.abs(hash) % COLORS.length];
}

function UserList({ users, currentUser }) {
  return (
    <div>
      <p className={styles.heading}>
        👥 Users ({users.length})
      </p>
      <ul className={styles.list}>
        {users.map((user) => (
          <li key={user} className={styles.userItem}>
            <span
              className={styles.avatar}
              style={{ backgroundColor: getColor(user) }}
            >
              {getInitial(user)}
            </span>
            <span className={styles.username}>
              {user}
              {user === currentUser && (
                <span className={styles.youTag}> (you)</span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default UserList;
