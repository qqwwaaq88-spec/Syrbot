// Text commands: "-hug @user", or just "<custom name> @user" for renamed commands.
// They run through the same handler as slash commands, so permission checks are identical.
import { ApplicationCommandOptionType as Type } from 'discord.js';
import { commandName, originalName } from './commandSync.js';
import { resolveLanguage } from './i18n.js';
import handler from '../events/interactionCreate.js';

export const PREFIX = '-';
const lastUse = new Map();

const normalize = (word) => word.replace(/[\u064B-\u065F\u0670\u200E\u200F]/g, '').toLowerCase();
const MENTION = { [Type.User]: /^(?:<@!?(\d{17,20})>|(\d{17,20}))$/, [Type.Channel]: /^(?:<#(\d{17,20})>|(\d{17,20}))$/,
  [Type.Role]: /^(?:<@&(\d{17,20})>|(\d{17,20}))$/ };

/** Which command does the first word call? Returns { name, explicit } or null. */
export function matchCommand(commands, guildId, word) {
  const typed = normalize(word);
  const candidates = [[typed, false]];
  if (typed.startsWith(PREFIX)) candidates.push([typed.slice(PREFIX.length), true]);
  for (const [text, prefixed] of candidates) {
    const original = originalName(guildId, text);
    if (!commands.has(original) || commandName(guildId, original) !== text) continue;
    const renamed = text !== original;
    // Default names need the prefix, so normal chat never triggers them.
    if (prefixed || renamed) return { name: original, explicit: prefixed || text.startsWith(PREFIX) };
  }
  return null;
}

const choiceValue = (option, token) => {
  const typed = normalize(token);
  return option.choices.find((c) => String(c.value) === typed
    || c.name.split('|').some((part) => normalize(part.replace(/[^\p{L}\p{N}\p{M} ]/gu, '').trim()) === typed))?.value;
};

/** Turns words into option values, enforcing the limits Discord enforces for slash commands. */
export async function parseOptions(definitions, words, { guild, client, repliedUser }) {
  const rest = [...words];
  const values = {};
  const take = (test) => {
    const index = rest.findIndex(test);
    return index < 0 ? undefined : rest.splice(index, 1)[0];
  };

  for (const option of definitions) {
    const pattern = MENTION[option.type];
    if (!pattern) continue;
    const token = take((w) => pattern.test(w) || (option.type === Type.Role && guild.roles.cache.some((r) => r.name === w)));
    const match = token && pattern.exec(token);
    const id = match ? match[1] ?? match[2] : null;
    if (option.type === Type.User) {
      values[option.name] = id ? await client.users.fetch(id).catch(() => null) : null;
    } else if (option.type === Type.Role) {
      values[option.name] = guild.roles.cache.get(id) ?? guild.roles.cache.find((r) => r.name === token) ?? null;
    } else {
      const channel = guild.channels.cache.get(id);
      values[option.name] = channel && (!option.channel_types || option.channel_types.includes(channel.type)) ? channel : null;
      if (token && !values[option.name]) return null;
    }
  }
  // Replying to someone's message targets them.
  const firstUser = definitions.find((o) => o.type === Type.User);
  if (firstUser && !values[firstUser.name] && repliedUser) values[firstUser.name] = repliedUser;

  let seenText = false;
  for (const option of definitions) {
    if (option.type === Type.String) seenText ||= !option.choices;
    if (option.type === Type.Integer) {
      // After free text (a ban reason), a number must not silently become "delete_days".
      if (seenText && !option.required) continue;
      const toNumber = (w) => (option.choices ? choiceValue(option, w) : /^\d+$/.test(w) ? Number(w) : undefined);
      const token = take((w) => toNumber(w) !== undefined);
      if (token === undefined) continue;
      const number = toNumber(token);
      if (number < (option.min_value ?? -Infinity) || number > (option.max_value ?? Infinity)) return null;
      values[option.name] = number;
    } else if (option.type === Type.Boolean) {
      const on = ['on', 'true', 'تشغيل', 'شغل'];
      const token = take((w) => [...on, 'off', 'false', 'ايقاف', 'إيقاف', 'طفي'].includes(normalize(w)));
      if (token !== undefined) values[option.name] = on.includes(normalize(token));
    } else if (option.type === Type.String && option.choices) {
      const token = take((w) => choiceValue(option, w) !== undefined);
      if (token !== undefined) values[option.name] = choiceValue(option, token);
    }
  }

  // Free text comes last. Several text options are separated by "|" or by words.
  const texts = definitions.filter((o) => o.type === Type.String && !o.choices);
  const parts = rest.join(' ').includes('|') ? rest.join(' ').split('|').map((p) => p.trim()) : null;
  texts.forEach((option, index) => {
    const last = index === texts.length - 1;
    const text = parts ? parts[index] : (last ? rest.splice(0) : rest.splice(0, 1)).join(' ');
    if (text) values[option.name] = text.slice(0, option.max_length ?? 2000);
  });

  return definitions.every((o) => !o.required || (values[o.name] ?? null) !== null) ? values : null;
}

/** Returns true if the message was a command. */
export async function runTextCommand(message) {
  const words = message.content.replace(/</g, ' <').trim().split(/\s+/);
  const { guild, client, member, author, channel } = message;
  const match = words[0] && matchCommand(client.commands, guild.id, words[0]);
  if (!match) return false;

  if (Date.now() - (lastUse.get(author.id) ?? 0) < 1500) return true;
  lastUse.set(author.id, Date.now());

  const command = client.commands.get(match.name);
  const definitions = command.data.toJSON().options ?? [];
  const repliedUser = message.reference ? (await message.fetchReference().catch(() => null))?.author : null;
  const values = await parseOptions(definitions, words.slice(1), { guild, client, repliedUser });
  const send = ({ flags, ...payload }) =>
    message.reply({ ...payload, failIfNotExists: false, allowedMentions: { parse: [], repliedUser: false } });

  if (!values) {
    if (!match.explicit && words.length === 1) return false;
    const usage = definitions.map((o) => (o.required ? `<${o.name}>` : `[${o.name}]`)).join(' ');
    const label = resolveLanguage(author.id, guild.id) === 'ar' ? 'الاستخدام' : 'Usage';
    await send({ content: `ℹ️ ${label}: \`${words[0]} ${usage}\`` });
    return true;
  }

  if (['clear', 'purge'].includes(match.name) && member.permissions.has('Administrator')) {
    await message.delete().catch(() => {}); // so it is not counted in the amount
  }

  const get = (name) => values[name] ?? null;
  let answer = null;
  const interaction = {
    client, guild, guildId: guild.id, channel, channelId: channel.id, member, user: author,
    commandName: commandName(guild.id, match.name),
    memberPermissions: channel.permissionsFor(member),
    appPermissions: channel.permissionsFor(await guild.members.fetchMe()),
    createdTimestamp: message.createdTimestamp,
    deferred: false,
    replied: false,
    isButton: () => false,
    isChatInputCommand: () => true,
    inCachedGuild: () => true,
    options: { getUser: get, getString: get, getInteger: get, getBoolean: get, getChannel: get, getRole: get },
    deferReply: async () => { interaction.deferred = true; },
    async reply(payload) {
      interaction.replied = true;
      answer = await send(typeof payload === 'string' ? { content: payload } : payload);
      return answer;
    },
    followUp: (payload) => interaction.reply(payload),
    async editReply(payload) {
      const options = typeof payload === 'string' ? { content: payload } : payload;
      if (!answer) return interaction.reply(options);
      const { flags, ...edit } = options;
      answer = await answer.edit({ ...edit, allowedMentions: { parse: [] } });
      return answer;
    },
    fetchReply: async () => answer,
  };
  await handler.execute(interaction);
  return true;
}
