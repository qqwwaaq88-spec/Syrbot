import { EmbedBuilder } from 'discord.js';
import { slash, userOption } from '../../utils/command.js';
import { fetchMember } from '../../utils/permissions.js';
import { fullDate, relativeDate, truncate } from '../../utils/format.js';

export default {
  data: slash('userinfo').addUserOption(userOption(false)),

  async execute({ interaction, t, reply, storage }) {
    const user = interaction.options.getUser('user') ?? interaction.user;
    const member = await fetchMember(interaction.guild, user.id);
    const stamp = (ms) => `${fullDate(ms)} (${relativeDate(ms)})`;
    const roles = member
      ? [...member.roles.cache.values()]
        .filter((role) => role.id !== interaction.guildId)
        .sort((a, b) => b.comparePositionTo(a))
      : [];

    const embed = new EmbedBuilder()
      .setColor(member?.displayColor || 0x5865f2)
      .setTitle(user.tag)
      .setThumbnail(user.displayAvatarURL({ size: 512 }))
      .addFields(
        { name: t('info.id'), value: `\`${user.id}\`` },
        { name: t('info.created'), value: stamp(user.createdTimestamp) },
        { name: t('info.joined'), value: member?.joinedTimestamp ? stamp(member.joinedTimestamp) : t('info.notInServer') },
        {
          name: t('info.roles', { count: roles.length }),
          value: truncate(roles.map((role) => `<@&${role.id}>`).join(' ') || t('info.none'), 1024),
        },
        { name: t('info.warnings'), value: String(storage.getWarnings(interaction.guildId, user.id).length) },
      );
    return reply({ embeds: [embed] });
  },
};
