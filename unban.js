import { PermissionFlagsBits as P, RESTJSONErrorCodes } from 'discord.js';
import { slash, reasonOption } from '../../utils/command.js';
import { bi } from '../../utils/i18n.js';
import { auditReason } from '../../utils/moderation.js';
import { sendLog, describeUser } from '../../utils/modlog.js';

export default {
  data: slash('unban', P.BanMembers)
    .addStringOption((o) => o.setName('user_id').setDescription(bi('opt.userId')).setRequired(true))
    .addStringOption(reasonOption()),
  userPermissions: [P.BanMembers],
  botPermissions: [P.BanMembers],

  async execute({ interaction, t, reply }) {
    const userId = interaction.options.getString('user_id', true).trim();
    const reason = interaction.options.getString('reason');
    if (!/^\d{17,20}$/.test(userId)) return reply(t('mod.badId'));

    let ban;
    try {
      ban = await interaction.guild.bans.fetch({ user: userId, force: true });
    } catch (failure) {
      if ([RESTJSONErrorCodes.UnknownBan, RESTJSONErrorCodes.UnknownUser].includes(failure.code)) {
        return reply(t('mod.notBanned'));
      }
      throw failure;
    }

    await interaction.guild.bans.remove(userId, auditReason(interaction, reason));
    await sendLog(interaction.guild, 'log.unban', [
      ['field.user', describeUser(ban.user)],
      ['field.moderator', describeUser(interaction.user)],
      ['field.reason', reason ?? '-'],
    ], 0x57f287);
    return reply(t('mod.unbanned', { user: `<@${userId}>` }));
  },
};
