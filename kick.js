import { PermissionFlagsBits as P } from 'discord.js';
import { slash, userOption, reasonOption } from '../../utils/command.js';
import { resolveTarget } from '../../utils/permissions.js';
import { auditReason, notifyUser } from '../../utils/moderation.js';
import { sendLog, describeUser } from '../../utils/modlog.js';

export default {
  data: slash('kick', P.KickMembers).addUserOption(userOption()).addStringOption(reasonOption()),
  userPermissions: [P.KickMembers],
  botPermissions: [P.KickMembers],

  async execute({ interaction, t, reply }) {
    const user = interaction.options.getUser('user', true);
    const reason = interaction.options.getString('reason');
    const { target, error } = await resolveTarget(interaction, user.id);
    if (error) return reply(t(error));
    if (!target) return reply(t('error.notMember'));
    if (!target.kickable) return reply(t('error.cannotModerate'));

    const dm = await notifyUser(user, interaction.guild, 'action.kick', reason); // DM before removal
    try {
      await target.kick(auditReason(interaction, reason));
    } catch (failure) {
      await dm?.delete().catch(() => {});
      throw failure;
    }
    await sendLog(interaction.guild, 'log.kick', [
      ['field.user', describeUser(user)],
      ['field.moderator', describeUser(interaction.user)],
      ['field.reason', reason ?? '-'],
    ], 0xfaa61a);
    return reply(t('mod.kicked', { user: `<@${user.id}>` }));
  },
};
