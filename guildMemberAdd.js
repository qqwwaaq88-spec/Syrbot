import { Events } from 'discord.js';
import { storage } from '../utils/storage.js';
import { checkRaid } from '../utils/protection.js';
import { checkAutoRole } from '../utils/permissions.js';
import { sendStyled } from '../utils/welcome.js';
import { sendLog, describeUser } from '../utils/modlog.js';

export default {
  name: Events.GuildMemberAdd,
  async execute(member) {
    const { guild } = member;
    storage.bumpStat(guild.id, 'joins');
    const { welcomeChannelId, autoRoleId } = storage.getSettings(guild.id);

    const raided = await checkRaid(member);
    const data = storage.guildData(guild.id);
    const prisonRoleId = storage.getSettings(guild.id).prisonRoleId;
    const imprisoned = Boolean(data.prisoners?.[member.id] && prisonRoleId);
    // Leaving the server does not get anyone out of prison.
    if (imprisoned) await member.roles.add(prisonRoleId, 'Still in prison').catch(() => {});

    if (autoRoleId && !member.user.bot && !raided && !imprisoned) {
      try {
        const role = await guild.roles.fetch(autoRoleId);
        const bot = await guild.members.fetchMe();
        // Re-checked on every join: the role may have gained permissions since it was set.
        const problem = role ? checkAutoRole(role, bot) : 'role.default';
        if (problem) throw new Error(role ? problem : 'role was deleted');
        await member.roles.add(role, 'Auto-role');
      } catch (error) {
        await sendLog(guild, 'log.autoroleFailed', [
          ['field.user', describeUser(member.user)],
          ['field.details', error.message],
        ], 0xfaa61a);
      }
    }

    if (welcomeChannelId) {
      try {
        const channel = await guild.channels.fetch(welcomeChannelId);
        await sendStyled(channel, member, 'welcome');
      } catch (error) {
        console.warn(`[welcome ${guild.id}] ${error.message}`);
      }
    }

    await sendLog(guild, 'log.memberJoin', [['field.user', describeUser(member.user)]], 0x57f287);
  },
};
