import { PermissionFlagsBits as P } from 'discord.js';
import { slash, userOption } from '../../utils/command.js';
import { bi } from '../../utils/i18n.js';
import { sendLog, describeUser } from '../../utils/modlog.js';

const MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000 - 60_000; // one minute of safety margin

export default {
  data: slash('clear', P.ManageMessages)
    .addIntegerOption((o) =>
      o.setName('amount').setDescription(bi('opt.amount')).setMinValue(1).setMaxValue(100).setRequired(true))
    .addUserOption(userOption(false)),
  userPermissions: [P.ManageMessages],
  botPermissions: [P.ViewChannel, P.ManageMessages, P.ReadMessageHistory],

  async execute({ interaction, t, reply }) {
    const amount = interaction.options.getInteger('amount', true);
    const user = interaction.options.getUser('user');
    const { channel } = interaction;

    // With a user filter, search the last 100 messages and take the newest matches.
    const fetched = await channel.messages.fetch({ limit: user ? 100 : amount });
    const selected = [...fetched.values()]
      .filter((m) => !m.pinned && Date.now() - m.createdTimestamp < MAX_AGE_MS)
      .filter((m) => !user || m.author.id === user.id)
      .sort((a, b) => b.createdTimestamp - a.createdTimestamp)
      .slice(0, amount);
    if (!selected.length) return reply(t('mod.nothingToDelete'));

    const deleted = await channel.bulkDelete(selected, true);
    await sendLog(interaction.guild, 'log.clear', [
      ['field.moderator', describeUser(interaction.user)],
      ['field.channel', `<#${channel.id}>`],
      ['field.user', user ? describeUser(user) : null],
      ['field.details', deleted.size],
    ]);
    return reply(t('mod.deleted', { count: deleted.size }));
  },
};
