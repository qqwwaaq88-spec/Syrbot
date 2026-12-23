import { Events } from 'discord.js';
import { sendLog } from '../utils/modlog.js';

export default {
  name: Events.GuildRoleUpdate,
  async execute(before, after) {
    const changes = [];
    if (before.name !== after.name) changes.push(`name: ${before.name} → ${after.name}`);
    if (before.hexColor !== after.hexColor) changes.push(`color: ${before.hexColor} → ${after.hexColor}`);
    if (before.hoist !== after.hoist) changes.push(`hoist: ${after.hoist}`);
    if (before.mentionable !== after.mentionable) changes.push(`mentionable: ${after.mentionable}`);
    const added = after.permissions.toArray().filter((p) => !before.permissions.has(p, false));
    const removed = before.permissions.toArray().filter((p) => !after.permissions.has(p, false));
    if (added.length) changes.push(`+ ${added.join(', ')}`);
    if (removed.length) changes.push(`- ${removed.join(', ')}`);
    if (!changes.length) return;
    await sendLog(after.guild, 'log.roleUpdate', [
      ['field.details', `<@&${after.id}>\n${changes.join('\n')}`],
    ], 0xfaa61a);
  },
};
