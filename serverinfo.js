import { ChannelType, EmbedBuilder } from 'discord.js';
import { slash } from '../../utils/command.js';
import { fullDate } from '../../utils/format.js';

export default {
  data: slash('serverinfo'),

  async execute({ interaction, t, reply }) {
    const { guild } = interaction;
    const owner = await guild.fetchOwner();
    const count = (...types) => String(guild.channels.cache.filter((c) => types.includes(c.type)).size);
    const field = (key, value) => ({ name: t(key), value, inline: true });

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle(guild.name)
      .setThumbnail(guild.iconURL({ size: 512 }))
      .addFields(
        field('info.owner', `<@${owner.id}>`),
        field('info.members', String(guild.memberCount)),
        field('info.boost', t('info.boostValue', { tier: guild.premiumTier, count: guild.premiumSubscriptionCount ?? 0 })),
        field('info.text', count(ChannelType.GuildText, ChannelType.GuildAnnouncement)),
        field('info.voice', count(ChannelType.GuildVoice, ChannelType.GuildStageVoice)),
        field('info.serverCreated', fullDate(guild.createdTimestamp)),
      );
    return reply({ embeds: [embed] });
  },
};
