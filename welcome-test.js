import { PermissionFlagsBits as P } from 'discord.js';
import { slash } from '../../utils/command.js';
import { buildMessage } from '../../utils/welcome.js';

export default {
  data: slash('welcome-test', P.ManageGuild),
  userPermissions: [P.ManageGuild],
  defer: false, // reply publicly in the current channel

  async execute({ interaction, reply }) {
    const { embeds, files } = buildMessage(interaction.member, 'welcome');
    return reply({ embeds, files, flags: [] });
  },
};
