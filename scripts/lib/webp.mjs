import crypto from 'node:crypto';
import fs from 'node:fs';

function readUInt24LE(buffer, offset) {
  return buffer[offset] | (buffer[offset + 1] << 8) | (buffer[offset + 2] << 16);
}

export function parseWebpBuffer(buffer, label = 'WebP buffer') {
  if (!Buffer.isBuffer(buffer) || buffer.length < 20) {
    throw new Error(`${label}: file is too small to be a valid WebP image`);
  }

  if (buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WEBP') {
    throw new Error(`${label}: missing RIFF...WEBP header (not a genuine WebP binary)`);
  }

  const riffPayloadSize = buffer.readUInt32LE(4);
  const riffEnd = riffPayloadSize + 8;
  if (riffPayloadSize < 12 || riffEnd > buffer.length) {
    throw new Error(`${label}: truncated or invalid RIFF payload size`);
  }

  let offset = 12;
  while (offset + 8 <= riffEnd) {
    const chunkId = buffer.toString('ascii', offset, offset + 4);
    const chunkSize = buffer.readUInt32LE(offset + 4);
    const payloadOffset = offset + 8;

    if (payloadOffset + chunkSize > riffEnd) {
      throw new Error(`${label}: truncated '${chunkId}' chunk`);
    }

    if (chunkId === 'VP8X') {
      if (chunkSize < 10) {
        throw new Error(`${label}: invalid VP8X chunk length`);
      }
      const width = readUInt24LE(buffer, payloadOffset + 4) + 1;
      const height = readUInt24LE(buffer, payloadOffset + 7) + 1;
      return { format: 'VP8X', width, height };
    }

    if (chunkId === 'VP8 ') {
      if (chunkSize < 10) {
        throw new Error(`${label}: invalid VP8 chunk length`);
      }
      const isKeyframe = (buffer[payloadOffset] & 0x01) === 0;
      const hasStartCode =
        buffer[payloadOffset + 3] === 0x9d &&
        buffer[payloadOffset + 4] === 0x01 &&
        buffer[payloadOffset + 5] === 0x2a;
      if (!isKeyframe || !hasStartCode) {
        throw new Error(`${label}: invalid VP8 keyframe header`);
      }
      const width = buffer.readUInt16LE(payloadOffset + 6) & 0x3fff;
      const height = buffer.readUInt16LE(payloadOffset + 8) & 0x3fff;
      return { format: 'VP8', width, height };
    }

    if (chunkId === 'VP8L') {
      if (chunkSize < 5 || buffer[payloadOffset] !== 0x2f) {
        throw new Error(`${label}: invalid VP8L lossless header`);
      }
      const packed = buffer.readUInt32LE(payloadOffset + 1);
      const width = (packed & 0x3fff) + 1;
      const height = ((packed >> 14) & 0x3fff) + 1;
      return { format: 'VP8L', width, height };
    }

    // RIFF chunks are padded to even byte boundaries.
    offset = payloadOffset + chunkSize + (chunkSize & 1);
  }

  throw new Error(`${label}: missing VP8/VP8L/VP8X image header chunk`);
}

export function inspectWebpFile(filePath) {
  const buffer = fs.readFileSync(filePath);
  const { format, width, height } = parseWebpBuffer(buffer, filePath);
  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
  return {
    filePath,
    bytes: buffer.length,
    format,
    width,
    height,
    sha256,
  };
}
