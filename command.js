import { SlashCommandBuilder, InteractionContextType } from 'discord.js';
import { bi } from './i18n.js';

/** A guild-only slash command builder with a bilingual description. */
export function slash(name, permission = null) {
  return new SlashCommandBuilder()
    .setName(name)
    .setDescription(bi(`cmd.${name}`))
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(permission);
}

export const userOption = (required = true) => (option) =>
  option.setName('user').setDescription(bi('opt.user')).setRequired(required);

export const reasonOption = (required = false) => (option) =>
  option.setName('reason').setDescription(bi('opt.reason')).setMaxLength(400).setRequired(required);

/** Compact command definition used by the feature modules. */
export function define(name, ar, en, { perm, bot, options, defer = 'public', run, buttons } = {}) {
  const data = new SlashCommandBuilder()
    .setName(name)
    .setDescription(`${en} | ${ar}`.slice(0, 100))
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(perm ?? null);
  options?.(data);
  return { data, userPermissions: perm ? [perm] : [], botPermissions: bot, defer, execute: run, buttons };
}

export const opt = {
  user: (b, name = 'user', required = true) =>
    b.addUserOption((o) => o.setName(name).setDescription('المستخدم | User').setRequired(required)),
  text: (b, name, description, required = true, max = 500) =>
    b.addStringOption((o) => o.setName(name).setDescription(description).setMaxLength(max).setRequired(required)),
  role: (b, name = 'role', required = true) =>
    b.addRoleOption((o) => o.setName(name).setDescription('الرتبة | Role').setRequired(required)),
  toggle: (b) =>
    b.addBooleanOption((o) => o.setName('enabled').setDescription('تشغيل أو إيقاف | On or off').setRequired(true)),
  int: (b, name, description, min, max, required = false) =>
    b.addIntegerOption((o) =>
      o.setName(name).setDescription(description).setMinValue(min).setMaxValue(max).setRequired(required)),
};
