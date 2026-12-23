import {
  PermissionFlagsBits as P, ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, ChannelType, OverwriteType,
} from 'discord.js';
import { define, opt } from '../../utils/command.js';

const ACCESS = [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.AttachFiles];
const button = (id, label, style) => new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId(id).setLabel(label).setStyle(style));
const opening = new Set(); // blocks double clicks

const panel = define('ticketpanel', 'لوحة التذاكر', 'Send the ticket panel', {
  perm: P.Administrator, bot: [P.ManageChannels, P.ManageRoles], defer: 'ephemeral',
  options: (b) => opt.role(b, 'staff'),
  async run({ interaction, reply, storage, l }) {
    storage.setSetting(interaction.guildId, 'ticketRoleId', interaction.options.getRole('staff', true).id);
    await interaction.channel.send({
      embeds: [new EmbedBuilder().setColor(0x6d28d9).setTitle('🎫 الدعم | Support')
        .setDescription('اضغط الزر لفتح تذكرة خاصة.\nPress the button to open a private ticket.')],
      components: [button('tk:open', '🎫 فتح تذكرة | Open ticket', ButtonStyle.Primary)],
    });
    return reply(l('✅ تم إرسال اللوحة.', '✅ Panel sent.'));
  },
  buttons: {
    async tk({ interaction, argument, reply, storage, l }) {
      const { guild, user, channel } = interaction;
      const staffId = storage.getSettings(guild.id).ticketRoleId;
      const data = storage.guildData(guild.id);
      data.tickets ??= {};
      if (argument === 'close') {
        const owner = data.tickets[channel.id];
        const staff = interaction.member.roles.cache.has(staffId) || interaction.memberPermissions.has(P.ManageChannels);
        if (!owner || (owner !== user.id && !staff)) return reply(l('❌ لا يمكنك إغلاقها.', '❌ You cannot close this.'));
        await reply(l('🔒 ستُغلق خلال 5 ثوانٍ.', '🔒 Closing in 5 seconds.'));
        setTimeout(() => channel.delete().then(() => {
          delete data.tickets[channel.id];
          storage.save();
        }).catch(console.warn), 5000);
        return;
      }
      const key = `${guild.id}:${user.id}`;
      const existing = Object.keys(data.tickets).find((id) => data.tickets[id] === user.id && guild.channels.cache.has(id));
      if (existing) return reply(`ℹ️ <#${existing}>`);
      if (opening.has(key)) return reply('⏳');
      opening.add(key);
      try {
        const bot = await guild.members.fetchMe();
        const created = await guild.channels.create({
          name: `ticket-${user.username}`.slice(0, 90), type: ChannelType.GuildText, parent: channel.parentId,
          permissionOverwrites: [
            { id: guild.id, type: OverwriteType.Role, deny: [P.ViewChannel] },
            { id: user.id, type: OverwriteType.Member, allow: ACCESS },
            { id: bot.id, type: OverwriteType.Member, allow: ACCESS },
            ...(guild.roles.cache.has(staffId) ? [{ id: staffId, type: OverwriteType.Role, allow: ACCESS }] : []),
          ],
        });
        data.tickets[created.id] = user.id;
        storage.save();
        await created.send({
          content: `<@${user.id}> — اكتب مشكلتك هنا. | Describe your problem here.`,
          components: [button('tk:close', '🔒 إغلاق | Close', ButtonStyle.Danger)],
          allowedMentions: { users: [user.id] },
        });
        return reply(`✅ <#${created.id}>`);
      } finally {
        opening.delete(key);
      }
    },
  },
});

const channelSetting = define('report-channel', 'قناة البلاغات', 'Set the report channel', {
  perm: P.Administrator, defer: 'ephemeral',
  options: (b) => b.addChannelOption((o) => o.setName('channel').setDescription('القناة | Channel')
    .addChannelTypes(ChannelType.GuildText).setRequired(true)),
  async run({ interaction, reply, storage, l }) {
    storage.setSetting(interaction.guildId, 'reportChannelId', interaction.options.getChannel('channel', true).id);
    return reply(l('✅ تم.', '✅ Done.'));
  },
});

const report = define('report', 'بلاغ عن عضو', 'Report a member', {
  defer: 'ephemeral',
  options: (b) => { opt.user(b); opt.text(b, 'reason', 'السبب | Reason'); },
  async run({ interaction, reply, storage, l }) {
    const id = storage.getSettings(interaction.guildId).reportChannelId;
    const channel = id && interaction.guild.channels.cache.get(id);
    if (!channel) return reply(l('❌ لم تُحدد قناة البلاغات بعد.', '❌ No report channel yet.'));
    await channel.send({ embeds: [new EmbedBuilder().setColor(0xed4245).setTitle('🚨 بلاغ | Report').addFields(
      { name: 'المبلَّغ عنه | Reported', value: `<@${interaction.options.getUser('user', true).id}>` },
      { name: 'من | By', value: `<@${interaction.user.id}>` },
      { name: 'السبب | Reason', value: interaction.options.getString('reason', true) },
    )] });
    return reply(l('✅ وصل بلاغك للإدارة.', '✅ Your report was sent.'));
  },
});

const suggest = define('suggest', 'اقتراح', 'Post a suggestion', {
  defer: 'ephemeral', bot: [P.AddReactions],
  options: (b) => opt.text(b, 'text', 'الاقتراح | Suggestion', true, 1000),
  async run({ interaction, reply, l }) {
    const message = await interaction.channel.send({ embeds: [new EmbedBuilder().setColor(0x6d28d9)
      .setTitle('💡 اقتراح | Suggestion').setDescription(interaction.options.getString('text', true))
      .setFooter({ text: interaction.user.username })] });
    await message.react('👍');
    await message.react('👎');
    return reply(l('✅ تم نشر اقتراحك.', '✅ Suggestion posted.'));
  },
});

export default [panel, report, channelSetting, suggest];
