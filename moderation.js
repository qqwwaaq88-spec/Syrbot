import { t, resolveLanguage } from './i18n.js';
import { truncate } from './format.js';

/** Audit log reason (Discord limit: 512 characters). */
export const auditReason = (interaction, reason) =>
  truncate(`${interaction.user.tag}: ${reason ?? '-'}`, 512);

/** Best-effort DM in the target's language. Returns the message, or null if DMs are closed. */
export async function notifyUser(user, guild, actionKey, reason) {
  const lang = resolveLanguage(user.id, guild.id);
  return user
    .send(t(lang, 'mod.dm', {
      action: t(lang, actionKey),
      server: guild.name,
      reason: reason ?? t(lang, 'mod.noReason'),
    }))
    .catch(() => null);
}
