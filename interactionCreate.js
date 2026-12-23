import { Events, MessageFlags, RESTJSONErrorCodes } from 'discord.js';
import { resolveLanguage, t } from '../utils/i18n.js';
import { missingPermissions, permissionNames } from '../utils/permissions.js';
import { storage } from '../utils/storage.js';
import { originalName } from '../utils/commandSync.js';

/** Buttons use custom ids like "prefix:argument"; commands register handlers by prefix. */
async function handleButton(interaction) {
  if (!interaction.inCachedGuild()) return;
  const [prefix, argument] = interaction.customId.split(':');
  const handler = interaction.client.commands.find((c) => c.buttons?.[prefix])?.buttons[prefix];
  if (!handler) return;
  const lang = resolveLanguage(interaction.user.id, interaction.guildId);
  const l = (ar, en) => (lang === 'ar' ? ar : en);
  try {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await handler({ interaction, argument, l, storage, reply: (content) => interaction.editReply({ content }) });
  } catch (error) {
    console.error(`[button ${interaction.customId}]`, error);
    await interaction.editReply(t(lang, 'error.generic')).catch(() => {});
  }
}

export default {
  name: Events.InteractionCreate,
  async execute(interaction) {
    if (interaction.isButton()) return handleButton(interaction);
    if (!interaction.isChatInputCommand()) return;
    const name = originalName(interaction.guildId, interaction.commandName);
    const command = interaction.client.commands.get(name);
    if (!command) return;

    const translate = (key, vars) => t(resolveLanguage(interaction.user.id, interaction.guildId), key, vars);
    const reply = (payload) => {
      const options = typeof payload === 'string' ? { content: payload } : payload;
      if (interaction.deferred) return interaction.editReply(options);
      const method = interaction.replied ? 'followUp' : 'reply';
      return interaction[method]({ flags: MessageFlags.Ephemeral, ...options });
    };

    try {
      if (!interaction.inCachedGuild()) return await reply(translate('error.guildOnly'));

      // Checked again here because server settings can override the default command permissions.
      const userMissing = missingPermissions(interaction.memberPermissions, command.userPermissions);
      if (userMissing.length) {
        return await reply(translate('error.userPerms', { perms: permissionNames(userMissing) }));
      }
      const botMissing = missingPermissions(interaction.appPermissions, command.botPermissions);
      if (botMissing.length) {
        return await reply(translate('error.botPerms', { perms: permissionNames(botMissing) }));
      }

      // Defer early: API calls can take longer than Discord's 3-second window.
      if (command.defer !== false) await interaction.deferReply(command.defer === 'public' ? {} : { flags: MessageFlags.Ephemeral });

      const lang = resolveLanguage(interaction.user.id, interaction.guildId);
      const l = (ar, en) => (lang === 'ar' ? ar : en);
      await command.execute({ interaction, t: translate, reply, storage, lang, l });
    } catch (error) {
      console.error(`[command /${interaction.commandName}]`, error);
      const refused = [RESTJSONErrorCodes.MissingPermissions, RESTJSONErrorCodes.MissingAccess].includes(error.code);
      await reply(translate(refused ? 'error.discordPermissions' : 'error.generic')).catch(() => {});
    }
  },
};
