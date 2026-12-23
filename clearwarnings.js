import { PermissionFlagsBits as P } from 'discord.js';
import { slash, userOption } from '../../utils/command.js';
import { resolveTarget } from '../../utils/permissions.js';
import { sendLog, describeUser } from '../../utils/modlog.js';

export default {
  data: slash('clearwarnings', P.ModerateMembers).addUserOption(userOption()),
  userPermissions: [P.ModerateMembers],

  async execute({ interaction, t, reply, storage }) {
    const user = interaction.options.getUser('user', true);
    const { error } = await resolveTarget(interaction, user.id);
    if (error) return reply(t(error));

    const count = storage.clearWarnings(interaction.guildId, user.id);
    if (!count) return reply(t('mod.noWarnings', { user: `<@${user.id}>` }));
    await sendLog(interaction.guild, 'log.clearwarnings', [
      ['field.user', describeUser(user)],
      ['field.moderator', describeUser(interaction.user)],
      ['field.details', count],
    ], 0x57f287);
    return reply(t('mod.cleared', { count, user: `<@${user.id}>` }));
  },
};
