import { ChannelType, PermissionFlagsBits as P } from 'discord.js';
import { slash } from './command.js';
import { bi } from './i18n.js';
import { missingPermissions, permissionNames } from './permissions.js';
import { auditReason } from './moderation.js';
import { sendLog, describeUser } from './modlog.js';
import { lockChannel, unlockChannel } from './lock.js';

// Editing channel overwrites needs Manage Roles on Discord.
const BOT_REQUIRED = [P.ViewChannel, P.ManageChannels, P.ManageRoles, P.SendMessages];

/** Builds /lock and /unlock, which share everything but the action. */
export function lockCommand(name) {
  const locking = name === 'lock';
  return {
    data: slash(name, P.ManageChannels).addChannelOption((o) =>
      o.setName('channel').setDescription(bi('opt.channel')).addChannelTypes(
        ChannelType.GuildText, ChannelType.GuildAnnouncement, ChannelType.GuildForum, ChannelType.GuildVoice,
      )),
    userPermissions: [P.ManageChannels],

    async execute({ interaction, t, reply, storage }) {
      const channel = interaction.options.getChannel('channel') ?? interaction.channel;
      const mention = `<#${channel.id}>`;
      // Threads inherit their parent's permissions and have no overwrites of their own.
      if (channel.isThread()) return reply(t('mod.lockUnsupported'));

      const userMissing = missingPermissions(
        channel.permissionsFor(interaction.member), [P.ViewChannel, P.ManageChannels]);
      if (userMissing.length) return reply(t('error.userPerms', { perms: permissionNames(userMissing) }));
      const bot = await interaction.guild.members.fetchMe();
      const botMissing = missingPermissions(channel.permissionsFor(bot), BOT_REQUIRED);
      if (botMissing.length) return reply(t('error.botPerms', { perms: permissionNames(botMissing) }));

      const isLocked = Boolean(storage.getLock(interaction.guildId, channel.id));
      if (locking && isLocked) return reply(t('mod.alreadyLocked', { channel: mention }));
      if (!locking && !isLocked) return reply(t('mod.notLocked', { channel: mention }));

      const action = locking ? lockChannel : unlockChannel;
      const reason = auditReason(interaction, name);
      const { partial } = locking ? await action(channel, bot, reason) : await action(channel, reason);

      await sendLog(interaction.guild, `log.${name}`, [
        ['field.moderator', describeUser(interaction.user)],
        ['field.channel', mention],
      ]);
      const done = t(locking ? 'mod.locked' : 'mod.unlocked', { channel: mention });
      return reply(partial ? `${done}\n${t('mod.lockPartial')}` : done);
    },
  };
}
