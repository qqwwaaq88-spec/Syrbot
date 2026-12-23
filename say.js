import { ChannelType, PermissionFlagsBits as P } from 'discord.js';
import { slash } from '../../utils/command.js';
import { bi } from '../../utils/i18n.js';
import { sendLog, describeUser } from '../../utils/modlog.js';

export default {
  data: slash('say', P.ManageMessages)
    .addStringOption((o) =>
      o.setName('message').setDescription(bi('opt.message')).setMaxLength(2000).setRequired(true))
    .addChannelOption((o) =>
      o.setName('channel').setDescription(bi('opt.channel')).addChannelTypes(
        ChannelType.GuildText, ChannelType.GuildAnnouncement, ChannelType.GuildVoice,
        ChannelType.PublicThread, ChannelType.PrivateThread,
      )),
  userPermissions: [P.ManageMessages],

  async execute({ interaction, t, reply }) {
    const content = interaction.options.getString('message', true);
    const channel = interaction.options.getChannel('channel') ?? interaction.channel;
    const send = channel.isThread() ? P.SendMessagesInThreads : P.SendMessages;
    const can = (member) => channel.permissionsFor(member)?.has([P.ViewChannel, send]);

    // The bot must never let someone post where they could not post themselves.
    if (!can(interaction.member)) return reply(t('say.noAccess'));
    if (!can(await interaction.guild.members.fetchMe())) return reply(t('say.botNoAccess'));

    const mayPingAll = channel.permissionsFor(interaction.member).has(P.MentionEveryone);
    await channel.send({
      content,
      allowedMentions: { parse: mayPingAll ? ['users', 'roles', 'everyone'] : ['users'] },
    });
    await sendLog(interaction.guild, 'log.say', [
      ['field.moderator', describeUser(interaction.user)],
      ['field.channel', `<#${channel.id}>`],
      ['field.content', content],
    ]);
    return reply(t('say.sent', { channel: `<#${channel.id}>` }));
  },
};
