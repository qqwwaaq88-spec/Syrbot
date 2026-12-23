// Commands are registered per server, so each server can rename them from the dashboard.
import { storage } from './storage.js';

export const NAME_PATTERN = /^[-_\p{L}\p{N}]{1,32}$/u;

export const commandName = (guildId, original) =>
  storage.getSettings(guildId).commandNames?.[original] ?? original;

export function originalName(guildId, used) {
  const names = storage.getSettings(guildId).commandNames ?? {};
  return Object.keys(names).find((key) => names[key] === used) ?? used;
}

export const commandBody = (commands, guildId) =>
  [...commands.values()].map((c) => ({ ...c.data.toJSON(), name: commandName(guildId, c.data.name) }));

export const syncGuild = (client, guild) => guild.commands.set(commandBody(client.commands, guild.id));

/** Removes global commands (they would appear twice) and registers each server's set. */
export async function syncAll(client) {
  await client.application.commands.set([]);
  for (const guild of client.guilds.cache.values()) {
    await syncGuild(client, guild).catch((error) => console.warn(`[sync ${guild.id}] ${error.message}`));
  }
  console.log('Commands synced.');
}
