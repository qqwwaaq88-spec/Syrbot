// Small persistent JSON store. Writes are synchronous and atomic (temp file + rename),
// which is safe for a single bot process. Do not run two processes on the same file.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

const dayKey = (daysAgo) => new Date(Date.now() - daysAgo * 86_400_000).toISOString().slice(0, 10);

export class Storage {
  #file;
  #data = null;

  constructor(file) {
    this.#file = path.resolve(file);
  }

  load() {
    if (this.#data) return this.#data;
    // A corrupted file throws here on purpose, so it is never silently overwritten.
    const raw = existsSync(this.#file) ? JSON.parse(readFileSync(this.#file, 'utf8')) : {};
    this.#data = { guilds: raw.guilds ?? {}, users: raw.users ?? {} };
    return this.#data;
  }

  #save() {
    mkdirSync(path.dirname(this.#file), { recursive: true });
    const tmp = `${this.#file}.tmp`;
    writeFileSync(tmp, JSON.stringify(this.#data, null, 2));
    renameSync(tmp, this.#file);
  }

  #guild(guildId) {
    const { guilds } = this.load();
    return (guilds[guildId] ??= { settings: {}, warnings: {}, locks: {} });
  }

  getSettings(guildId) {
    return this.load().guilds[guildId]?.settings ?? {};
  }

  /** Set a setting; pass null to remove it. */
  setSetting(guildId, key, value) {
    const { settings } = this.#guild(guildId);
    if (value === null) delete settings[key];
    else settings[key] = value;
    this.#save();
  }

  #saveTimer = null;

  /** Mutable per-guild data. Call save() or saveLater() after changing it. */
  guildData(guildId) {
    return this.#guild(guildId);
  }

  save() {
    this.#save();
  }

  saveLater() {
    this.#saveTimer ??= setTimeout(() => {
      this.#saveTimer = null;
      this.#save();
    }, 30_000).unref();
  }

  /** Daily counters. `lazy` batches disk writes for frequent events such as messages. */
  bumpStat(guildId, key, { lazy = false } = {}) {
    const stats = (this.#guild(guildId).stats ??= {});
    const day = (stats[dayKey(0)] ??= {});
    day[key] = (day[key] ?? 0) + 1;
    for (const old of Object.keys(stats).sort().slice(0, -30)) delete stats[old]; // keep 30 days
    if (!lazy) return this.#save();
    this.saveLater();
  }

  /** The last `count` days, oldest first. */
  getStats(guildId, count = 7) {
    const stats = this.load().guilds[guildId]?.stats ?? {};
    return Array.from({ length: count }, (_, i) =>
      ({ joins: 0, leaves: 0, messages: 0, ...stats[dayKey(count - 1 - i)] }));
  }

  getUserLanguage(userId) {
    return this.load().users[userId]?.language;
  }

  setUserLanguage(userId, language) {
    const { users } = this.load();
    if (language === null) delete users[userId];
    else users[userId] = { language };
    this.#save();
  }

  addWarning(guildId, userId, { reason, moderatorId }) {
    const list = (this.#guild(guildId).warnings[userId] ??= []);
    const warning = { id: randomUUID().slice(0, 8), reason, moderatorId, createdAt: Date.now() };
    list.push(warning);
    this.#save();
    return { warning, total: list.length };
  }

  getWarnings(guildId, userId) {
    return [...(this.load().guilds[guildId]?.warnings[userId] ?? [])];
  }

  clearWarnings(guildId, userId) {
    const count = this.getWarnings(guildId, userId).length;
    if (count) {
      delete this.#guild(guildId).warnings[userId];
      this.#save();
    }
    return count;
  }

  getLock(guildId, channelId) {
    return this.load().guilds[guildId]?.locks[channelId];
  }

  setLock(guildId, channelId, snapshot) {
    const { locks } = this.#guild(guildId);
    if (snapshot === null) delete locks[channelId];
    else locks[channelId] = snapshot;
    this.#save();
  }
}

export const storage = new Storage(process.env.DATA_FILE || './data/store.json');
