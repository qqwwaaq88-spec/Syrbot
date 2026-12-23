import { PermissionFlagsBits as P } from 'discord.js';
import { slash, userOption, reasonOption } from '../../utils/command.js';
import { bi } from '../../utils/i18n.js';
import { parseDuration, fullDate } from '../../utils/format.js';
import { resolveTarget } from '../../utils/permissions.js';
import { auditReason, notifyUser } from '../../utils/moderation.js';
import { sendLog, describeUser } from '../../utils/modlog.js';

export default {
  data: slash('timeout', P.ModerateMembers)
    .addUserOption(userOption())
    .addStringOption((o) => o.setName('duration').setDescription(bi('opt.duration')).setRequired(true))
    .addStringOption(reasonOption()),
  userPermissions: [P.ModerateMembers],
  botPermissions: [P.ModerateMembers],

  async execute({ interaction, t, reply }) {
    const user = interaction.options.getUser('user', true);
    const input = interaction.options.getString('duration', true);
    const reason = interaction.options.getString('reason');
    const duration = parseDuration(input);
    if (!duration) return reply(t('mod.badDuration'));

    const { target, error } = await resolveTarget(interaction, user.id);
    if (error) return reply(t(error));
    if (!target) return reply(t('error.notMember'));
    if (!target.moderatable) return reply(t('error.cannotModerate'));

    await target.timeout(duration, auditReason(interaction, reason));
    await notifyUser(user, interaction.guild, 'action.timeout', reason);
    const until = fullDate(Date.now() + duration);
    await sendLog(interaction.guild, 'log.timeout', [
      ['field.user', describeUser(user)],
      ['field.moderator', describeUser(interaction.user)],
      ['field.reason', reason ?? '-'],
      ['field.details', `${input} → ${until}`],
    ], 0xfaa61a);
    return reply(t('mod.timedOut', { user: `<@${user.id}>`, until }));
  },
};
