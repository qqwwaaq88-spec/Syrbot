import { PermissionFlagsBits as P, ChannelType, OverwriteType } from 'discord.js';
import { define, opt } from '../../utils/command.js';
import { resolveTarget } from '../../utils/permissions.js';
import { sendLog, describeUser } from '../../utils/modlog.js';

const setup = define('prison-setup', 'تجهيز السجن', 'Create the prison role and channel', {
  perm: P.Administrator, bot: [P.ManageRoles, P.ManageChannels], defer: 'ephemeral',
  async run({ interaction, reply, storage, l }) {
    const { guild } = interaction;
    const settings = storage.getSettings(guild.id);
    const bot = await guild.members.fetchMe();
    const role = guild.roles.cache.get(settings.prisonRoleId)
      ?? await guild.roles.create({ name: 'Prisoner', permissions: [], reason: 'Prison setup' });
    const channel = guild.channels.cache.get(settings.prisonChannelId) ?? await guild.channels.create({
      name: 'prison', type: ChannelType.GuildText,
      permissionOverwrites: [
        { id: guild.id, type: OverwriteType.Role, deny: [P.ViewChannel] },
        { id: role.id, type: OverwriteType.Role, allow: [P.ViewChannel, P.SendMessages, P.ReadMessageHistory] },
        { id: bot.id, type: OverwriteType.Member, allow: [P.ViewChannel, P.SendMessages] },
      ],
    });
    storage.setSetting(guild.id, 'prisonRoleId', role.id);
    storage.setSetting(guild.id, 'prisonChannelId', channel.id);
    let failed = 0;
    for (const other of guild.channels.cache.values()) {
      if (other.id === channel.id || !other.permissionOverwrites) continue;
      await other.permissionOverwrites.edit(role.id, { ViewChannel: false }).catch(() => failed++);
    }
    return reply(l(`✅ تم تجهيز السجن: <#${channel.id}>${failed ? ` (تعذر ضبط ${failed} قناة)` : ''}`,
      `✅ Prison ready: <#${channel.id}>${failed ? ` (${failed} channels could not be updated)` : ''}`));
  },
});

const prison = define('prison', 'سجن عضو', 'Send a member to prison', {
  perm: P.ModerateMembers, bot: [P.ManageRoles], defer: 'ephemeral',
  options: (b) => { opt.user(b); opt.text(b, 'reason', 'السبب | Reason', false, 300); },
  async run({ interaction, reply, storage, l }) {
    const { guild } = interaction;
    const user = interaction.options.getUser('user', true);
    const reason = interaction.options.getString('reason') ?? '-';
    const role = guild.roles.cache.get(storage.getSettings(guild.id).prisonRoleId);
    if (!role) return reply(l('❌ استخدم prison-setup أولًا.', '❌ Run prison-setup first.'));
    const { target, error } = await resolveTarget(interaction, user.id);
    if (error || !target || target.permissions.has(P.Administrator)) {
      return reply(l('❌ لا يمكنك سجن هذا العضو.', '❌ You cannot imprison this member.'));
    }
    const data = storage.guildData(guild.id);
    data.prisoners ??= {};
    if (data.prisoners[user.id]) return reply(l('ℹ️ هو في السجن أصلًا.', 'ℹ️ Already in prison.'));
    const removable = target.roles.cache.filter((r) => r.id !== guild.id && !r.managed && r.editable);
    const kept = target.roles.cache.filter((r) => r.id !== guild.id && !removable.has(r.id));
    await target.roles.set([...kept.keys(), role.id], `Prison: ${reason}`);
    data.prisoners[user.id] = { roles: [...removable.keys()], reason, at: Date.now() };
    storage.save();
    await sendLog(guild, 'log.warn', [['field.user', describeUser(user)],
      ['field.moderator', describeUser(interaction.user)], ['field.reason', `Prison: ${reason}`]], 0xfaa61a);
    return reply(l(`⛓️ تم سجن <@${user.id}>.`, `⛓️ <@${user.id}> is in prison.`));
  },
});

const unprison = define('unprison', 'إخراج من السجن', 'Release a member', {
  perm: P.ModerateMembers, bot: [P.ManageRoles], defer: 'ephemeral',
  options: (b) => opt.user(b),
  async run({ interaction, reply, storage, l }) {
    const { guild } = interaction;
    const user = interaction.options.getUser('user', true);
    const data = storage.guildData(guild.id);
    const record = data.prisoners?.[user.id];
    if (!record) return reply(l('ℹ️ ليس في السجن.', 'ℹ️ Not in prison.'));
    const { target, error } = await resolveTarget(interaction, user.id);
    if (error) return reply(l('❌ لا يمكنك إخراج هذا العضو.', '❌ You cannot release this member.'));
    if (target) {
      const restore = record.roles.filter((id) => guild.roles.cache.get(id)?.editable);
      const current = target.roles.cache.filter((r) => r.id !== guild.id && r.id !== storage.getSettings(guild.id).prisonRoleId);
      await target.roles.set([...new Set([...current.keys(), ...restore])], 'Released from prison');
    }
    delete data.prisoners[user.id];
    storage.save();
    return reply(l(`🔓 خرج <@${user.id}> من السجن.`, `🔓 <@${user.id}> was released.`));
  },
});

const list = define('prison-list', 'قائمة المساجين', 'List prisoners', {
  perm: P.ModerateMembers, defer: 'ephemeral',
  async run({ interaction, reply, storage, l }) {
    const entries = Object.entries(storage.guildData(interaction.guildId).prisoners ?? {});
    const text = entries.slice(0, 20).map(([id, r]) => `<@${id}> — ${r.reason.slice(0, 60)}`).join('\n');
    return reply(text || l('السجن فارغ.', 'The prison is empty.'));
  },
});

export default [setup, prison, unprison, list];
