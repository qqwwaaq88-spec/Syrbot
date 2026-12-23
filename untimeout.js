import { PermissionFlagsBits as P } from 'discord.js';
import { slash, userOption, reasonOption } from '../../utils/command.js';
import { resolveTarget } from '../../utils/permissions.js';
import { auditReason } from '../../utils/moderation.js';
import { sendLog, describeUser } from '../../utils/modlog.js';

export default {
  data: slash('untimeout', P.ModerateMembers).addUserOption(userOption()).addStringOption(reasonOption()),
  userPermissions: [P.ModerateMembers],
  botPermissions: [P.ModerateMembers],

  async execute({ interaction, t, reply }) {
    const user = interaction.options.getUser('user', true);
    const reason = interaction.options.getString('reason');
    const { target, error } = await resolveTarget(interaction, user.id);
    if (error) return reply(t(error));
    if (!target) return reply(t('error.notMember'));
    if (!target.isCommunicationDisabled()) return reply(t('mod.notTimedOut'));
    if (!target.moderatable) return reply(t('error.cannotModerate'));

    await target.timeout(null, auditReason(interaction, reason));
    await sendLog(interaction.guild, 'log.untimeout', [
      ['field.user', describeUser(user)],
      ['field.moderator', describeUser(interaction.user)],
      ['field.reason', reason ?? '-'],
    ], 0x57f287);
    return reply(t('mod.untimedOut', { user: `<@${user.id}>` }));
  },
};
