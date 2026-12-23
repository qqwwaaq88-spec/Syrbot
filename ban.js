import { PermissionFlagsBits as P, RESTJSONErrorCodes } from 'discord.js';
import { slash, userOption, reasonOption } from '../../utils/command.js';
import { bi } from '../../utils/i18n.js';
import { resolveTarget } from '../../utils/permissions.js';
import { auditReason, notifyUser } from '../../utils/moderation.js';
import { sendLog, describeUser } from '../../utils/modlog.js';

export default {
  data: slash('ban', P.BanMembers)
    .addUserOption(userOption())
    .addStringOption(reasonOption())
    .addIntegerOption((o) =>
      o.setName('delete_days').setDescription(bi('opt.deleteDays')).setMinValue(0).setMaxValue(7)),
  userPermissions: [P.BanMembers],
  botPermissions: [P.BanMembers],

  async execute({ interaction, t, reply }) {
    const user = interaction.options.getUser('user', true);
    const reason = interaction.options.getString('reason');
    const days = interaction.options.getInteger('delete_days') ?? 0;
    const { target, error } = await resolveTarget(interaction, user.id); // also works for non-members
    if (error) return reply(t(error));
    if (target && !target.bannable) return reply(t('error.cannotModerate'));

    try {
      await interaction.guild.bans.fetch({ user: user.id, force: true });
      return reply(t('mod.alreadyBanned'));
    } catch (failure) {
      if (failure.code !== RESTJSONErrorCodes.UnknownBan) throw failure;
    }

    const dm = target ? await notifyUser(user, interaction.guild, 'action.ban', reason) : null;
    try {
      await interaction.guild.bans.create(user.id, {
        reason: auditReason(interaction, reason),
        deleteMessageSeconds: days * 86_400,
      });
    } catch (failure) {
      await dm?.delete().catch(() => {});
      throw failure;
    }
    await sendLog(interaction.guild, 'log.ban', [
      ['field.user', describeUser(user)],
      ['field.moderator', describeUser(interaction.user)],
      ['field.reason', reason ?? '-'],
      ['field.details', `delete_days: ${days}`],
    ], 0xed4245);
    return reply(t('mod.banned', { user: `<@${user.id}>` }));
  },
};
