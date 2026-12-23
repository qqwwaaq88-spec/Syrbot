import {
  EmbedBuilder, AttachmentBuilder, PermissionFlagsBits as P, escapeMarkdown,
} from 'discord.js';
import { t } from './i18n.js';
import { fullDate, relativeDate, truncate } from './format.js';
import { storage } from './storage.js';
import { readImage } from './uploads.js';

const NEW_ACCOUNT_MS = 7 * 24 * 60 * 60 * 1000;
const LANGS = ['ar', 'en'];
export const DEFAULT_COLORS = { welcome: '#57f287', goodbye: '#ed4245' };

function defaultText(member, kind) {
  const { user, guild } = member;
  const isNew = kind === 'welcome' && Date.now() - user.createdTimestamp < NEW_ACCOUNT_MS;
  return LANGS.map((lang) => {
    const body = t(lang, `${kind}.body`, {
      user: kind === 'welcome' ? `<@${user.id}>` : escapeMarkdown(user.username),
      server: escapeMarkdown(guild.name),
      count: guild.memberCount,
      created: fullDate(user.createdTimestamp),
      relative: relativeDate(user.createdTimestamp),
    });
    const note = isNew ? `\n${t(lang, 'welcome.newAccount')}` : '';
    return `**${t(lang, `${kind}.title`)}**\n${body}${note}`;
  }).join('\n\n');
}

/** {user} {username} {server} {count} {created}. Titles and footers cannot render mentions. */
export function fill(template, member, plain = false) {
  const { user, guild } = member;
  const values = {
    user: plain ? user.username : `<@${user.id}>`,
    username: plain ? user.username : escapeMarkdown(user.username),
    server: plain ? guild.name : escapeMarkdown(guild.name),
    count: guild.memberCount,
    created: plain ? new Date(user.createdTimestamp).toISOString().slice(0, 10) : relativeDate(user.createdTimestamp),
  };
  return template.replace(/\{(\w+)\}/g, (match, key) => values[key] ?? match);
}

/** The full message for a join or leave, using the style set in the dashboard. */
export function buildMessage(member, kind, { withImage = true } = {}) {
  const { user, guild } = member;
  const style = storage.getSettings(guild.id)[`${kind}Style`] ?? {};
  const embed = new EmbedBuilder()
    .setColor(parseInt((style.color ?? DEFAULT_COLORS[kind]).slice(1), 16))
    .setDescription(truncate(style.message ? fill(style.message, member) : defaultText(member, kind), 4096))
    .setTimestamp();
  if (style.title) embed.setTitle(truncate(fill(style.title, member, true), 256));
  if (style.footer) embed.setFooter({ text: truncate(fill(style.footer, member, true), 2048) });
  const thumbnail = style.thumbnail ?? 'user';
  if (thumbnail === 'user') embed.setThumbnail(user.displayAvatarURL({ size: 256 }));
  if (thumbnail === 'server' && guild.iconURL()) embed.setThumbnail(guild.iconURL({ size: 256 }));

  const files = [];
  const image = withImage ? readImage(style.image) : null;
  if (image) {
    const name = `${kind}.${image.type}`;
    files.push(new AttachmentBuilder(image.data, { name }));
    embed.setImage(`attachment://${name}`);
  }
  const mention = kind === 'welcome' && style.mention !== false;
  return {
    content: mention ? `<@${user.id}>` : undefined,
    embeds: [embed],
    files,
    allowedMentions: { users: mention ? [user.id] : [] },
  };
}

export async function sendStyled(channel, member, kind) {
  const me = await member.guild.members.fetchMe();
  const withImage = channel.permissionsFor(me)?.has(P.AttachFiles) ?? false;
  return channel.send(buildMessage(member, kind, { withImage }));
}

export const canPostEmbeds = (channel, member) =>
  channel.permissionsFor(member)?.has([P.ViewChannel, P.SendMessages, P.EmbedLinks]) ?? false;

/** Shared logic for /setwelcome and /setgoodbye. */
export async function setChannelSetting({ interaction, t: tr, reply, storage: store }, { key, setKey, offKey }) {
  const channel = interaction.options.getChannel('channel');
  if (!channel) {
    store.setSetting(interaction.guildId, key, null);
    return reply(tr(offKey));
  }
  const bot = await interaction.guild.members.fetchMe();
  const mention = `<#${channel.id}>`;
  if (!canPostEmbeds(channel, bot)) return reply(tr('setup.channelPerms', { channel: mention }));
  store.setSetting(interaction.guildId, key, channel.id);
  return reply(tr(setKey, { channel: mention }));
}
