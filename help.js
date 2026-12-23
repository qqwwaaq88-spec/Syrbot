import { EmbedBuilder } from 'discord.js';
import { slash } from '../../utils/command.js';
import { commandName } from '../../utils/commandSync.js';

const CATEGORIES = {
  moderation: '🛡️ الإشراف | Moderation', protection: '🔰 الحماية | Protection', prison: '⛓️ السجن | Prison',
  roles: '🎭 الرتب | Roles', tickets: '🎫 التذاكر والبلاغات | Tickets', levels: '⭐ المستويات | Levels',
  fun: '🎉 الترفيه | Fun', welcome: '👋 الترحيب | Welcome', utility: '🔧 أدوات | Utility',
};

export default {
  data: slash('help'),

  async execute({ interaction, reply }) {
    const commands = [...interaction.client.commands.values()];
    const fields = Object.entries(CATEGORIES).map(([category, name]) => ({
      name,
      value: commands.filter((c) => c.category === category)
        .map((c) => `\`/${commandName(interaction.guildId, c.data.name)}\``).join(' '),
    })).filter((field) => field.value);
    return reply({ embeds: [new EmbedBuilder().setColor(0x6d28d9).setTitle('📚 الأوامر | Commands').addFields(fields)] });
  },
};
