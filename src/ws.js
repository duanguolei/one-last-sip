import { createHash } from "node:crypto";

// Minimal RFC 6455 WebSocket server (text frames) so the prototype has
// zero npm dependencies. Handles the subset Twilio Conversation Relay
// needs: text messages, ping/pong, close, fragmented frames.
const GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

export function acceptKey(key) {
  return createHash("sha1").update(key + GUID).digest("base64");
}

export function encodeFrame(text) {
  const payload = Buffer.from(text, "utf8");
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.from([0x81, len]);
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81; header[1] = 126; header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81; header[1] = 127; header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

export class FrameParser {
  constructor() { this.buffer = Buffer.alloc(0); this.fragments = []; }
  push(chunk) {
    this.buffer = Buffer.concat([this.buffer, chunk]);
    const messages = [];
    for (;;) {
      if (this.buffer.length < 2) break;
      const b0 = this.buffer[0], b1 = this.buffer[1];
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let len = b1 & 0x7f;
      let offset = 2;
      if (len === 126) { if (this.buffer.length < 4) break; len = this.buffer.readUInt16BE(2); offset = 4; }
      else if (len === 127) { if (this.buffer.length < 10) break; len = Number(this.buffer.readBigUInt64BE(2)); offset = 10; }
      const maskLen = masked ? 4 : 0;
      if (this.buffer.length < offset + maskLen + len) break;
      let payload = this.buffer.subarray(offset + maskLen, offset + maskLen + len);
      if (masked) {
        const mask = this.buffer.subarray(offset, offset + 4);
        payload = Buffer.from(payload.map((byte, i) => byte ^ mask[i % 4]));
      }
      this.buffer = this.buffer.subarray(offset + maskLen + len);
      if (opcode === 0x8) messages.push({ type: "close" });
      else if (opcode === 0x9) messages.push({ type: "ping", payload });
      else if (opcode === 0x1 || opcode === 0x0) {
        this.fragments.push(payload);
        if (fin) {
          messages.push({ type: "text", data: Buffer.concat(this.fragments).toString("utf8") });
          this.fragments = [];
        }
      }
    }
    return messages;
  }
}

export function upgradeToWebSocket(req, socket, onMessage, onClose) {
  const key = req.headers["sec-websocket-key"];
  if (!key) { socket.destroy(); return null; }
  socket.write(
    "HTTP/1.1 101 Switching Protocols\r\n" +
    "Upgrade: websocket\r\nConnection: Upgrade\r\n" +
    `Sec-WebSocket-Accept: ${acceptKey(key)}\r\n\r\n`
  );
  const parser = new FrameParser();
  const send = (obj) => socket.write(encodeFrame(typeof obj === "string" ? obj : JSON.stringify(obj)));
  socket.on("data", (chunk) => {
    for (const msg of parser.push(chunk)) {
      if (msg.type === "text") onMessage(msg.data, send);
      else if (msg.type === "ping") socket.write(Buffer.from([0x8a, 0x00]));
      else if (msg.type === "close") { socket.end(); onClose?.(); }
    }
  });
  socket.on("close", () => onClose?.());
  socket.on("error", () => onClose?.());
  return send;
}
