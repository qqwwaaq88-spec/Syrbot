import { Events } from 'discord.js';
import { storage } from '../utils/storage.js';
import { checkMessage } from '../utils/protection.js';
import { addXp } from '../utils/levels.js';
import { runTextCommand } from '../utils/textCommands.js';

export default {
  name: Events.MessageCreate,
  async execute(message) {
    if (!message.guild || message.author.bot || !message.member) return;
    if (await checkMessage(message)) return; // deleted by protection
    storage.bumpStat(message.guild.id, 'messages', { lazy: true });
    addXp(message.guild.id, message.author.id);
    await runTextCommand(message);

    const data = storage.guildData(message.guild.id);
    data.afk ??= {};
    if (data.afk[message.author.id]) {
      delete data.afk[message.author.id];
      storage.save();
      await message.reply({ content: '👋 أهلًا بعودتك، أزلت وضع AFK. | Welcome back.', allowedMentions: { parse: [] } });
    }
    const away = message.mentions.users.filter((user) => data.afk[user.id]).first(3);
    if (away.length) {
      await message.reply({
        content: away.map((u) => `💤 ${u.username}: ${data.afk[u.id]}`).join('\n'),
        allowedMentions: { parse: [] },
      });
    }
  },
};
