import { Events } from 'discord.js';
import { sendLog, describeUser } from '../utils/modlog.js';

export default {
  name: Events.VoiceStateUpdate,
  async execute(before, after) {
    const member = after.member ?? before.member;
    if (!member || member.user.bot) return;
    const user = ['field.user', describeUser(member.user)];
    const room = (id) => `<#${id}>`;

    if (before.channelId !== after.channelId) {
      if (!before.channelId) {
        return sendLog(after.guild, 'log.voiceJoin', [user, ['field.channel', room(after.channelId)]], 0x57f287);
      }
      if (!after.channelId) {
        return sendLog(after.guild, 'log.voiceLeave', [user, ['field.channel', room(before.channelId)]], 0xed4245);
      }
      return sendLog(after.guild, 'log.voiceMove',
        [user, ['field.from', room(before.channelId)], ['field.to', room(after.channelId)]], 0x5865f2);
    }
    const changes = [];
    if (before.serverMute !== after.serverMute) changes.push(after.serverMute ? '🔇 server mute' : '🔊 server unmute');
    if (before.serverDeaf !== after.serverDeaf) changes.push(after.serverDeaf ? '🙉 server deafen' : '👂 server undeafen');
    if (changes.length) {
      await sendLog(after.guild, 'log.voiceState',
        [user, ['field.channel', room(after.channelId)], ['field.details', changes.join(', ')]], 0xfaa61a);
    }
  },
};
