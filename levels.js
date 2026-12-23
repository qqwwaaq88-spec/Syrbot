import { EmbedBuilder } from 'discord.js';
import { define, opt } from '../../utils/command.js';
import { levelOf, profileOf } from '../../utils/levels.js';

const who = (interaction) => interaction.options.getUser('user') ?? interaction.user;
const card = (title) => new EmbedBuilder().setColor(0x6d28d9).setTitle(title);

const level = define('level', 'مستواك', 'Show a level', {
  options: (b) => opt.user(b, 'user', false),
  async run({ interaction, reply, l }) {
    const user = who(interaction);
    const { xp } = profileOf(interaction.guildId, user.id);
    return reply({ embeds: [card(`⭐ ${user.username}`).setDescription(
      l(`المستوى **${levelOf(xp)}** — XP: ${xp}/${(levelOf(xp) + 1) ** 2 * 100}`,
        `Level **${levelOf(xp)}** — XP: ${xp}/${(levelOf(xp) + 1) ** 2 * 100}`))] });
  },
});

const profile = define('profile', 'ملفك الشخصي', 'Show a profile', {
  options: (b) => opt.user(b, 'user', false),
  async run({ interaction, reply, storage, l }) {
    const user = who(interaction);
    const p = profileOf(interaction.guildId, user.id);
    return reply({ embeds: [card(user.username).setThumbnail(user.displayAvatarURL({ size: 256 })).addFields(
      { name: l('المستوى', 'Level'), value: String(levelOf(p.xp)), inline: true },
      { name: 'XP', value: String(p.xp), inline: true },
      { name: l('العملات', 'Coins'), value: String(p.coins), inline: true },
      { name: l('التحذيرات', 'Warnings'), value: String(storage.getWarnings(interaction.guildId, user.id).length), inline: true },
    )] });
  },
});

const board = define('leaderboard', 'المتصدرون', 'Top members', {
  async run({ interaction, reply, storage, l }) {
    const top = Object.entries(storage.guildData(interaction.guildId).profiles ?? {})
      .sort(([, a], [, b]) => b.xp - a.xp).slice(0, 10)
      .map(([id, p], i) => `**${i + 1}.** <@${id}> — ${l('مستوى', 'level')} ${levelOf(p.xp)} (${p.xp} XP)`);
    return reply({ embeds: [card(`🏆 ${l('المتصدرون', 'Leaderboard')}`).setDescription(top.join('\n') || '—')] });
  },
});

const daily = define('daily', 'المكافأة اليومية', 'Daily reward', {
  async run({ interaction, reply, storage, l }) {
    const p = profileOf(interaction.guildId, interaction.user.id);
    const next = p.daily + 86_400_000;
    if (Date.now() < next) return reply(l(`⏳ عد <t:${Math.ceil(next / 1000)}:R>`, `⏳ Come back <t:${Math.ceil(next / 1000)}:R>`));
    p.daily = Date.now();
    p.coins += 100;
    storage.save();
    return reply(l(`🪙 حصلت على 100 عملة. رصيدك: ${p.coins}`, `🪙 You got 100 coins. Balance: ${p.coins}`));
  },
});

export default [level, profile, board, daily];
