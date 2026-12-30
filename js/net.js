// Reliable MQTT-over-WSS Multiplayer (works on Jio/Airtel/4G/5G/WiFi & Android WebView!)
// Uses TLS WebSocket port 443 — ZERO WebRTC NAT/STUN/TURN room-code failures.
import { MAX_PLAYERS, PLAYER_STYLES } from './data.js';

const MQTT_CDNS = [
  'https://cdn.jsdelivr.net/npm/mqtt@5.10.3/dist/mqtt.min.js',
  'https://unpkg.com/mqtt@5.10.3/dist/mqtt.min.js',
];

const BROKERS = [
  { name: 'EMQX',   url: 'wss://broker.emqx.io:8084/mqtt' },
  { name: 'HiveMQ', url: 'wss://broker.hivemq.com:8884/mqtt' },
];

const TOPIC_NS = 'qkbiz2';

function loadMqttJS() {
  if (window.mqtt && typeof window.mqtt.connect === 'function') {
    return Promise.resolve(window.mqtt);
  }
  return new Promise((resolve, reject) => {
    let idx = 0;
    const tryNext = () => {
      if (idx >= MQTT_CDNS.length) {
        reject(new Error('Could not load multiplayer library (check internet).'));
        return;
      }
      const s = document.createElement('script');
      s.src = MQTT_CDNS[idx++];
      s.onload = () => {
        if (window.mqtt?.connect) resolve(window.mqtt);
        else tryNext();
      };
      s.onerror = () => {
        s.remove();
        tryNext();
      };
      document.head.appendChild(s);
    };
    tryNext();
  });
}

function randomHex(len = 8) {
  const arr = new Uint8Array(len);
  const c = (typeof globalThis !== 'undefined' && globalThis.crypto) || null;
  if (c?.getRandomValues) c.getRandomValues(arr);
  else for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 256);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

function getPersistentClientId() {
  try {
    let id = sessionStorage.getItem('biz_client_id');
    if (!id) {
      id = 'c_' + randomHex(6);
      sessionStorage.setItem('biz_client_id', id);
    }
    return id;
  } catch {
    return 'c_' + randomHex(6);
  }
}

export function normalizeRoomCode(raw = '') {
  let code = String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.startsWith('QKBIZ') && code.length > 5) code = code.slice(5);
  return code;
}

export function generateRoomCode() {
  // 32 chars divides 256 evenly (zero modulo bias)
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const arr = new Uint8Array(5);
  const c = (typeof globalThis !== 'undefined' && globalThis.crypto) || null;
  if (c?.getRandomValues) c.getRandomValues(arr);
  else for (let i = 0; i < 5; i++) arr[i] = Math.floor(Math.random() * 256);
  return Array.from(arr, (b) => chars[b & 31]).join('');
}

export class NetManager {
  constructor(callbacks) {
    this.cb = callbacks; // { onLobbyUpdate, onStateUpdate, onAction, onStatus, onError }
    this.client = null;
    this.clientId = getPersistentClientId();
    this.isHost = false;
    this.inGame = false;
    this.roomCode = null;
    this.myPlayerId = null;
    this.lobbyPlayers = []; // [{ id, peerId, name, color, emoji, isHost }]
    this.lastState = null;
    this.stateSeq = 0;
    this.lastRecvSeq = 0;
    this.brokerIdx = 0;
    this._hbTimer = null;
    this._joinRetryTimer = null;
    this._visHandler = null;
    this._sessionGen = 0;
  }

  _topics(code = this.roomCode) {
    const base = `${TOPIC_NS}/${code}`;
    return {
      status: `${base}/status`,
      toHost: `${base}/to-host`,
      fromHost: `${base}/from-host`,
    };
  }

  _clearTimers() {
    if (this._hbTimer) { clearInterval(this._hbTimer); this._hbTimer = null; }
    if (this._joinRetryTimer) { clearInterval(this._joinRetryTimer); this._joinRetryTimer = null; }
    if (this._visHandler) {
      document.removeEventListener('visibilitychange', this._visHandler);
      this._visHandler = null;
    }
  }

