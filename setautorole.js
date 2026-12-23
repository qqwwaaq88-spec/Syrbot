import { PermissionFlagsBits as P } from 'discord.js';
import { slash } from '../../utils/command.js';
import { bi } from '../../utils/i18n.js';
import { checkAutoRole } from '../../utils/permissions.js';

export default {
  data: slash('setautorole', P.ManageRoles)
    .addRoleOption((o) => o.setName('role').setDescription(bi('opt.roleOff'))),
  userPermissions: [P.ManageRoles],
  botPermissions: [P.ManageRoles],

  async execute({ interaction, t, reply, storage }) {
    const role = interaction.options.getRole('role');
    if (!role) {
      storage.setSetting(interaction.guildId, 'autoRoleId', null);
      return reply(t('setup.autoroleOff'));
    }
    const bot = await interaction.guild.members.fetchMe();
    const moderator = await interaction.guild.members.fetch(interaction.user.id);
    const problem = checkAutoRole(role, bot, moderator);
    if (problem) return reply(t(problem));

    storage.setSetting(interaction.guildId, 'autoRoleId', role.id);
    return reply(t('setup.autoroleSet', { role: `<@&${role.id}>` }));
  },
};
