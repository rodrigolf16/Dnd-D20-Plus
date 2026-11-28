// Pure-JS MQTT 3.1.1 over native WebSocket (zero external deps, MV3 CSP safe)
const BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://test.mosquitto.org:8081/mqtt'
];
const enc = new TextEncoder();
const dec = new TextDecoder();

function encodeVarInt(num) {
  const out = [];
  let x = num;
  do {
    let b = x % 128;
    x = Math.floor(x / 128);
    if (x > 0) b |= 0x80;
    out.push(b);
  } while (x > 0);
  return out;
}

function encodeUtf8(str) {
  const bytes = enc.encode(String(str || ''));
  const out = new Uint8Array(2 + bytes.length);
  out[0] = (bytes.length >> 8) & 0xff;
  out[1] = bytes.length & 0xff;
  out.set(bytes, 2);
  return out;
}

function concatBytes(parts) {
  const out = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
  let off = 0;
  parts.forEach(p => { out.set(p, off); off += p.length; });
  return out;
}

const buildPacket = (hdr, body) => concatBytes([new Uint8Array([hdr, ...encodeVarInt(body.length)]), body]);
const buildConnect = (cid, ka = 30) => buildPacket(0x10, concatBytes([encodeUtf8('MQTT'), new Uint8Array([4, 2, (ka >> 8) & 255, ka & 255]), encodeUtf8(cid)]));
const buildSubscribe = (pid, topic) => buildPacket(0x82, concatBytes([new Uint8Array([(pid >> 8) & 255, pid & 255]), encodeUtf8(topic), new Uint8Array([0])]));
const buildPublish = (topic, text) => buildPacket(0x30, concatBytes([encodeUtf8(topic), enc.encode(String(text || ''))]));

export class MqttWsClient {
  constructor({ clientIdPrefix = 'ronda20', onConnect, onMessage, onDisconnect }) {
    this.clientIdPrefix = clientIdPrefix;
    this.onConnect = onConnect || (() => {});
    this.onMessage = onMessage || (() => {});
    this.onDisconnect = onDisconnect || (() => {});
    this.ws = null;
    this.brokerIdx = 0;
    this.connected = false;
    this.closed = true;
    this.packetId = 1;
    this.rxBuf = new Uint8Array(0);
    this.pingTimer = null;
    this.reconnectTimer = null;
    this.openTimeout = null;
  }

  connect() {
    this.closed = false;
    this.openNextBroker();
  }

  openNextBroker() {
    if (this.closed) return;
    this.cleanupSocket();
    let ws;
    try { ws = new WebSocket(BROKERS[this.brokerIdx % BROKERS.length], ['mqtt']); } catch { this.scheduleRetry(); return; }
    ws.binaryType = 'arraybuffer';
    this.ws = ws;
    this.rxBuf = new Uint8Array(0);

    this.openTimeout = setTimeout(() => {
      if (this.ws === ws && !this.connected) { try { ws.close(); } catch {} }
    }, 6500);

    ws.onopen = () => {
      if (this.ws !== ws || this.closed) return;
      const cid = `${this.clientIdPrefix}-${Math.random().toString(36).slice(2, 10)}`;
      try { ws.send(buildConnect(cid, 30)); } catch {}
    };
    ws.onmessage = ev => {
      if (this.ws === ws && !this.closed && ev.data instanceof ArrayBuffer) {
        this.handleBytes(new Uint8Array(ev.data));
      }
    };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      const was = this.connected;
      this.cleanupSocket();
      if (was) this.onDisconnect();
      if (!this.closed) {
        this.brokerIdx = (this.brokerIdx + 1) % BROKERS.length;
        this.scheduleRetry();
      }
    };
    ws.onerror = () => { if (this.ws === ws) { try { ws.close(); } catch {} } };
  }

  handleBytes(chunk) {
    this.rxBuf = concatBytes([this.rxBuf, chunk]);
    while (this.rxBuf.length >= 2) {
      const header = this.rxBuf[0];
      let mult = 1; let remLen = 0; let pos = 1; let done = false;
      while (pos < this.rxBuf.length && pos <= 4) {
        const b = this.rxBuf[pos++];
        remLen += (b & 0x7f) * mult;
        if ((b & 0x80) === 0) { done = true; break; }
        mult *= 128;
      }
      if (!done || this.rxBuf.length < pos + remLen) break;
      const body = this.rxBuf.slice(pos, pos + remLen);
      this.rxBuf = this.rxBuf.slice(pos + remLen);
      this.dispatchPacket(header, body);
    }
  }

  dispatchPacket(header, body) {
    const type = header >> 4;
    if (type === 2 && body.length >= 2 && body[1] === 0) {
      clearTimeout(this.openTimeout);
      this.connected = true;
      this.startPing();
      this.onConnect();
    } else if (type === 3 && body.length >= 2) {
      const tLen = (body[0] << 8) | body[1];
      if (body.length < 2 + tLen) return;
      const topic = dec.decode(body.slice(2, 2 + tLen));
      const qos = (header >> 1) & 0x03;
      const text = dec.decode(body.slice(2 + tLen + (qos > 0 ? 2 : 0)));
      this.onMessage(topic, text);
    }
  }

  subscribe(topic) {
    if (!this.connected || this.ws?.readyState !== 1) return false;
    this.packetId = (this.packetId % 65000) + 1;
    try { this.ws.send(buildSubscribe(this.packetId, topic)); return true; } catch { return false; }
  }

  publish(topic, obj) {
    if (!this.connected || this.ws?.readyState !== 1) return false;
    try {
      this.ws.send(buildPublish(topic, typeof obj === 'string' ? obj : JSON.stringify(obj)));
      return true;
    } catch { return false; }
  }

  startPing() {
    clearInterval(this.pingTimer);
    this.pingTimer = setInterval(() => {
      if (this.connected && this.ws?.readyState === 1) {
        try { this.ws.send(new Uint8Array([0xc0, 0x00])); } catch {}
      }
    }, 20000);
  }

  scheduleRetry() {
    clearTimeout(this.reconnectTimer);
    if (!this.closed) this.reconnectTimer = setTimeout(() => this.openNextBroker(), 1800);
  }

  cleanupSocket() {
    clearTimeout(this.openTimeout);
    clearInterval(this.pingTimer);
    this.connected = false;
    if (this.ws) {
      const s = this.ws;
      this.ws = null;
      try { s.onopen = s.onmessage = s.onclose = s.onerror = null; s.close(); } catch {}
    }
  }

  close() {
    this.closed = true;
    clearTimeout(this.reconnectTimer);
    if (this.ws?.readyState === 1) { try { this.ws.send(new Uint8Array([0xe0, 0x00])); } catch {} }
    this.cleanupSocket();
  }
}
