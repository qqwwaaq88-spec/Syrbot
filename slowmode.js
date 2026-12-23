import { ChannelType, PermissionFlagsBits as P } from 'discord.js';
import { slash } from '../../utils/command.js';
import { bi } from '../../utils/i18n.js';
import { missingPermissions, permissionNames } from '../../utils/permissions.js';
import { auditReason } from '../../utils/moderation.js';
import { sendLog, describeUser } from '../../utils/modlog.js';

const REQUIRED = [P.ViewChannel, P.ManageChannels];

export default {
  data: slash('slowmode', P.ManageChannels)
    .addIntegerOption((o) =>
      o.setName('seconds').setDescription(bi('opt.seconds')).setMinValue(0).setMaxValue(21600).setRequired(true))
    .addChannelOption((o) =>
      o.setName('channel').setDescription(bi('opt.channel')).addChannelTypes(
        ChannelType.GuildText, ChannelType.GuildVoice, ChannelType.GuildStageVoice,
        ChannelType.GuildForum, ChannelType.PublicThread, ChannelType.PrivateThread,
      )),
  userPermissions: [P.ManageChannels],

  async execute({ interaction, t, reply }) {
    const seconds = interaction.options.getInteger('seconds', true);
    const channel = interaction.options.getChannel('channel') ?? interaction.channel;
    // Threads are governed by Manage Threads rather than Manage Channels.
    const required = channel.isThread() ? [P.ViewChannel, P.ManageThreads] : REQUIRED;

    const userMissing = missingPermissions(channel.permissionsFor(interaction.member), required);
    if (userMissing.length) return reply(t('error.userPerms', { perms: permissionNames(userMissing) }));
    const bot = await interaction.guild.members.fetchMe();
    const botMissing = missingPermissions(channel.permissionsFor(bot), required);
    if (botMissing.length) return reply(t('error.botPerms', { perms: permissionNames(botMissing) }));

    await channel.setRateLimitPerUser(seconds, auditReason(interaction, 'slowmode'));
    await sendLog(interaction.guild, 'log.slowmode', [
      ['field.moderator', describeUser(interaction.user)],
      ['field.channel', `<#${channel.id}>`],
      ['field.details', `${seconds}s`],
    ]);
    return reply(t(seconds ? 'mod.slowmodeSet' : 'mod.slowmodeOff', { channel: `<#${channel.id}>`, seconds }));
  },
};
