import { Events } from 'discord.js';
import { storage } from '../utils/storage.js';
import { sendLog } from '../utils/modlog.js';

export default {
  name: Events.ChannelCreate,
  async execute(channel) {
    const { prisonRoleId, prisonChannelId } = storage.getSettings(channel.guild.id);
    // New channels must be hidden from prisoners too.
    if (prisonRoleId && channel.id !== prisonChannelId && channel.permissionOverwrites) {
      await channel.permissionOverwrites.edit(prisonRoleId, { ViewChannel: false }).catch(() => {});
    }
    await sendLog(channel.guild, 'log.channelCreate', [
      ['field.channel', `<#${channel.id}> (${channel.name})`],
    ], 0x57f287);
  },
};
