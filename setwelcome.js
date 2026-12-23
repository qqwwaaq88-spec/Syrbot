import { ChannelType, PermissionFlagsBits as P } from 'discord.js';
import { slash } from '../../utils/command.js';
import { bi } from '../../utils/i18n.js';
import { setChannelSetting } from '../../utils/welcome.js';

export default {
  data: slash('setwelcome', P.ManageGuild).addChannelOption((o) =>
    o.setName('channel').setDescription(bi('opt.channelOff'))
      .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)),
  userPermissions: [P.ManageGuild],
  execute: (ctx) => setChannelSetting(ctx, {
    key: 'welcomeChannelId', setKey: 'setup.welcomeSet', offKey: 'setup.welcomeOff',
  }),
};
