import { Events } from 'discord.js';
import { sendLog } from '../utils/modlog.js';

const permissions = (channel) => [...(channel.permissionOverwrites?.cache.values() ?? [])]
  .map((o) => `${o.id}:${o.allow.bitfield}:${o.deny.bitfield}`).sort().join();

export default {
  name: Events.ChannelUpdate,
  async execute(before, after) {
    if (!after.guild) return;
    const changes = [
      ['name', before.name, after.name], ['topic', before.topic, after.topic],
      ['category', before.parent?.name, after.parent?.name], ['slowmode', before.rateLimitPerUser, after.rateLimitPerUser],
      ['nsfw', before.nsfw, after.nsfw], ['user limit', before.userLimit, after.userLimit],
      ['bitrate', before.bitrate, after.bitrate],
    ].filter(([, a, b]) => (a ?? '') !== (b ?? '')).map(([name, a, b]) => `${name}: ${a ?? '-'} → ${b ?? '-'}`);
    if (permissions(before) !== permissions(after)) changes.push('🔑 permissions');
    if (!changes.length) return; // position changes are noise
    await sendLog(after.guild, 'log.channelUpdate', [
      ['field.channel', `<#${after.id}>`], ['field.details', changes.join('\n')],
    ], 0xfaa61a);
  },
};