  destroy() {
    this._sessionGen++;
    this._clearTimers();
    const oldClient = this.client;
    const oldCode = this.roomCode;
    const wasHost = this.isHost;
    this.client = null;
    this.isHost = false;
    this.inGame = false;
    this.roomCode = null;
    this.myPlayerId = null;
    this.lobbyPlayers = [];
    this.lastState = null;
    this.stateSeq = 0;
    this.lastRecvSeq = 0;
    if (oldClient) {
      try {
        if (wasHost && oldCode && oldClient.connected) {
          oldClient.publish(`${TOPIC_NS}/${oldCode}/status`, '', { retain: true, qos: 0 });
        }
        oldClient.end(true);
      } catch {}
    }
  }

  _connectBroker(broker, timeoutMs = 6000) {
    return new Promise((resolve, reject) => {
      const mqttId = `qkb_${this.clientId}_${randomHex(3)}`;
      let settled = false;
      const client = window.mqtt.connect(broker.url, {
        clientId: mqttId,
        clean: true,
        connectTimeout: timeoutMs,
        reconnectPeriod: 2000,
        keepalive: 25,
        resubscribe: true,
        forceNativeWebSocket: true,
      });

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          try { client.end(true); } catch {}
          reject(new Error(`${broker.name} server timed out.`));
        }
      }, timeoutMs + 500);

