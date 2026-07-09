# 💻 Real-Time Collaborative Code Editor

A real-time collaborative coding platform where multiple users can join a shared room and simultaneously write, edit, and view code.

---

## 🛠 Tech Stack

- **Frontend**: React.js, CSS Modules
- **Backend**: Node.js, Express.js
- **Real-time**: Socket.IO (WebSocket)
- **Database**: MongoDB (via Mongoose)

---

## 📦 Step 1 – Install MongoDB (FREE)

> You don't have MongoDB installed. Follow these steps:

### Windows:

1. Go to: https://www.mongodb.com/try/download/community
2. Select **Windows**, version **7.0**, package **MSI**
3. Click **Download** and run the installer
4. During install, check ✅ **"Install MongoDB as a Service"**
5. Also check ✅ **"Install MongoDB Compass"** (optional but helpful GUI)
6. Click **Next** and finish the install

### Verify MongoDB is running:

Open **Command Prompt** and type:

```
mongosh
```

You should see a `>` prompt. Type `exit` to close.

If it says "not recognized", restart your PC and try again.

---

## 📁 Step 2 – Project Structure

```
code-editor/
├── server/          ← Node.js + Express + Socket.IO backend
│   ├── models/
│   │   └── Room.js
│   ├── index.js
│   ├── .env
│   └── package.json
│
└── client/          ← React frontend
    ├── public/
    │   └── index.html
    ├── src/
    │   ├── components/
    │   │   ├── UserList.js
    │   │   └── UserList.module.css
    │   ├── pages/
    │   │   ├── Home.js
    │   │   ├── Home.module.css
    │   │   ├── Editor.js
    │   │   └── Editor.module.css
    │   ├── socket/
    │   │   └── socket.js
    │   ├── App.js
    │   ├── index.js
    │   └── index.css
    └── package.json
```

---

## 🚀 Step 3 – Run the Project

### Open **two terminals** in VS Code (`Terminal → New Terminal`)

#### Terminal 1 – Start the Backend Server

```bash
cd server
npm install
npm run dev
```

You should see:

```
🚀 Server running on http://localhost:5000
✅ MongoDB connected
```

#### Terminal 2 – Start the React Frontend

```bash
cd client
npm install
npm start
```

Browser opens at: **http://localhost:3000**

---

## 🎮 How to Use

Step 1 — User 1 creates a room

Open http://localhost:3000
Enter your name (e.g. "User1")
Click "Create New Room"
You'll land on the editor — note the Room ID in the navbar (e.g. A1B2C3D4)
Click "📋 Copy ID" to copy it

Step 2 — User 2 joins the same room

Open a new tab (or different browser) → go to http://localhost:3000
Enter a different name (e.g. "User2")
Paste the Room ID in the "Join Room" field
Click "Join Room"

Step 3 — Test real-time sync

Type code in User 1's tab → it should appear instantly in User 2's tab
Type in User 2's tab → it should appear in User 1's tab
Both users should see each other's names in the left sidebar
Change language in one tab → it changes in the other too

Step 4 — Test persistence (MongoDB)

Both users leave the room (click "Leave Room")
One user goes back and joins the same Room ID again
The code should still be there — that's MongoDB working ✅

---

## ✨ Features

- ✅ Create or join rooms using a unique Room ID
- ✅ Real-time code sync using Socket.IO
- ✅ See who is in the room (live user list)
- ✅ Change programming language (syncs to all users)
- ✅ Copy Room ID with one click
- ✅ Code is saved in MongoDB (persists even if everyone leaves)
- ✅ Auto-loads saved code when a new user joins

---

## ⚠️ Troubleshooting

| Problem                    | Fix                                                         |
| -------------------------- | ----------------------------------------------------------- |
| `MongoDB connection error` | Make sure MongoDB service is running (see Step 1)           |
| `npm install` fails        | Make sure Node.js is installed: https://nodejs.org          |
| Port 5000 already in use   | Change `PORT=5001` in `server/.env`                         |
| React not opening          | Make sure you ran `npm install` inside the `client/` folder |
