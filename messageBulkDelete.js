import { Events } from 'discord.js';
import { sendLog } from '../utils/modlog.js';

export default {
  name: Events.MessageBulkDelete,
  async execute(messages, channel) {
    await sendLog(channel.guild, 'log.messageBulk', [
      ['field.channel', `<#${channel.id}>`], ['field.details', messages.size],
    ], 0xed4245);
  },
};
