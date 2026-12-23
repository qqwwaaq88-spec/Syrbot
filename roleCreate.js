import { Events } from 'discord.js';
import { sendLog } from '../utils/modlog.js';

export default {
  name: Events.GuildRoleCreate,
  execute: (role) => sendLog(role.guild, 'log.roleCreate', [['field.details', role.name]], 0x57f287),
};
