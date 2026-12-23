import { EmbedBuilder, PermissionFlagsBits as P } from 'discord.js';
import { slash, userOption } from '../../utils/command.js';
import { bi } from '../../utils/i18n.js';
import { fullDate, truncate } from '../../utils/format.js';

const PAGE_SIZE = 8; // 8 x ~480 characters stays under the 4096 description limit

export default {
  data: slash('warnings', P.ModerateMembers)
    .addUserOption(userOption())
    .addIntegerOption((o) => o.setName('page').setDescription(bi('opt.page')).setMinValue(1)),
  userPermissions: [P.ModerateMembers],

  async execute({ interaction, t, reply, storage }) {
    const user = interaction.options.getUser('user', true);
    const warnings = storage.getWarnings(interaction.guildId, user.id);
    if (!warnings.length) return reply(t('mod.noWarnings', { user: `<@${user.id}>` }));

    const pages = Math.ceil(warnings.length / PAGE_SIZE);
    const page = Math.min(interaction.options.getInteger('page') ?? 1, pages);
    const start = (page - 1) * PAGE_SIZE;
    const lines = warnings
      .map((warning, index) => ({ ...warning, number: index + 1 }))
      .reverse() // newest first
      .slice(start, start + PAGE_SIZE)
      .map((w) => t('mod.warningLine', {
        number: w.number,
        id: w.id,
        date: fullDate(w.createdAt),
        moderator: `<@${w.moderatorId}>`,
        reason: truncate(w.reason, 400),
      }));

    const embed = new EmbedBuilder()
      .setColor(0xfaa61a)
      .setTitle(t('mod.warningsTitle', { user: user.username }))
      .setDescription(truncate(lines.join('\n\n'), 4096))
      .setFooter({ text: t('mod.pageFooter', { page, pages, total: warnings.length }) });
    return reply({ embeds: [embed] });
  },
};
