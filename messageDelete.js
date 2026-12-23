import { Events } from 'discord.js';
import { resolveLanguage, t } from '../utils/i18n.js';
import { sendLog, describeUser, logChannelId } from '../utils/modlog.js';

export default {
  name: Events.MessageDelete,
  async execute(message) {
    if (!message.guild || message.author?.bot) return;
    if (!logChannelId(message.guild.id, 'messages')) return;

    const lang = resolveLanguage(null, message.guild.id);
    // Messages sent before the bot started are partial: author and content are unknown.
    await sendLog(message.guild, 'log.messageDelete', [
      ['field.user', message.author ? describeUser(message.author) : t(lang, 'log.unknown')],
      ['field.channel', `<#${message.channelId}>`],
      ['field.content', message.content || t(lang, 'log.noContent')],
      ['field.attachments', message.attachments?.map((file) => file.name).join(', ')],
    ], 0xed4245);
  },
};
