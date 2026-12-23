// Local web dashboard. Users log in with Discord and only see servers where they are
// Administrator; this is checked on every request. It listens on 127.0.0.1 only, unless
// publicUrl (an https address on a hosting service) is set.
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { ChannelType, PermissionFlagsBits } from 'discord.js';
import { syncGuild, NAME_PATTERN } from '../utils/commandSync.js';
import { storage } from '../utils/storage.js';
import { checkAutoRole } from '../utils/permissions.js';
import { canPostEmbeds, sendStyled } from '../utils/welcome.js';
import { LOG_TYPES } from '../utils/modlog.js';
import { saveImage, readImage, removeImage, IMAGE_TYPES, MAX_IMAGE } from '../utils/uploads.js';
import { homePage, guildPage, loginPage, PAGES } from './views.js';

const MAX_BODY = 65_536;
const SESSION_MS = 12 * 60 * 60 * 1000;
const TOGGLES = ['antiSpam', 'antiLink', 'antiRaid', 'automod'];
const CHANNEL_SETTINGS = {
  welcomeChannelId: [ChannelType.GuildText, ChannelType.GuildAnnouncement],
  goodbyeChannelId: [ChannelType.GuildText, ChannelType.GuildAnnouncement],
  logChannelId: [ChannelType.GuildText],
};

/** "SYR • BOT" -> "syr-bot", used as http://syr-bot.localhost:3000 */
export const hostSlug = (name) =>
  name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'bot';

/** Text fields as URLSearchParams; uploaded files in form.files. */
async function readForm(req) {
  const type = req.headers['content-type'] ?? '';
  const multipart = type.startsWith('multipart/form-data');
  const limit = multipart ? MAX_IMAGE + MAX_BODY : MAX_BODY;
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new Error('Request body too large');
    chunks.push(chunk);
  }
  const body = Buffer.concat(chunks);
  const form = new URLSearchParams(multipart ? '' : body.toString());
  form.files = new Map();
  if (multipart) {
    const data = await new Response(body, { headers: { 'content-type': type } }).formData();
    for (const [key, value] of data) {
      if (typeof value === 'string') form.append(key, value);
      else if (value.size) form.files.set(key, Buffer.from(await value.arrayBuffer()));
    }
  }
  return form;
}

