// PeerJS WebRTC P2P Multiplayer (up to 7 players, zero backend required)
import { MAX_PLAYERS, PLAYER_STYLES } from './data.js';

const PEER_PREFIX = 'qkbiz-';
const PEERJS_CDN = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';

function loadPeerJS() {
  if (window.Peer) return Promise.resolve(window.Peer);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = PEERJS_CDN;
    s.onload = () => resolve(window.Peer);
    s.onerror = () => reject(new Error('Could not load PeerJS (check internet connection).'));
    document.head.appendChild(s);
  });
}

export function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const arr = new Uint8Array(5);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => chars[b % chars.length]).join('');
}

export class NetManager {
  constructor(callbacks) {
    this.cb = callbacks; // { onLobbyUpdate, onStateUpdate, onAction, onStatus, onError, onGameStart }
    this.peer = null;
    this.isHost = false;
    this.roomCode = null;
    this.myPlayerId = null;
    this.conns = new Map(); // peerId -> DataConnection (host side)
    this.hostConn = null;   // DataConnection (client side)
    this.lobbyPlayers = []; // [{ id, peerId, name, color, emoji, isHost }]
  }

  destroy() {
    this.conns.forEach((c) => { try { c.close(); } catch {} });
    this.conns.clear();
    if (this.hostConn) { try { this.hostConn.close(); } catch {} this.hostConn = null; }
    if (this.peer) { try { this.peer.destroy(); } catch {} this.peer = null; }
    this.isHost = false;
    this.roomCode = null;
    this.myPlayerId = null;
    this.lobbyPlayers = [];
  }

  async hostRoom(playerName) {
    this.destroy();
    const Peer = await loadPeerJS();
    this.isHost = true;
    this.roomCode = generateRoomCode();
    this.myPlayerId = 'p0';

    return new Promise((resolve, reject) => {
      const peerId = PEER_PREFIX + this.roomCode;
      this.peer = new Peer(peerId, { debug: 0 });

      this.peer.on('open', () => {
        this.lobbyPlayers = [{
          id: 'p0',
          peerId,
          name: (playerName || 'Host').slice(0, 14),
          color: PLAYER_STYLES[0].color,
          emoji: PLAYER_STYLES[0].emoji,
          isHost: true,
        }];
        this.cb.onStatus?.(`Room ${this.roomCode} ready`);
        this.cb.onLobbyUpdate?.(this.lobbyPlayers, this.roomCode, true);
        resolve(this.roomCode);
      });

      this.peer.on('connection', (conn) => {
        conn.on('open', () => {
          if (this.lobbyPlayers.length >= MAX_PLAYERS) {
            conn.send({ type: 'error', message: 'Room is full (max 7 players).' });
            setTimeout(() => conn.close(), 300);
            return;
          }
          this.conns.set(conn.peer, conn);
        });
        conn.on('data', (msg) => this._handleHostData(conn, msg));
        conn.on('close', () => {
          this.conns.delete(conn.peer);
          const idx = this.lobbyPlayers.findIndex((p) => p.peerId === conn.peer);
          if (idx !== -1) {
            this.cb.onStatus?.(`${this.lobbyPlayers[idx].name} disconnected`);
            // Only remove in lobby (in-game keeps slot for reconnect)
            if (!this.inGame) {
              this.lobbyPlayers.splice(idx, 1);
              this._broadcastLobby();
            }
          }
        });
      });

      this.peer.on('error', (err) => {
        this.cb.onError?.(err.message || 'Connection error');
        reject(err);
      });
    });
  }

  async joinRoom(roomCode, playerName) {
    this.destroy();
    const Peer = await loadPeerJS();
    this.isHost = false;
    this.roomCode = roomCode.trim().toUpperCase();

    return new Promise((resolve, reject) => {
      this.peer = new Peer({ debug: 0 });
      const hostPeerId = PEER_PREFIX + this.roomCode;

      this.peer.on('open', () => {
        const conn = this.peer.connect(hostPeerId, { reliable: true });
        this.hostConn = conn;

        const timer = setTimeout(() => {
          reject(new Error('Could not reach room host. Check room code & internet.'));
        }, 12000);

        conn.on('open', () => {
          clearTimeout(timer);
          conn.send({ type: 'join', name: (playerName || 'Player').slice(0, 14) });
          this.cb.onStatus?.(`Joined room ${this.roomCode}`);
          resolve(this.roomCode);
        });

        conn.on('data', (msg) => this._handleClientData(msg));
        conn.on('close', () => this.cb.onStatus?.('Disconnected from host'));
        conn.on('error', (err) => {
          clearTimeout(timer);
          reject(err);
        });
      });

      this.peer.on('error', (err) => {
        this.cb.onError?.(err.message || 'Failed to join room');
        reject(err);
      });
    });
  }

  _handleHostData(conn, msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'join') {
      const existing = this.lobbyPlayers.find((p) => p.peerId === conn.peer);
      if (existing) {
        conn.send({ type: 'welcome', playerId: existing.id, roomCode: this.roomCode });
        this._broadcastLobby();
        return;
      }
      if (this.lobbyPlayers.length >= MAX_PLAYERS) {
        conn.send({ type: 'error', message: 'Room is full (max 7 players).' });
        return;
      }
      const slot = this.lobbyPlayers.length;
      const newPlayer = {
        id: 'p' + slot,
        peerId: conn.peer,
        name: (msg.name || `Player ${slot + 1}`).slice(0, 14),
        color: PLAYER_STYLES[slot % PLAYER_STYLES.length].color,
        emoji: PLAYER_STYLES[slot % PLAYER_STYLES.length].emoji,
        isHost: false,
      };
      this.lobbyPlayers.push(newPlayer);
      conn.send({ type: 'welcome', playerId: newPlayer.id, roomCode: this.roomCode });
      this._broadcastLobby();
    } else if (msg.type === 'action') {
      const player = this.lobbyPlayers.find((p) => p.peerId === conn.peer);
      if (!player) return;
      this.cb.onAction?.(player.id, msg.action, msg.payload);
    }
  }

  _handleClientData(msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'welcome') {
      this.myPlayerId = msg.playerId;
      this.roomCode = msg.roomCode;
    } else if (msg.type === 'lobby') {
      this.lobbyPlayers = msg.players;
      this.cb.onLobbyUpdate?.(this.lobbyPlayers, this.roomCode, false);
    } else if (msg.type === 'state') {
      this.inGame = true;
      this.cb.onStateUpdate?.(msg.state, msg.events || []);
    } else if (msg.type === 'error') {
      this.cb.onError?.(msg.message);
    }
  }

  _broadcastLobby() {
    this.cb.onLobbyUpdate?.(this.lobbyPlayers, this.roomCode, true);
    const payload = { type: 'lobby', players: this.lobbyPlayers };
    this.conns.forEach((c) => { try { c.send(payload); } catch {} });
  }

  broadcastState(state, events = []) {
    this.inGame = true;
    const payload = { type: 'state', state, events };
    this.conns.forEach((c) => { try { c.send(payload); } catch {} });
  }

  sendAction(action, payload = {}) {
    if (this.isHost) {
      this.cb.onAction?.(this.myPlayerId, action, payload);
    } else if (this.hostConn && this.hostConn.open) {
      this.hostConn.send({ type: 'action', action, payload });
    }
  }
}
