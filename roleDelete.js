import { Events } from 'discord.js';
import { sendLog } from '../utils/modlog.js';

export default {
  name: Events.GuildRoleDelete,
  execute: (role) => sendLog(role.guild, 'log.roleDelete', [['field.details', role.name]], 0xed4245),
};
