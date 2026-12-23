import { Events } from 'discord.js';
import { syncGuild } from '../utils/commandSync.js';

export default {
  name: Events.GuildCreate,
  execute: (guild) => syncGuild(guild.client, guild),
};
