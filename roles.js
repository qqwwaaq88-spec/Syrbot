import {
  PermissionFlagsBits as P, ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder,
} from 'discord.js';
import { define, opt } from '../../utils/command.js';
import { resolveTarget, checkAutoRole } from '../../utils/permissions.js';

/** The role must be below both the bot and the moderator, and not managed. */
async function usable(interaction, role) {
  const me = await interaction.guild.members.fetchMe();
  const mod = await interaction.guild.members.fetch(interaction.user.id);
  return role.id !== interaction.guildId && !role.managed && me.roles.highest.comparePositionTo(role) > 0
    && (mod.id === interaction.guild.ownerId || mod.roles.highest.comparePositionTo(role) > 0);
}
const denied = (l) => l('❌ لا يمكن استخدام هذه الرتبة.', '❌ That role cannot be used.');

const role = define('role', 'إعطاء أو سحب رتبة', 'Add or remove a role', {
  perm: P.ManageRoles, bot: [P.ManageRoles], defer: 'ephemeral',
  options: (b) => { opt.user(b); opt.role(b); },
  async run({ interaction, reply, l }) {
    const user = interaction.options.getUser('user', true);
    const picked = interaction.options.getRole('role', true);
    if (!(await usable(interaction, picked))) return reply(denied(l));
    const { target, error } = await resolveTarget(interaction, user.id);
    // Changing your own roles is fine: the role itself is already checked.
    const member = user.id === interaction.user.id ? interaction.member : target;
    if (!member || (error && error !== 'error.self')) {
      return reply(l('❌ لا يمكنك تعديل هذا العضو.', '❌ You cannot edit this member.'));
    }
    const has = member.roles.cache.has(picked.id);
    await member.roles[has ? 'remove' : 'add'](picked);
    return reply(has ? l('✅ سُحبت الرتبة.', '✅ Role removed.') : l('✅ أُعطيت الرتبة.', '✅ Role added.'));
  },
});

const roleall = define('roleall', 'رتبة للجميع', 'Give a role to everyone', {
  perm: P.Administrator, bot: [P.ManageRoles], defer: 'ephemeral',
  options: (b) => opt.role(b),
  async run({ interaction, reply, l }) {
    const picked = interaction.options.getRole('role', true);
    const bot = await interaction.guild.members.fetchMe();
    if (checkAutoRole(picked, bot) || !(await usable(interaction, picked))) return reply(denied(l));
    const members = (await interaction.guild.members.fetch()).filter((m) => !m.user.bot && !m.roles.cache.has(picked.id));
    await reply(l(`⏳ جاري إعطاء الرتبة لـ ${members.size} عضو...`, `⏳ Adding to ${members.size} members...`));
    let done = 0;
    for (const member of members.values()) await member.roles.add(picked).then(() => done++).catch(() => {});
    return reply(l(`✅ أُعطيت الرتبة لـ ${done} عضو.`, `✅ Added to ${done} members.`));
  },
});

const panel = define('role-panel', 'لوحة رتب بالأزرار', 'Button role panel', {
  perm: P.Administrator, bot: [P.ManageRoles], defer: 'ephemeral',
  options: (b) => {
    opt.text(b, 'title', 'العنوان | Title', true, 200);
    opt.role(b, 'role1');
    for (const n of [2, 3, 4, 5]) opt.role(b, `role${n}`, false);
  },
  async run({ interaction, reply, storage, l }) {
    const bot = await interaction.guild.members.fetchMe();
    const roles = [...new Set([1, 2, 3, 4, 5].map((n) => interaction.options.getRole(`role${n}`)).filter(Boolean))];
    for (const item of roles) if (checkAutoRole(item, bot) || !(await usable(interaction, item))) return reply(denied(l));
    const message = await interaction.channel.send({
      embeds: [new EmbedBuilder().setColor(0x6d28d9).setTitle(interaction.options.getString('title', true))],
      components: [new ActionRowBuilder().addComponents(roles.map((r) =>
        new ButtonBuilder().setCustomId(`rp:${r.id}`).setLabel(r.name.slice(0, 80)).setStyle(ButtonStyle.Secondary)))],
    });
    const data = storage.guildData(interaction.guildId);
    (data.panels ??= {})[message.id] = roles.map((r) => r.id);
    storage.save();
    return reply(l('✅ تم إرسال اللوحة.', '✅ Panel sent.'));
  },
  buttons: {
    async rp({ interaction, argument, reply, storage, l }) {
      const allowed = storage.guildData(interaction.guildId).panels?.[interaction.message.id];
      const picked = interaction.guild.roles.cache.get(argument);
      const bot = await interaction.guild.members.fetchMe();
      if (!allowed?.includes(argument) || !picked || checkAutoRole(picked, bot)) return reply(denied(l));
      const has = interaction.member.roles.cache.has(picked.id);
      await interaction.member.roles[has ? 'remove' : 'add'](picked);
      return reply(has ? l('✅ سُحبت الرتبة.', '✅ Role removed.') : l('✅ حصلت على الرتبة.', '✅ Role added.'));
    },
  },
});

const color = define('rolecolor', 'تغيير لون رتبة', 'Change a role colour', {
  perm: P.ManageRoles, bot: [P.ManageRoles], defer: 'ephemeral',
  options: (b) => { opt.role(b); opt.text(b, 'color', 'مثل | e.g. #ff0000', true, 7); },
  async run({ interaction, reply, l }) {
    const picked = interaction.options.getRole('role', true);
    const hex = /^#?([0-9a-f]{6})$/i.exec(interaction.options.getString('color', true))?.[1];
    if (!hex) return reply(l('❌ اللون غير صالح، مثال #ff0000', '❌ Invalid colour, e.g. #ff0000'));
    if (!(await usable(interaction, picked))) return reply(denied(l));
    await picked.edit({ colors: { primaryColor: parseInt(hex, 16) } });
    return reply(l('🎨 تم تغيير اللون.', '🎨 Colour changed.'));
  },
});

const info = define('roleinfo', 'معلومات رتبة', 'Role information', {
  options: (b) => opt.role(b),
  async run({ interaction, reply, l }) {
    const r = interaction.options.getRole('role', true);
    return reply({ embeds: [new EmbedBuilder().setColor(r.colors.primaryColor || 0x6d28d9).setTitle(r.name).addFields(
      { name: 'ID', value: r.id },
      { name: l('الأعضاء', 'Members'), value: String(r.members.size), inline: true },
      { name: l('اللون', 'Colour'), value: r.hexColor, inline: true },
      { name: l('الترتيب', 'Position'), value: String(r.position), inline: true },
    )] });
  },
});

export default [role, roleall, panel, color, info];
