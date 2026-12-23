import { ChannelType, PermissionFlagsBits as P } from 'discord.js';
import { slash } from '../../utils/command.js';
import { bi } from '../../utils/i18n.js';
import { canPostEmbeds } from '../../utils/welcome.js';
import { LOG_TYPES } from '../../utils/modlog.js';

export default {
  // Administrator only: the log receives deleted messages from every channel the bot can see.
  data: slash('setlogs', P.Administrator)
    .addChannelOption((o) =>
      o.setName('channel').setDescription(bi('opt.channelOff')).addChannelTypes(ChannelType.GuildText))
    .addStringOption((o) => o.setName('type').setDescription('نوع السجل | Log type')
      .addChoices(...LOG_TYPES.map((value) => ({ name: value, value })))),
  userPermissions: [P.Administrator],

  async execute({ interaction, t, reply, storage }) {
    const channel = interaction.options.getChannel('channel');
    const type = interaction.options.getString('type');
    if (channel && !canPostEmbeds(channel, await interaction.guild.members.fetchMe())) {
      return reply(t('setup.channelPerms', { channel: `<#${channel.id}>` }));
    }
    if (type) {
      const channels = { ...storage.getSettings(interaction.guildId).logChannels };
      if (channel) channels[type] = channel.id;
      else delete channels[type];
      storage.setSetting(interaction.guildId, 'logChannels', channels);
    } else {
      storage.setSetting(interaction.guildId, 'logChannelId', channel?.id ?? null);
    }
    return reply(channel ? t('setup.logsSet', { channel: `<#${channel.id}>` }) : t('setup.logsOff'));
  },
};
