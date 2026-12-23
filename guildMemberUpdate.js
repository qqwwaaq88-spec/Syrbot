import { Events } from 'discord.js';
import { sendLog, describeUser } from '../utils/modlog.js';

export default {
  name: Events.GuildMemberUpdate,
  async execute(before, after) {
    if (before.partial) return; // the old state is unknown
    const changes = [];
    if (before.nickname !== after.nickname) changes.push(`nickname: ${before.nickname ?? '-'} → ${after.nickname ?? '-'}`);
    const added = after.roles.cache.filter((r) => !before.roles.cache.has(r.id)).map((r) => `<@&${r.id}>`);
    const removed = before.roles.cache.filter((r) => !after.roles.cache.has(r.id)).map((r) => `<@&${r.id}>`);
    if (added.length) changes.push(`+ ${added.join(' ')}`);
    if (removed.length) changes.push(`- ${removed.join(' ')}`);
    if (!changes.length) return;
    await sendLog(after.guild, 'log.memberUpdate', [
      ['field.user', describeUser(after.user)], ['field.details', changes.join('\n')],
    ]);
  },
};