      client.once('connect', () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(client);
      });

      client.once('error', (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { client.end(true); } catch {}
        reject(err || new Error(`Could not connect to ${broker.name}.`));
      });
    });
  }

  _publishJSON(topic, obj, opts = {}) {
    if (!this.client) return;
    try {
      this.client.publish(topic, JSON.stringify(obj), { qos: 0, ...opts });
    } catch {}
  }

  _publishHostStatus() {
    if (!this.isHost || !this.roomCode || !this.client) return;
    this._publishJSON(this._topics().status, {
      alive: true,
      roomCode: this.roomCode,
      hostClientId: this.clientId,
      count: this.lobbyPlayers.length,
      inGame: this.inGame,
      ts: Date.now(),
    }, { retain: true });
  }

  async hostRoom(playerName) {
    this.destroy();
    const myGen = this._sessionGen;
    await loadMqttJS();
    if (myGen !== this._sessionGen) throw new Error('Cancelled');

    let client = null;
    let lastErr = null;
    for (let i = 0; i < BROKERS.length; i++) {
      try {
        this.cb.onStatus?.(`Connecting to ${BROKERS[i].name} relay...`);
        client = await this._connectBroker(BROKERS[i], 6000);
        this.brokerIdx = i;
        break;
      } catch (err) {
        lastErr = err;
      }
    }
    if (!client) throw lastErr || new Error('No multiplayer server reachable. Check internet.');
    if (myGen !== this._sessionGen) { try { client.end(true); } catch {} throw new Error('Cancelled'); }

    this.client = client;
    this.isHost = true;
    this.inGame = false;
    this.roomCode = generateRoomCode();
    this.myPlayerId = 'p0';
    this.stateSeq = 0;
    this.lobbyPlayers = [{
      id: 'p0',
      peerId: this.clientId,
      name: (playerName || 'Host').slice(0, 14),
      color: PLAYER_STYLES[0].color,
      emoji: PLAYER_STYLES[0].emoji,
      isHost: true,
    }];

    const topics = this._topics();
    client.on('message', (topic, buf) => {
      if (myGen !== this._sessionGen || topic !== topics.toHost) return;
      let msg;
      try { msg = JSON.parse(buf.toString()); } catch { return; }
      this._handleHostData(msg);
    });

    client.on('reconnect', () => {
      if (myGen !== this._sessionGen) return;
      this.cb.onStatus?.(`Reconnecting room ${this.roomCode}...`);
    });

    client.on('connect', () => {
      if (myGen !== this._sessionGen) return;
      this._publishHostStatus();
      this.cb.onStatus?.(`Room ${this.roomCode} ready (share code!)`);
    });

    await new Promise((resolve) => {
      client.subscribe(topics.toHost, { qos: 0 }, () => resolve());
    });
    if (myGen !== this._sessionGen) throw new Error('Cancelled');

    this._publishHostStatus();
    // Keep room status fresh every 10s so players switching from WhatsApp join cleanly
    this._hbTimer = setInterval(() => {
      if (myGen !== this._sessionGen) return;
      this._publishHostStatus();
    }, 10000);

    // Re-publish status immediately when host returns from WhatsApp / background
    this._visHandler = () => {
      if (myGen !== this._sessionGen || document.hidden) return;
      if (this.client && !this.client.connected) {
        try { this.client.reconnect(); } catch {}
      }
      this._publishHostStatus();
    };
    document.addEventListener('visibilitychange', this._visHandler);

    this.cb.onStatus?.(`Room ${this.roomCode} ready — waiting for players`);
    this.cb.onLobbyUpdate?.(this.lobbyPlayers, this.roomCode, true);
    return this.roomCode;
  }

  async _tryJoinOnBroker(broker, code, playerName, myGen, waitMs) {
    const client = await this._connectBroker(broker, 5500);
    if (myGen !== this._sessionGen) { try { client.end(true); } catch {} throw new Error('Cancelled'); }

    const topics = this._topics(code);
    return new Promise((resolve, reject) => {
      let done = false;
      let retryTimer = null;
      let overallTimer = null;
      let hostSeen = false;

      const cleanup = () => {
        if (retryTimer) { clearInterval(retryTimer); retryTimer = null; }
        if (overallTimer) { clearTimeout(overallTimer); overallTimer = null; }
      };

      const sendJoin = () => {
        if (done || myGen !== this._sessionGen || !client.connected) return;
        try {
          client.publish(topics.toHost, JSON.stringify({
            type: 'join',
            clientId: this.clientId,
            name: (playerName || 'Player').slice(0, 14),
            ts: Date.now(),
          }), { qos: 0 });
        } catch {}
      };

      const onMessage = (topic, buf) => {
        if (myGen !== this._sessionGen) return;
        let msg;
        try { msg = JSON.parse(buf.toString()); } catch { return; }

        if (topic === topics.status && !done) {
          if (msg && msg.alive) {
            hostSeen = true;
            this.cb.onStatus?.(`Found room ${code}! Joining host...`);
            sendJoin();
          }
          return;
        }

        if (topic === topics.fromHost) {
          if (!done && msg?.type === 'welcome' && msg.targetClientId === this.clientId) {
            done = true;
            cleanup();
            this.client = client;
            this.isHost = false;
            this.roomCode = msg.roomCode || code;
            this.myPlayerId = msg.playerId;
            this.lastRecvSeq = 0;
            this.cb.onStatus?.(`Joined room ${this.roomCode}! Waiting for host to start...`);
            // Register live visibility reconnect
            this._visHandler = () => {
              if (myGen !== this._sessionGen || document.hidden) return;
              if (this.client && !this.client.connected) {
                try { this.client.reconnect(); } catch {}
              }
            };
            document.addEventListener('visibilitychange', this._visHandler);
            resolve(this.roomCode);
            return;
          }
          if (!done && msg?.type === 'error' && (!msg.targetClientId || msg.targetClientId === this.clientId)) {
            done = true;
            cleanup();
            try { client.end(true); } catch {}
            reject(new Error(msg.message || 'Could not join room.'));
            return;
          }
          if (this.client === client) {
            this._handleClientData(msg);
          }
        }
      };

      client.on('message', onMessage);
      client.subscribe([topics.fromHost, topics.status], { qos: 0 }, (err) => {
        if (err && !done) {
          done = true;
          cleanup();
          try { client.end(true); } catch {}
          reject(err);
          return;
        }
        sendJoin();
        retryTimer = setInterval(sendJoin, 1700);
      });

      overallTimer = setTimeout(() => {
        if (done) return;
        done = true;
        cleanup();
        try { client.end(true); } catch {}
        reject(new Error(
          hostSeen
            ? `Host of ${code} did not respond. Ask host to keep the game open.`
            : `Room ${code} not found on ${broker.name}.`
        ));
      }, waitMs);
    });
  }

  async joinRoom(rawCode, playerName) {
    this.destroy();
    const myGen = this._sessionGen;
    const code = normalizeRoomCode(rawCode);
    if (code.length < 4) throw new Error('Enter a valid room code.');

    await loadMqttJS();
    if (myGen !== this._sessionGen) throw new Error('Cancelled');

    let lastErr = null;
    for (let i = 0; i < BROKERS.length; i++) {
      try {
        this.cb.onStatus?.(i === 0
          ? `Looking for room ${code}...`
          : `Checking backup server for ${code}...`);
        const joined = await this._tryJoinOnBroker(BROKERS[i], code, playerName, myGen, i === 0 ? 6000 : 6500);
        this.brokerIdx = i;
        return joined;
      } catch (err) {
        if (err?.message === 'Cancelled' || /full/i.test(err?.message || '')) throw err;
        lastErr = err;
      }
    }
    this.cb.onError?.(lastErr?.message || `Could not join room ${code}.`);
    throw lastErr || new Error(`Room ${code} not found. Check the code and ask host to keep the room open.`);
  }

  _handleHostData(msg) {
    if (!msg || typeof msg !== 'object' || !msg.clientId) return;
    const topics = this._topics();

    if (msg.type === 'join') {
      const existing = this.lobbyPlayers.find((p) => p.peerId === msg.clientId);
      if (existing) {
        this._publishJSON(topics.fromHost, {
          type: 'welcome',
          targetClientId: msg.clientId,
          playerId: existing.id,
          roomCode: this.roomCode,
        });
        this._broadcastLobby();
        if (this.inGame && this.lastState) {
          this._publishJSON(topics.fromHost, {
            type: 'state',
            targetClientId: msg.clientId,
            seq: this.stateSeq,
            state: this.lastState,
            events: [],
          });
        }
        return;
      }
      if (this.inGame) {
        this._publishJSON(topics.fromHost, {
          type: 'error',
          targetClientId: msg.clientId,
          message: 'Game already started in this room.',
        });
        return;
      }
      if (this.lobbyPlayers.length >= MAX_PLAYERS) {
        this._publishJSON(topics.fromHost, {
          type: 'error',
          targetClientId: msg.clientId,
          message: 'Room is full (max 7 players).',
        });
        return;
      }
      const slot = this.lobbyPlayers.length;
      const newPlayer = {
        id: 'p' + slot,
        peerId: msg.clientId,
        name: (msg.name || `Player ${slot + 1}`).slice(0, 14),
        color: PLAYER_STYLES[slot % PLAYER_STYLES.length].color,
        emoji: PLAYER_STYLES[slot % PLAYER_STYLES.length].emoji,
        isHost: false,
      };
      this.lobbyPlayers.push(newPlayer);
      this._publishJSON(topics.fromHost, {
        type: 'welcome',
        targetClientId: msg.clientId,
        playerId: newPlayer.id,
        roomCode: this.roomCode,
      });
      this._broadcastLobby();
      this._publishHostStatus();
      this.cb.onStatus?.(`${newPlayer.name} joined! (${this.lobbyPlayers.length}/${MAX_PLAYERS})`);
    } else if (msg.type === 'action') {
      const player = this.lobbyPlayers.find((p) => p.peerId === msg.clientId);
      if (!player) return;
      this.cb.onAction?.(player.id, msg.action, msg.payload || {});
    }
  }

  _handleClientData(msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.targetClientId && msg.targetClientId !== this.clientId) return;

    if (msg.type === 'lobby' && Array.isArray(msg.players)) {
      this.lobbyPlayers = msg.players;
      this.cb.onLobbyUpdate?.(this.lobbyPlayers, this.roomCode, false);
    } else if (msg.type === 'state' && msg.state) {
      if (typeof msg.seq === 'number' && msg.seq > 0) {
        if (msg.seq <= this.lastRecvSeq) return;
        this.lastRecvSeq = msg.seq;
      }
      this.inGame = true;
      this.lastState = msg.state;
      this.cb.onStateUpdate?.(msg.state, msg.events || []);
    } else if (msg.type === 'error') {
      this.cb.onError?.(msg.message);
    }
  }

  _broadcastLobby() {
    this.cb.onLobbyUpdate?.(this.lobbyPlayers, this.roomCode, true);
    this._publishJSON(this._topics().fromHost, {
      type: 'lobby',
      players: this.lobbyPlayers,
    });
  }

  broadcastState(state, events = []) {
    this.inGame = true;
    this.lastState = state;
    this.stateSeq += 1;
    this._publishHostStatus();
    this._publishJSON(this._topics().fromHost, {
      type: 'state',
      seq: this.stateSeq,
      state,
      events,
    });
  }

  sendAction(action, payload = {}) {
    if (this.isHost) {
      this.cb.onAction?.(this.myPlayerId, action, payload);
    } else if (this.client && this.roomCode) {
      this._publishJSON(this._topics().toHost, {
        type: 'action',
        clientId: this.clientId,
        action,
        payload,
        ts: Date.now(),
      });
    }
  }
}
