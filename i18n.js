import { storage } from './storage.js';
import en from '../locales/en.js';
import ar from '../locales/ar.js';

export const locales = { en, ar };

/** Priority: user override -> guild default -> "en". */
export function resolveLanguage(userId, guildId, store = storage) {
  const user = userId && store.getUserLanguage(userId);
  if (locales[user]) return user;
  const guild = guildId && store.getSettings(guildId).language;
  return locales[guild] ? guild : 'en';
}

export function t(lang, key, vars = {}) {
  const template = locales[lang]?.[key] ?? locales.en[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (match, name) => vars[name] ?? match);
}

/** Slash command description shown in both languages (Discord limit: 100 characters). */
export const bi = (key) => `${en[key]} | ${ar[key]}`.slice(0, 100);
