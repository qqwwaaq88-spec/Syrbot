import { PermissionFlagsBits as P } from 'discord.js';
import { slash, userOption, reasonOption } from '../../utils/command.js';
import { resolveTarget } from '../../utils/permissions.js';
import { notifyUser } from '../../utils/moderation.js';
import { sendLog, describeUser } from '../../utils/modlog.js';

export default {
  data: slash('warn', P.ModerateMembers).addUserOption(userOption()).addStringOption(reasonOption(true)),
  userPermissions: [P.ModerateMembers],

  async execute({ interaction, t, reply, storage }) {
    const user = interaction.options.getUser('user', true);
    const reason = interaction.options.getString('reason', true);
    if (user.bot) return reply(t('mod.noBotWarn'));
    const { target, error } = await resolveTarget(interaction, user.id);
    if (error) return reply(t(error));
    if (!target) return reply(t('error.notMember'));

    const { warning, total } = storage.addWarning(interaction.guildId, user.id, {
      reason,
      moderatorId: interaction.user.id,
    });
    await notifyUser(user, interaction.guild, 'action.warn', reason);
    await sendLog(interaction.guild, 'log.warn', [
      ['field.user', describeUser(user)],
      ['field.moderator', describeUser(interaction.user)],
      ['field.reason', reason],
      ['field.details', `ID: ${warning.id} | total: ${total}`],
    ], 0xfaa61a);
    return reply(t('mod.warned', { user: `<@${user.id}>`, total }));
  },
};
