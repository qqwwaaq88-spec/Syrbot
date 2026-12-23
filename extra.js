import { PermissionFlagsBits as P, EmbedBuilder, ChannelType, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { define, opt } from '../../utils/command.js';
import { parseDuration } from '../../utils/format.js';
import { addTimer } from '../../utils/timers.js';
import clear from './../moderation/clear.js';

const card = (title) => new EmbedBuilder().setColor(0x6d28d9).setTitle(title);
const stamp = (ms) => `<t:${Math.floor(ms / 1000)}:R>`;
const badTime = (l) => l('❌ المدة غير صالحة. مثال 10m أو 2h أو 1d', '❌ Invalid duration, e.g. 10m, 2h, 1d');

const botinfo = define('botinfo', 'معلومات البوت', 'Bot information', {
  run: ({ interaction: { client }, reply, l }) => reply({ embeds: [card(client.user.username).addFields(
    { name: l('السيرفرات', 'Servers'), value: String(client.guilds.cache.size), inline: true },
    { name: l('الأوامر', 'Commands'), value: String(client.commands.size), inline: true },
    { name: l('يعمل منذ', 'Online since'), value: stamp(client.readyTimestamp), inline: true })] }),
});

const serverstats = define('serverstats', 'إحصائيات السيرفر', 'Activity in the last 7 days', {
  run({ interaction, reply, storage, l }) {
    const days = storage.getStats(interaction.guildId);
    const sum = (key) => String(days.reduce((total, day) => total + day[key], 0));
    return reply({ embeds: [card(l('📊 آخر 7 أيام', '📊 Last 7 days')).addFields(
      { name: l('دخول', 'Joined'), value: sum('joins'), inline: true },
      { name: l('خروج', 'Left'), value: sum('leaves'), inline: true },
      { name: l('الرسائل', 'Messages'), value: sum('messages'), inline: true })] });
  },
});

const count = define('membercount', 'عدد الأعضاء', 'Member count', {
  run: ({ interaction, reply, l }) => reply(`👥 ${l('الأعضاء', 'Members')}: **${interaction.guild.memberCount}**`),
});

const avatar = define('avatar', 'صورة عضو', "Show a member's avatar", {
  options: (b) => opt.user(b, 'user', false),
  run({ interaction, reply }) {
    const user = interaction.options.getUser('user') ?? interaction.user;
    return reply({ embeds: [card(user.username).setImage(user.displayAvatarURL({ size: 1024 }))] });
  },
});

const icon = define('servericon', 'صورة السيرفر', 'Show the server icon', {
  run({ interaction: { guild }, reply, l }) {
    const url = guild.iconURL({ size: 1024 });
    return reply(url ? { embeds: [card(guild.name).setImage(url)] } : l('لا توجد صورة.', 'No icon.'));
  },
});

const purge = define('purge', 'حذف رسائل', 'Delete messages', {
  perm: P.ManageMessages, bot: clear.botPermissions, defer: 'ephemeral',
  options: (b) => { opt.int(b, 'amount', 'العدد | Amount', 1, 100, true); opt.user(b, 'user', false); },
  run: (ctx) => clear.execute(ctx),
});

const announce = define('announce', 'إعلان', 'Send an announcement', {
  perm: P.ManageGuild, defer: 'ephemeral',
  options: (b) => {
    opt.text(b, 'title', 'العنوان | Title', true, 200);
    opt.text(b, 'text', 'النص | Text', true, 2000);
    b.addChannelOption((o) => o.setName('channel').setDescription('القناة | Channel')
      .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement));
  },
  async run({ interaction, reply, l }) {
    const channel = interaction.options.getChannel('channel') ?? interaction.channel;
    if (!channel.permissionsFor(interaction.member).has([P.ViewChannel, P.SendMessages])) {
      return reply(l('❌ لا يمكنك الإرسال هناك.', '❌ You cannot post there.'));
    }
    await channel.send({ embeds: [card(`📢 ${interaction.options.getString('title', true)}`)
      .setDescription(interaction.options.getString('text', true))] });
    return reply(l('✅ تم النشر.', '✅ Posted.'));
  },
});

