import { Events } from 'discord.js';
import { sendLog } from '../utils/modlog.js';

export default {
  name: Events.ChannelDelete,
  async execute(channel) {
    if (!channel.guild) return;
    await sendLog(channel.guild, 'log.channelDelete', [['field.channel', `#${channel.name}`]], 0xed4245);
  },
};
