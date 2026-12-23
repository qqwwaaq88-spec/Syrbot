// Welcome/goodbye images uploaded from the dashboard, stored next to the data file.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const MAX_IMAGE = 8 * 1024 * 1024;
export const IMAGE_TYPES = { png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' };

const dir = () => path.resolve(path.dirname(process.env.DATA_FILE || './data/store.json'), 'uploads');

/** Detects the type from the file's first bytes, never from its name. */
export function imageType(buffer) {
  if (buffer.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return 'png';
  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
  if (buffer.subarray(0, 4).toString('latin1') === 'GIF8') return 'gif';
  if (buffer.subarray(0, 4).toString('latin1') === 'RIFF' && buffer.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp';
  return null;
}

export function saveImage(guildId, kind, buffer) {
  const type = imageType(buffer);
  if (!type || buffer.length > MAX_IMAGE) return null;
  mkdirSync(dir(), { recursive: true });
  const name = `${guildId}-${kind}.${type}`;
  writeFileSync(path.join(dir(), name), buffer);
  return name;
}

export function readImage(name) {
  if (!name || !/^\d+-(welcome|goodbye)\.(png|jpg|gif|webp)$/.test(name)) return null;
  const file = path.join(dir(), name);
  return existsSync(file) ? { data: readFileSync(file), type: name.split('.').pop() } : null;
}

export function removeImage(name) {
  if (readImage(name)) rmSync(path.join(dir(), name));
}