const poll = define('poll', 'تصويت', 'Create a poll', {
  perm: P.ManageMessages, bot: [P.SendPolls], defer: 'ephemeral',
  options: (b) => {
    opt.text(b, 'question', 'السؤال | Question', true, 300);
    opt.text(b, 'option1', 'خيار | Option', true, 55);
    opt.text(b, 'option2', 'خيار | Option', true, 55);
    opt.text(b, 'option3', 'خيار | Option', false, 55);
    opt.text(b, 'option4', 'خيار | Option', false, 55);
  },
  async run({ interaction, reply, l }) {
    const answers = [1, 2, 3, 4].map((n) => interaction.options.getString(`option${n}`)).filter(Boolean);
    await interaction.channel.send({ poll: {
      question: { text: interaction.options.getString('question', true) },
      answers: answers.map((text) => ({ text })), duration: 24, allowMultiselect: false,
    } });
    return reply(l('✅ تم.', '✅ Done.'));
  },
});

const giveaway = define('giveaway', 'سحب جوائز', 'Start a giveaway', {
  perm: P.ManageGuild, defer: 'ephemeral',
  options: (b) => {
    opt.text(b, 'prize', 'الجائزة | Prize', true, 200);
    opt.text(b, 'duration', 'مثل | e.g. 10m, 1d', true, 20);
    opt.int(b, 'winners', 'عدد الفائزين | Winners', 1, 20);
  },
  async run({ interaction, reply, l }) {
    const duration = parseDuration(interaction.options.getString('duration', true));
    if (!duration) return reply(badTime(l));
    const prize = interaction.options.getString('prize', true);
    const at = Date.now() + duration;
    const message = await interaction.channel.send({
      embeds: [card(`🎉 ${prize}`).setDescription(`ينتهي | Ends ${stamp(at)}`)],
      components: [new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('gw:join').setLabel('🎁 مشاركة | Join').setStyle(ButtonStyle.Success))],
    });
    addTimer(interaction.guildId, { type: 'giveaway', at, prize, channelId: interaction.channelId,
      messageId: message.id, winners: interaction.options.getInteger('winners') ?? 1, entries: [] });
    return reply(l('✅ بدأ السحب.', '✅ Giveaway started.'));
  },
  buttons: {
    async gw({ interaction, reply, storage, l }) {
      const timer = storage.guildData(interaction.guildId).timers?.find((t) => t.messageId === interaction.message.id);
      if (!timer) return reply(l('انتهى السحب.', 'This giveaway has ended.'));
      if (timer.entries.includes(interaction.user.id)) return reply(l('أنت مشارك بالفعل.', 'You already joined.'));
      timer.entries.push(interaction.user.id);
      storage.save();
      return reply(l('✅ دخلت السحب.', '✅ You are in.'));
    },
  },
});

const remind = define('remind', 'تذكير', 'Set a reminder', {
  defer: 'ephemeral',
  options: (b) => { opt.text(b, 'duration', 'مثل | e.g. 10m, 2h', true, 20); opt.text(b, 'text', 'التذكير | Reminder', true, 500); },
  run({ interaction, reply, storage, l }) {
    const duration = parseDuration(interaction.options.getString('duration', true));
    if (!duration) return reply(badTime(l));
    const mine = storage.guildData(interaction.guildId).timers?.filter((t) => t.userId === interaction.user.id) ?? [];
    if (mine.length >= 5) return reply(l('❌ لديك 5 تذكيرات بالفعل.', '❌ You already have 5 reminders.'));
    addTimer(interaction.guildId, { type: 'remind', at: Date.now() + duration, channelId: interaction.channelId,
      userId: interaction.user.id, text: interaction.options.getString('text', true) });
    return reply(l(`⏰ سأذكرك ${stamp(Date.now() + duration)}`, `⏰ I will remind you ${stamp(Date.now() + duration)}`));
  },
});

const afk = define('afk', 'وضع الغياب', 'Set yourself as away', {
  options: (b) => opt.text(b, 'reason', 'السبب | Reason', false, 200),
  run({ interaction, reply, storage, l }) {
    const data = storage.guildData(interaction.guildId);
    (data.afk ??= {})[interaction.user.id] = interaction.options.getString('reason') ?? 'AFK';
    storage.save();
    return reply(l('💤 أنت الآن AFK.', '💤 You are now AFK.'));
  },
});

export default [botinfo, serverstats, count, avatar, icon, purge, announce, poll, giveaway, remind, afk];