/** Saves the look of the welcome or goodbye message. */
function saveStyle(guild, form) {
  const kind = form.get('kind');
  if (!['welcome', 'goodbye'].includes(kind)) return false;
  const key = `${kind}Style`;
  const old = storage.getSettings(guild.id)[key] ?? {};
  const text = (name, max) => (form.get(name) ?? '').replace(/\r\n/g, '\n').trim().slice(0, max);
  const color = form.get('color');
  const thumbnail = form.get('thumbnail');
  if (!/^#[0-9a-f]{6}$/i.test(color) || !['user', 'server', 'none'].includes(thumbnail)) return false;

  let { image } = old;
  if (form.get('removeImage') === 'on') {
    removeImage(image);
    image = undefined;
  }
  const upload = form.files.get('image');
  if (upload) {
    const saved = saveImage(guild.id, kind, upload);
    if (!saved) return false;
    if (image && image !== saved) removeImage(image);
    image = saved;
  }
  storage.setSetting(guild.id, key, {
    title: text('title', 200), message: text('message', 2000), footer: text('footer', 200),
    color, thumbnail, image, mention: form.get('mention') === 'on',
  });
  return true;
}

/** Sends the saved style to its channel, as if the current admin had joined. */
async function sendTest(guild, form, userId) {
  const kind = form.get('kind') === 'goodbye' ? 'goodbye' : 'welcome';
  const id = storage.getSettings(guild.id)[`${kind}ChannelId`];
  const channel = id && guild.channels.cache.get(id);
  if (!channel) return false;
  try {
    await sendStyled(channel, await guild.members.fetch(userId), kind);
    return true;
  } catch (error) {
    console.warn(`[test ${kind}] ${error.message}`);
    return false;
  }
}

/** Saves only the fields the page sent, after validating all of them. */
async function saveSettings(guild, form) {
  const bot = await guild.members.fetchMe();
  const changes = {};

  if (form.has('language')) {
    const language = form.get('language');
    if (!['ar', 'en'].includes(language)) return false;
    changes.language = language;
  }
  for (const [key, types] of Object.entries(CHANNEL_SETTINGS)) {
    if (!form.has(key)) continue;
    const id = form.get(key);
    const channel = id ? guild.channels.cache.get(id) : null;
    if (id && (!channel || !types.includes(channel.type) || !canPostEmbeds(channel, bot))) return false;
    changes[key] = id || null;
  }
  if (LOG_TYPES.some((type) => form.has(`log_${type}`))) {
    const logChannels = {};
    for (const type of LOG_TYPES) {
      const id = form.get(`log_${type}`);
      if (!id) continue;
      const channel = guild.channels.cache.get(id);
      if (!channel || channel.type !== ChannelType.GuildText || !canPostEmbeds(channel, bot)) return false;
      logChannels[type] = id;
    }
    changes.logChannels = logChannels;
  }
  if (form.has('autoRoleId')) {
    const id = form.get('autoRoleId');
    const role = id ? guild.roles.cache.get(id) : null;
    if (id && (!role || checkAutoRole(role, bot))) return false;
    changes.autoRoleId = id || null;
  }

  for (const key of TOGGLES) {
    if (form.has(key)) changes[key] = form.get(key) === 'on' || null;
  }
  if (form.has('badWords')) {
    changes.badWords = form.get('badWords').split(/[,،\n]/).map((w) => w.trim().toLowerCase()).filter(Boolean).slice(0, 200);
  }

  for (const [key, value] of Object.entries(changes)) storage.setSetting(guild.id, key, value);
  return true;
}

/** Spaces become dashes; Arabic diacritics and a leading "/" are dropped. */
const cleanName = (value) =>
  value.trim().replace(/^\/+/, '').replace(/[\u064B-\u065F\u0670]/g, '').replace(/\s+/g, '-').toLowerCase();

/** Returns null on success, or what went wrong: { why, name }. */
async function renameCommands(client, guild, form) {
  const names = {};
  const used = new Set();
  for (const original of client.commands.keys()) {
    const value = cleanName(form.get(`name_${original}`) ?? '') || original;
    if (!NAME_PATTERN.test(value)) return { why: 'invalid', name: value };
    if (used.has(value)) return { why: 'duplicate', name: value };
    used.add(value);
    if (value !== original) names[original] = value;
  }
  const previous = storage.getSettings(guild.id).commandNames ?? null;
  storage.setSetting(guild.id, 'commandNames', names);
  try {
    await syncGuild(client, guild);
    return null;
  } catch (error) {
    console.warn(`[rename ${guild.id}] ${error.message}`);
    storage.setSetting(guild.id, 'commandNames', previous);
    return { why: 'discord', name: error.message.slice(0, 300) };
  }
}

async function adminGuilds(client, userId) {
  const checks = client.guilds.cache.map(async (guild) => {
    const member = await guild.members.fetch(userId).catch(() => null);
    return member?.permissions.has(PermissionFlagsBits.Administrator) ? guild : null;
  });
  return (await Promise.all(checks)).filter(Boolean);
}

/** Exchanges the OAuth2 code and returns the Discord user id. */
async function discordUser(client, secret, code, redirectUri) {
  const token = await fetch('https://discord.com/api/oauth2/token', {
    method: 'POST',
    body: new URLSearchParams({
      client_id: client.user.id, client_secret: secret, grant_type: 'authorization_code',
      code, redirect_uri: redirectUri,
    }),
  });
  if (!token.ok) throw new Error(`Discord login failed (${token.status}). Check CLIENT_SECRET.`);
  const { access_token: access } = await token.json();
  const me = await fetch('https://discord.com/api/users/@me', { headers: { Authorization: `Bearer ${access}` } });
  if (!me.ok) throw new Error(`Discord login failed (${me.status}).`);
  return (await me.json()).id;
}

export function startDashboard(client, { port = 3000, clientSecret, publicUrl, getUserId = discordUser } = {}) {
  const site = publicUrl ? new URL(publicUrl) : null;
  // Logins over plain http on the internet could be stolen, so https is required.
  if (site && site.protocol !== 'https:') {
    console.error('[dashboard] PUBLIC_URL must start with https:// — dashboard not started.');
    return null;
  }
  const secure = site ? '; Secure' : '';
  const sessions = new Map();
  const states = new Map(); // OAuth2 state -> expiry
  const slug = hostSlug(client.user.username);

  const server = createServer(async (req, res) => {
    const nonce = randomBytes(16).toString('base64');
    const send = (status, body, headers = {}) => {
      res.writeHead(status, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy': `default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'; img-src 'self' blob: https://cdn.discordapp.com; form-action 'self'; frame-ancestors 'none'`,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        ...headers,
      });
      res.end(body);
    };
    const redirect = (location, headers) => send(303, '', { Location: location, ...headers });

    try {
      // Rejects other host names, which blocks DNS rebinding attacks.
      const actual = server.address().port;
      const hosts = ['localhost', '127.0.0.1', `${slug}.localhost`].map((h) => `${h}:${actual}`);
      if (!(site ? [site.host] : hosts).includes(req.headers.host)) {
        if (site) console.warn(`[dashboard] refused host "${req.headers.host}", PUBLIC_URL is ${site.host}`);
        return send(403, 'Forbidden');
      }

      const url = new URL(req.url, 'http://localhost');
      const lang = /(?:^|;\s*)lang=en\b/.test(req.headers.cookie ?? '') ? 'en' : 'ar';

      if (url.pathname === '/lang') {
        const next = url.searchParams.get('to') === 'en' ? 'en' : 'ar';
        return redirect('/', { 'Set-Cookie': `lang=${next}; Path=/; SameSite=Strict; Max-Age=31536000` });
      }

      const redirectUri = site ? `${site.origin}/callback` : `http://${req.headers.host}/callback`;
      const cookies = req.headers.cookie ?? '';
      const sid = /(?:^|;\s*)sid=([a-f0-9]{64})/.exec(cookies)?.[1];
      let session = sid && sessions.get(sid);
      if (session && session.expires < Date.now()) session = undefined;

      if (url.pathname === '/login') {
        for (const [key, expires] of states) if (expires < Date.now()) states.delete(key);
        if (states.size >= 1000) states.delete(states.keys().next().value);
        const state = randomBytes(16).toString('hex');
        states.set(state, Date.now() + 600_000);
        const query = new URLSearchParams({
          client_id: client.user.id, response_type: 'code', scope: 'identify', redirect_uri: redirectUri, state,
        });
        return redirect(`https://discord.com/oauth2/authorize?${query}`, {
          'Set-Cookie': `state=${state}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600${secure}`,
        });
      }
      if (url.pathname === '/callback') {
        const state = url.searchParams.get('state');
        const code = url.searchParams.get('code');
        // The state must match this browser's cookie, which blocks forged logins.
        if (!code || !states.delete(state) || !cookies.includes(`state=${state}`)) return redirect('/');
        const userId = await getUserId(client, clientSecret, code, redirectUri);
        const id = randomBytes(32).toString('hex');
        sessions.set(id, { userId, csrf: randomBytes(32).toString('hex'), expires: Date.now() + SESSION_MS });
        // A 200 page (not a redirect) so the Strict cookie is sent on the next navigation.
        return send(200, '<meta http-equiv="refresh" content="0;url=/"><a href="/">OK</a>', {
          'Set-Cookie': `sid=${id}; Path=/; HttpOnly; SameSite=Strict${secure}`,
        });
      }
      if (!session) return send(200, loginPage(lang));
      const { csrf } = session;
      const guilds = await adminGuilds(client, session.userId);

      let form;
      if (req.method === 'POST') {
        form = await readForm(req);
        if (form.get('csrf') !== csrf) return send(403, 'Forbidden');
      }

      if (url.pathname === '/logout' && form) {
        sessions.delete(sid);
        return redirect('/');
      }
      if (url.pathname === '/') return send(200, homePage(lang, client, guilds, csrf));

      const [, guildId, page = ''] = /^\/guild\/(\d+)(?:\/([a-z]+))?$/.exec(url.pathname) ?? [];
      const guild = guilds.find((g) => g.id === guildId); // admins only
      if (!guild) return send(404, 'Not found');

      if (form) {
        const from = PAGES.includes(form.get('page')) ? form.get('page') : '';
        let ok = true;
        if (page === 'rename') {
          const problem = await renameCommands(client, guild, form);
          const query = problem ? new URLSearchParams(problem) : 'saved=1';
          return redirect(`/guild/${guild.id}/commands?${query}`);
        }
        if (page === 'save') ok = await saveSettings(guild, form);
        else if (page === 'style') ok = saveStyle(guild, form);
        else if (page === 'test') ok = await sendTest(guild, form, session.userId);
        else if (page === 'clear') storage.clearWarnings(guild.id, form.get('userId'));
        else return send(404, 'Not found');
        return redirect(`/guild/${guild.id}${from ? `/${from}` : ''}?${ok ? 'saved' : 'error'}=1`);
      }

      if (page === 'image') {
        const kind = url.searchParams.get('kind') === 'goodbye' ? 'goodbye' : 'welcome';
        const image = readImage(storage.getSettings(guild.id)[`${kind}Style`]?.image);
        return image ? send(200, image.data, { 'Content-Type': IMAGE_TYPES[image.type] }) : send(404, 'Not found');
      }
      if (page && !PAGES.includes(page)) return send(404, 'Not found');
      const why = url.searchParams.get('why');
      const problem = ['invalid', 'duplicate', 'discord'].includes(why)
        ? { why, name: url.searchParams.get('name') ?? '' } : null;
      const status = url.searchParams.has('saved') ? 'saved' : url.searchParams.has('error') ? 'error' : null;
      return send(200, guildPage({ lang, client, guilds, guild, page, csrf, status, problem, nonce }));
    } catch (error) {
      console.error('[dashboard]', error);
      if (!res.headersSent) send(500, 'Error');
    }
  });

  server.on('error', (error) => console.error(`[dashboard] ${error.message}`));
  server.listen(port, site ? '0.0.0.0' : '127.0.0.1', () => {
    console.log(`Dashboard: ${site ? site.origin : `http://${slug}.localhost:${server.address().port}`}`);
  });
  return server;
}
