import { PermissionFlagsBits as P, ChannelType, GatewayIntentBits } from 'discord.js';
import { define, opt } from '../../utils/command.js';
import { lockChannel, unlockChannel } from '../../utils/lock.js';

const switcher = (name, key, ar, en, needsContent = false) => define(name, ar, en, {
  perm: P.Administrator, defer: 'ephemeral', options: opt.toggle,
  async run({ interaction, reply, storage, l }) {
    const on = interaction.options.getBoolean('enabled', true);
    if (on && needsContent && !interaction.client.options.intents.has(GatewayIntentBits.MessageContent)) {
      return reply(l('❌ فعّل Message Content Intent أولًا ثم ضع ENABLE_MESSAGE_CONTENT=true.',
        '❌ Enable the Message Content intent first and set ENABLE_MESSAGE_CONTENT=true.'));
    }
    storage.setSetting(interaction.guildId, key, on || null);
    return reply(on ? l(`✅ تم تشغيل ${ar}.`, `✅ ${en} is on.`) : l(`✅ تم إيقاف ${ar}.`, `✅ ${en} is off.`));
  },
});

const automod = define('automod', 'فلتر الكلمات', 'Word filter', {
  perm: P.Administrator, defer: 'ephemeral',
  options: (b) => {
    b.addStringOption((o) => o.setName('action').setDescription('الإجراء | Action').setRequired(true)
      .addChoices(...['on', 'off', 'add', 'remove', 'list'].map((v) => ({ name: v, value: v }))));
    opt.text(b, 'word', 'الكلمة | Word', false, 50);
  },
  async run({ interaction, reply, storage, l }) {
    const action = interaction.options.getString('action', true);
    const word = interaction.options.getString('word')?.trim().toLowerCase();
    const words = storage.getSettings(interaction.guildId).badWords ?? [];
    if (action === 'on' && !interaction.client.options.intents.has(GatewayIntentBits.MessageContent)) {
      return reply(l('❌ فعّل Message Content Intent أولًا.', '❌ Enable the Message Content intent first.'));
    }
    if (action === 'list') return reply(words.join('، ') || l('القائمة فارغة.', 'The list is empty.'));
    if (action === 'on' || action === 'off') storage.setSetting(interaction.guildId, 'automod', action === 'on' || null);
    else {
      if (!word) return reply(l('❌ اكتب الكلمة.', '❌ Provide a word.'));
      const next = words.filter((w) => w !== word);
      if (action === 'add') next.push(word);
      storage.setSetting(interaction.guildId, 'badWords', next);
    }
    return reply(l('✅ تم.', '✅ Done.'));
  },
});

const visibility = (name, ar, en, hide) => define(name, ar, en, {
  perm: P.ManageChannels, defer: 'ephemeral',
  options: (b) => b.addChannelOption((o) => o.setName('channel').setDescription('القناة | Channel')
    .addChannelTypes(ChannelType.GuildText, ChannelType.GuildVoice, ChannelType.GuildAnnouncement, ChannelType.GuildForum)),
  async run({ interaction, reply, storage, l }) {
    const channel = interaction.options.getChannel('channel') ?? interaction.channel;
    const bot = await interaction.guild.members.fetchMe();
    if (channel.isThread() || !channel.permissionsFor(interaction.member).has([P.ViewChannel, P.ManageChannels])
      || !channel.permissionsFor(bot).has([P.ViewChannel, P.ManageChannels, P.ManageRoles])) {
      return reply(l('❌ لا يمكن ذلك في هذه القناة. تحقق من الصلاحيات.', '❌ Not possible here. Check permissions.'));
    }
    const slot = `hide:${channel.id}`;
    const hidden = Boolean(storage.getLock(interaction.guildId, slot));
    if (hide === hidden) return reply(l('ℹ️ لا يوجد تغيير.', 'ℹ️ Nothing to change.'));
    if (hide) await lockChannel(channel, bot, 'hide', { names: ['ViewChannel'], slot });
    else await unlockChannel(channel, 'unhide', { slot });
    return reply(hide ? l('🙈 تم إخفاء القناة.', '🙈 Channel hidden.') : l('👁️ تم إظهار القناة.', '👁️ Channel visible.'));
  },
});

export default [
  switcher('anti-spam', 'antiSpam', 'مكافحة السبام', 'Anti-spam'),
  switcher('anti-link', 'antiLink', 'منع الروابط', 'Anti-link', true),
  switcher('anti-raid', 'antiRaid', 'مكافحة الغزو', 'Anti-raid'),
  automod,
  visibility('hide', 'إخفاء قناة', 'Hide a channel', true),
  visibility('unhide', 'إظهار قناة', 'Unhide a channel', false),
];
