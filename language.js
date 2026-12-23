import { PermissionFlagsBits as P } from 'discord.js';
import { slash } from '../../utils/command.js';
import { bi, resolveLanguage, t as translateIn } from '../../utils/i18n.js';

export default {
  data: slash('language')
    .addStringOption((o) =>
      o.setName('language').setDescription(bi('opt.language')).setRequired(true).addChoices(
        { name: 'العربية', value: 'ar' },
        { name: 'English', value: 'en' },
        { name: 'Default | الافتراضي', value: 'default' },
      ))
    .addStringOption((o) =>
      o.setName('scope').setDescription(bi('opt.scope')).addChoices(
        { name: 'Me | أنا', value: 'me' },
        { name: 'Server | السيرفر', value: 'server' },
      )),

  async execute({ interaction, t, reply, storage }) {
    const choice = interaction.options.getString('language', true);
    const scope = interaction.options.getString('scope') ?? 'me';
    const value = choice === 'default' ? null : choice;

    if (scope === 'server') {
      if (!interaction.memberPermissions.has(P.Administrator)) return reply(t('lang.serverDenied'));
      storage.setSetting(interaction.guildId, 'language', value);
    } else {
      storage.setUserLanguage(interaction.user.id, value);
    }

    // Confirm in the newly selected language.
    const lang = value ?? resolveLanguage(interaction.user.id, interaction.guildId);
    const prefix = scope === 'server' ? 'lang.server' : 'lang.user';
    return reply(translateIn(lang, `${prefix}${value ? 'Set' : 'Reset'}`));
  },
};
