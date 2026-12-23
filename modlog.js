import { EmbedBuilder } from 'discord.js';
import { storage } from './storage.js';
import { resolveLanguage, t } from './i18n.js';
import { truncate } from './format.js';

export const LOG_TYPES = ['messages', 'voice', 'channels', 'members', 'moderation'];

export function logType(titleKey) {
  const key = titleKey.replace('log.', '');
  if (key.startsWith('message')) return 'messages';
  if (key.startsWith('voice')) return 'voice';
  if (key.startsWith('channel') || key.startsWith('role')) return 'channels';
  if (key.startsWith('member')) return 'members';
  return 'moderation';
}

/** The channel for a log type, falling back to the general log channel. */
export function logChannelId(guildId, type) {
  const { logChannels, logChannelId: general } = storage.getSettings(guildId);
  return logChannels?.[type] ?? general;
}

/**
 * Sends an embed to the log channel of its type, in the server's language.
 * `fields` is [[labelKey, value], ...]. Never throws: logging must not break an action.
 */
export async function sendLog(guild, titleKey, fields, color = 0x5865f2) {
  try {
    const channelId = logChannelId(guild.id, logType(titleKey));
    if (!channelId) return;
    const channel = await guild.channels.fetch(channelId);
    const lang = resolveLanguage(null, guild.id);
    const embed = new EmbedBuilder()
      .setColor(color)
      .setTitle(t(lang, titleKey))
      .addFields(
        fields
          .filter(([, value]) => value !== undefined && value !== null && value !== '')
          .map(([key, value]) => ({ name: t(lang, key), value: truncate(String(value), 1024) })),
      )
      .setTimestamp();
    await channel.send({ embeds: [embed], allowedMentions: { parse: [] } });
  } catch (error) {
    console.warn(`[modlog ${guild.id}] ${error.message}`);
  }
}

export const describeUser = (user) => `<@${user.id}> (${user.tag ?? user.username}, \`${user.id}\`)`;
