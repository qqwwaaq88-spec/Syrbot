import { Events } from 'discord.js';
import { resolveLanguage, t } from '../utils/i18n.js';
import { sendLog, describeUser, logChannelId } from '../utils/modlog.js';
import { checkMessage } from '../utils/protection.js';

export default {
  name: Events.MessageUpdate,
  async execute(before, after) {
    if (!after.guild || after.partial || after.author.bot || !after.editedTimestamp) return;
    if (!before.partial && before.content === after.content) return; // link previews and pins
    // Editing a link or a blocked word into an old message must not bypass protection.
    if (after.member && await checkMessage(after, { edited: true })) return;
    if (!logChannelId(after.guild.id, 'messages')) return;
    const unknown = t(resolveLanguage(null, after.guild.id), 'log.unknown');
    await sendLog(after.guild, 'log.messageEdit', [
      ['field.user', describeUser(after.author)],
      ['field.channel', `<#${after.channelId}> — ${after.url}`],
      ['field.before', before.partial ? unknown : before.content || '-'],
      ['field.after', after.content || '-'],
    ], 0xfaa61a);
  },
};
