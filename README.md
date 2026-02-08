<p align="center">
  <img src="https://em-content.zobj.net/source/apple/391/red-paper-lantern_1f3ee.png" width="80" />
</p>

<h1 align="center">LANtern v2.0</h1>

<p align="center">
  <strong>Encrypted file sharing over your local network — no internet needed.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-2.0.0-a855f7?style=flat-square" />
  <img src="https://img.shields.io/badge/node-%3E%3D14-339933?style=flat-square&logo=nodedotjs&logoColor=white" />
  <img src="https://img.shields.io/badge/react-18.2-61dafb?style=flat-square&logo=react&logoColor=white" />
  <img src="https://img.shields.io/badge/license-MIT-blue?style=flat-square" />
</p>

---

## What is LANtern?

LANtern is a **zero-internet**, **end-to-end encrypted** file and message sharing app that runs entirely on your local WiFi. One person hosts a session, others join with a password — and everything stays on the network.

Built for college labs, office LANs, or anywhere you need fast, private sharing without uploading to the cloud.

---

## ✨ Features

| | Feature | Description |
|---|---|---|
| 🔒 | **E2E Encryption** | AES-256-GCM encryption on all files, chats, and messages |
| 📡 | **LAN Only** | No internet, no cloud — data never leaves your network |
| 👑 | **Host / Client** | One host controls the session; clients join with a password |
| 💬 | **Encrypted Chat** | Real-time group chat with automatic decryption |
| ✉️ | **Text Messages** | Share encrypted text snippets with everyone or select users |
| 📁 | **File Sharing** | Drag & drop uploads up to 25 MB, with preview support |
| 📥 | **Batch Download** | Download all shared files as a ZIP |
| 🚫 | **Kick & Block** | Host can remove or permanently block users |
| ⚡ | **Real-time** | Instant updates via WebSockets (Socket.IO) |
| 📱 | **Responsive** | Works on phones, tablets, and desktops |

---

## 🚀 Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) v14+

### Setup

```bash
# Clone the repo
git clone https://github.com/KPuneethHarshaNaik/LANtern-v2.0.git
cd LANtern-v2.0

# Install server dependencies
npm install

# Install & build the React client
cd client
npm install
npm run build
cd ..

# Start
npm start
```

Open the URL shown in the terminal:

```
🏮 LANtern - LAN File Sharing

Server running on port 3000

  Local:    http://localhost:3000
  Network:  http://192.168.x.x:3000    ← share this with others
```

---

## 📖 Usage

### Hosting a Session

1. Select **Host** on the login screen
2. Enter your name, a session password, and the host key
3. Share the **network address** shown on screen with others

### Joining a Session

1. Open the network URL on any device connected to the same WiFi
2. Select **Client**, enter your name and the session password
3. You're in — start chatting, sharing files, and sending messages

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| **Server** | Node.js, Express, Socket.IO |
| **Client** | React 18, Vite 5, Framer Motion 11 |
| **Animations** | GSAP, Framer Motion |
| **Encryption** | Web Crypto API + pure-JS AES-256-GCM fallback |
| **Styling** | Pure CSS — no frameworks |

---

## 📁 Project Structure

```
LANtern/
├── server.js              # Express + Socket.IO backend
├── package.json
├── client/                # React frontend (Vite)
│   ├── src/
│   │   ├── components/    # Dashboard, Landing, sections, UI
│   │   ├── context/       # AppContext (state, socket, crypto)
│   │   ├── utils/         # Encryption helpers, offline queue
│   │   └── styles/        # Pure CSS theme
│   └── dist/              # Production build (served by Express)
└── uploads/               # Encrypted file storage (auto-created)
    ├── host-files/
    └── client-files/
```

---

## 🔐 Security

- **AES-256-GCM** encryption for all data in transit
- **Web Crypto API** used when available (HTTPS / localhost)
- **Pure-JS fallback** for HTTP connections on LAN
- Files stored encrypted on disk — unreadable without the session key
- No data leaves the network — ever

---

## ⚙️ Configuration

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | Server port |
| `HOST_KEY` | — | Secret key required to host a session |
| `MAX_FILE_SIZE` | `25 MB` | Maximum upload size per file |

Set via environment variables or edit directly in `server.js`.

---

## What's New in v2.0

- ⚛️ Complete **React 18** rewrite (was vanilla JS)
- 🎨 **Dark glass-morphism** UI with purple accents
- 🔮 **MagicBento** spotlight & glow effects across the entire app
- 🖥️ **macOS-style Dock** navigation
- 📂 **Animated Folder** component in the upload dropzone
- 🧲 **MagnetLines** background on the login page
- 📡 **Network address** visible in the UI with one-click copy
- 🔒 **Pure-JS AES fallback** — encryption works over HTTP too
- 📦 **Offline queue** — actions are queued when connection drops
- ⚡ Built with **Vite 5** for instant dev builds

---

## 🔧 Troubleshooting

| Problem | Fix |
|---|---|
| Others can't connect | Make sure everyone is on the same WiFi. Check if firewall blocks port 3000. |
| File upload fails | Check file is under 25 MB. Ensure `uploads/` folder is writable. |
| Server won't start | Make sure port 3000 is free. Run `npm install` first. |

---

## 📄 License

MIT — do whatever you want with it.

---

<p align="center">
  Made with ☕ by <a href="https://github.com/KPuneethHarshaNaik">Puneeth</a>
</p>
