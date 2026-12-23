import { Events } from 'discord.js';
import { storage } from '../utils/storage.js';
import { sendStyled } from '../utils/welcome.js';
import { sendLog, describeUser } from '../utils/modlog.js';

export default {
  name: Events.GuildMemberRemove,
  async execute(member) {
    const { guild } = member;
    if (member.id === guild.client.user.id) return;
    storage.bumpStat(guild.id, 'leaves');
    const { goodbyeChannelId } = storage.getSettings(guild.id);

    if (goodbyeChannelId) {
      try {
        const channel = await guild.channels.fetch(goodbyeChannelId);
        await sendStyled(channel, member, 'goodbye');
      } catch (error) {
        console.warn(`[goodbye ${guild.id}] ${error.message}`);
      }
    }

    await sendLog(guild, 'log.memberLeave', [['field.user', describeUser(member.user)]], 0xed4245);
  },
};
