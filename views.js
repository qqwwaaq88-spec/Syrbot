import { ChannelType } from 'discord.js';
import { storage } from '../utils/storage.js';
import { commandName } from '../utils/commandSync.js';
import { LOG_TYPES } from '../utils/modlog.js';
import { DEFAULT_COLORS } from '../utils/welcome.js';
import { STYLE, SCRIPT } from './theme.js';

const AUTHOR = 'JAMIL';

export const PAGES = ['welcome', 'logs', 'protection', 'warnings', 'settings', 'commands'];

const TEXT = {
  ar: {
    overview: 'نظرة عامة', welcome: 'الترحيب والمغادرة', logs: 'السجلات', warnings: 'الإشراف',
    settings: 'الإعدادات', commands: 'الأوامر', servers: 'السيرفرات', members: 'الأعضاء', ping: 'سرعة الاتصال',
    joins: 'دخول الأعضاء', leaves: 'خروج الأعضاء', messages: 'الرسائل', week: 'آخر 7 أيام', today: 'اليوم',
    features: 'الميزات', welcomeDesc: 'رسائل ترحيب ووداع ورتبة تلقائية للأعضاء الجدد.',
    logsDesc: 'تسجيل الدخول والخروج والرسائل المحذوفة وإجراءات المشرفين.',
    warningsDesc: 'عرض تحذيرات الأعضاء ومسحها.', settingsDesc: 'لغة البوت في هذا السيرفر.',
    commandsDesc: 'كل أوامر البوت.', language: 'لغة البوت', welcomeChannelId: 'قناة الترحيب',
    goodbyeChannelId: 'قناة الوداع', logChannelId: 'قناة السجلات (اجعلها خاصة بالإدارة)',
    autoRoleId: 'رتبة الأعضاء الجدد', off: 'متوقف', save: 'حفظ التغييرات', saved: '✅ تم الحفظ',
    error: '❌ لم يُحفظ. تحقق من صلاحيات البوت في القناة، ومن ترتيب رتبته.',
    protection: 'الحماية', protectionDesc: 'السبام والروابط والغزو وفلتر الكلمات.', antiSpam: 'مكافحة السبام',
    antiLink: 'منع الروابط', antiRaid: 'مكافحة الغزو', automod: 'فلتر الكلمات', on: 'مفعّل',
    badWords: 'الكلمات الممنوعة (افصل بفاصلة)', login: 'الدخول بحساب ديسكورد', logout: 'خروج',
    onlyAdmin: 'اللوحة لمن يملك صلاحية Administrator فقط.', noServers: 'لا يوجد سيرفر أنت فيه Administrator.',
    renameHint: 'اكتب الاسم الجديد ثم احفظ. في الشات: اكتب الاسم الجديد مباشرة، أو - قبل أي أمر، مثل -ping',
    invalid: '❌ اسم غير مقبول (حروف وأرقام و - و _ فقط، حتى 32):', duplicate: '❌ هذا الاسم مكرر لأمرين:',
    discord: '❌ رفض ديسكورد الحفظ:',
    by: 'صُنع بواسطة', dashboardOf: 'لوحة تحكم', hello: 'أهلًا بك في لوحة', style_welcome: 'شكل رسالة الترحيب',
    style_goodbye: 'شكل رسالة الوداع', titleField: 'العنوان', message: 'نص الرسالة (اتركه فارغًا للنص الافتراضي)',
    footer: 'النص السفلي', color: 'اللون', thumbnail: 'الصورة الصغيرة', thumbUser: 'صورة العضو', thumbServer: 'صورة السيرفر',
    image: 'الصورة الكبيرة (PNG / JPG / GIF / WEBP حتى 8MB)', removeImage: 'حذف الصورة الحالية', mention: 'منشن العضو',
    variables: 'متغيرات تكتبها في النص:', preview: 'معاينة', test: 'إرسال تجربة إلى القناة', channels: 'القنوات والرتبة',
    logGeneral: 'القناة العامة (لكل ما ليس له قناة خاصة)', log_messages: '💬 الرسائل: حذف وتعديل',
    log_voice: '🔊 الصوت: دخول وخروج وسحب وكتم', log_channels: '🛠️ الرومات والرتب: إنشاء وحذف وتعديل',
    log_members: '👤 الأعضاء: دخول وخروج وتعديل', log_moderation: '🛡️ الإشراف: طرد وحظر وتحذير', useGeneral: 'القناة العامة',
    none: 'لا توجد تحذيرات', clear: 'مسح التحذيرات', online: 'متصل', choose: 'اختر سيرفرًا',
  },
  en: {
    overview: 'Overview', welcome: 'Welcome & goodbye', logs: 'Logs', warnings: 'Moderation',
    settings: 'Settings', commands: 'Commands', servers: 'Servers', members: 'Members', ping: 'Latency',
    joins: 'Members joined', leaves: 'Members left', messages: 'Messages', week: 'Last 7 days', today: 'today',
    features: 'Features', welcomeDesc: 'Welcome and goodbye messages, and a role for new members.',
    logsDesc: 'Joins, leaves, deleted messages and moderator actions.',
    warningsDesc: "View and clear members' warnings.", settingsDesc: "The bot's language in this server.",
    commandsDesc: 'Every bot command.', language: 'Bot language', welcomeChannelId: 'Welcome channel',
    goodbyeChannelId: 'Goodbye channel', logChannelId: 'Log channel (keep it private)',
    autoRoleId: 'Role for new members', off: 'Off', save: 'Save changes', saved: '✅ Saved',
    error: "❌ Not saved. Check the bot's channel permissions and role position.",
    protection: 'Protection', protectionDesc: 'Spam, links, raids and the word filter.', antiSpam: 'Anti-spam',
    antiLink: 'Anti-link', antiRaid: 'Anti-raid', automod: 'Word filter', on: 'On',
    badWords: 'Blocked words (comma separated)', login: 'Log in with Discord', logout: 'Log out',
    onlyAdmin: 'Only server Administrators can use this dashboard.', noServers: 'You are not Administrator in any server.',
    renameHint: 'Type a new name and save. In chat, type the new name, or - before any command, e.g. -ping',
    invalid: '❌ Name not allowed (letters, numbers, - and _ only, up to 32):', duplicate: '❌ Two commands have this name:',
    discord: '❌ Discord refused:',
    by: 'Made by', dashboardOf: 'Dashboard of', hello: 'Welcome to the dashboard of', style_welcome: 'Welcome message design',
    style_goodbye: 'Goodbye message design', titleField: 'Title', message: 'Message (empty = default text)',
    footer: 'Footer', color: 'Colour', thumbnail: 'Small image', thumbUser: 'Member avatar', thumbServer: 'Server icon',
    image: 'Large image (PNG / JPG / GIF / WEBP up to 8MB)', removeImage: 'Remove current image', mention: 'Mention the member',
    variables: 'Variables you can type:', preview: 'Preview', test: 'Send a test to the channel', channels: 'Channels and role',
    logGeneral: 'General channel (for anything without its own)', log_messages: '💬 Messages: delete and edit',
    log_voice: '🔊 Voice: join, leave, move, mute', log_channels: '🛠️ Channels and roles: create, delete, edit',
    log_members: '👤 Members: join, leave, update', log_moderation: '🛡️ Moderation: kick, ban, warn', useGeneral: 'General channel',
    none: 'No warnings', clear: 'Clear warnings', online: 'Online', choose: 'Choose a server',
  },
};

const ICONS = { overview: '▦', welcome: '👋', logs: '📋', warnings: '🛡️', settings: '⚙️', commands: '⌨️', protection: '🔰' };

const escape = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const hidden = (name, value) => `<input type="hidden" name="${name}" value="${escape(value)}">`;
const image = (url, name, cls) => url
  ? `<img class="${cls}" src="${escape(url)}" alt="">`
  : `<span class="${cls} letter">${escape([...name][0] ?? '?')}</span>`;

function layout({ lang, title, nav = '', body, nonce }) {
  const t = TEXT[lang];
  const other = lang === 'ar' ? ['en', 'English'] : ['ar', 'العربية'];
  return `<!doctype html><html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)} • ${AUTHOR}</title>
<style>${STYLE}</style></head><body><div class="bg"><i></i><i></i><i></i></div>${nav ? '<input type="checkbox" id="menu">' : ''}
<header class="top">${nav ? '<label for="menu" class="burger">☰</label>' : ''}
<b>${escape(title)}</b><span class="brand">${AUTHOR}</span><a class="chip" href="/lang?to=${other[0]}">${other[1]}</a></header>
${nav}<main>${body}<footer>${t.by} <span class="brand">${AUTHOR}</span> ⚡</footer></main>
${nonce ? `<script nonce="${nonce}">${SCRIPT}</script>` : ''}</body></html>`;
}

const serverLinks = (guilds, activeId) => guilds.map((g) =>
  `<a href="/guild/${g.id}"${g.id === activeId ? ' class="active"' : ''}>${image(g.iconURL({ size: 64 }), g.name, 'mini')}
<span class="name">${escape(g.name)}</span></a>`).join('');

export function loginPage(lang) {
  const t = TEXT[lang];
  return layout({ lang, title: 'Dashboard', body:
    `<div class="card center"><div class="logo">${AUTHOR[0]}</div><h1 class="brand">${AUTHOR}</h1>
<p>${t.hello} ${AUTHOR}</p><p>${t.onlyAdmin}</p><a class="login" href="/login">${t.login}</a></div>` });
}

export function homePage(lang, client, guilds, csrf) {
  const t = TEXT[lang];
  const cards = guilds.map((g) => `<a class="card row" href="/guild/${g.id}">
${image(g.iconURL({ size: 128 }), g.name, 'avatar')}<div><b>${escape(g.name)}</b><p>${t.members}: ${g.memberCount}</p></div></a>`).join('');
  return layout({ lang, title: client.user.username, body: `<div class="card hero"><div class="logo">${AUTHOR[0]}</div><div><b>${t.dashboardOf} <span class="brand">${AUTHOR}</span></b><p>${escape(client.user.username)}</p></div></div><h3>${t.choose}</h3>${cards || `<p>${t.noServers}</p>`}
<form method="post" action="/logout">${hidden('csrf', csrf)}<button>${t.logout}</button></form>` });
}

/** Smooth area chart for a list of numbers. */
function chart(values, color, id) {
  const max = Math.max(...values, 1);
  const points = values.map((v, i) => [(i * 300) / (values.length - 1), 74 - (v / max) * 66]);
  const line = points.slice(1).reduce((path, [x, y], i) => {
    const [px, py] = points[i];
    const mid = (px + x) / 2;
    return `${path} C${mid},${py} ${mid},${y} ${x},${y}`;
  }, `M${points[0]}`);
  return `<svg viewBox="0 0 300 80" preserveAspectRatio="none" dir="ltr"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="${color}" stop-opacity=".55"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
<path d="${line} L300,80 L0,80Z" fill="url(#${id})"/><path class="draw" pathLength="1" d="${line}" fill="none" stroke="${color}" stroke-width="2.5"/></svg>`;
}

export function guildPage({ lang, client, guilds, guild, page, csrf, status, problem, nonce }) {
  const t = TEXT[lang];
  const settings = storage.getSettings(guild.id);
  const warned = Object.keys(storage.load().guilds[guild.id]?.warnings ?? {});
  const current = page || 'overview';
  const link = (key) => `/guild/${guild.id}${key === 'overview' ? '' : `/${key}`}`;

  const nav = `<nav><div class="owner"><div class="logo">${AUTHOR[0]}</div><div><b class="brand">${AUTHOR}</b><p>${t.dashboardOf} ${AUTHOR}</p></div></div><small>${t.features}</small>${['overview', ...PAGES].map((key) =>
    `<a href="${link(key)}"${key === current ? ' class="active"' : ''}><span>${ICONS[key]}</span>${t[key]}</a>`).join('')}
<small>${t.servers}</small>${serverLinks(guilds, guild.id)}</nav>`;

  const option = (value, label, selected) =>
    `<option value="${escape(value)}"${value === selected ? ' selected' : ''}>${escape(label)}</option>`;
  const select = (name, options) =>
    `<label for="${name}">${t[name]}</label><select id="${name}" name="${name}">${options}</select>`;
  const textOptions = (types, selected) => [...guild.channels.cache.filter((c) => types.includes(c.type)).values()]
    .sort((a, b) => a.rawPosition - b.rawPosition)
    .map((c) => option(c.id, `# ${c.name}`, selected)).join('');
  const channels = (key, types) => select(key, option('', t.off, settings[key] ?? '') + textOptions(types, settings[key]));
  const form = (fields) => `<form class="card" method="post" action="/guild/${guild.id}/save">
${hidden('csrf', csrf)}${hidden('page', page)}${fields}<button>${t.save}</button></form>`;

  const textTypes = [ChannelType.GuildText, ChannelType.GuildAnnouncement];
  const styleEditor = (kind) => {
    const style = settings[`${kind}Style`] ?? {};
    const color = style.color ?? DEFAULT_COLORS[kind];
    const id = (name) => `${kind}_${name}`;
    const src = style.image ? `/guild/${guild.id}/image?kind=${kind}` : '';
    const input = (name, label, max) => `<label for="${id(name)}">${label}</label>
<input type="text" id="${id(name)}" name="${name}" data-bind="${name}" maxlength="${max}" value="${escape(style[name] ?? '')}">`;
    return `<h3>${t[`style_${kind}`]}</h3><div class="editor" data-server="${escape(guild.name)}" data-count="${Number(guild.memberCount)}">
<form class="card" method="post" enctype="multipart/form-data" action="/guild/${guild.id}/style">
${hidden('csrf', csrf)}${hidden('page', 'welcome')}${hidden('kind', kind)}
${input('title', t.titleField, 200)}
<label for="${id('message')}">${t.message}</label>
<textarea id="${id('message')}" name="message" data-bind="message" rows="5" maxlength="2000">${escape(style.message ?? '')}</textarea>
<p>${t.variables} <code dir="ltr">{user} {username} {server} {count} {created}</code></p>
${input('footer', t.footer, 200)}
<label for="${id('color')}">${t.color}</label><input type="color" id="${id('color')}" name="color" data-bind="color" value="${escape(color)}">
<label for="${id('thumbnail')}">${t.thumbnail}</label><select id="${id('thumbnail')}" name="thumbnail">
${[['user', t.thumbUser], ['server', t.thumbServer], ['none', t.off]].map(([v, l]) => option(v, l, style.thumbnail ?? 'user')).join('')}</select>
<label for="${id('image')}">${t.image}</label><input type="file" id="${id('image')}" name="image" accept="image/png,image/jpeg,image/gif,image/webp">
${style.image ? `<label class="check"><input type="checkbox" name="removeImage"> ${t.removeImage}</label>` : ''}
${kind === 'welcome' ? `<label class="check"><input type="checkbox" name="mention"${style.mention === false ? '' : ' checked'}> ${t.mention}</label>` : ''}
<p>${t.preview}</p><div class="embed" style="border-color:${escape(color)}"><b data-show="title" dir="auto">${escape(style.title ?? '')}</b>
<div data-show="message" dir="auto" data-empty="…">${escape(style.message || '…')}</div>
<img data-show="image" alt=""${src ? ` src="${src}"` : ' hidden'}><small data-show="footer" dir="auto">${escape(style.footer ?? '')}</small></div>
<button>${t.save}</button></form>
<form method="post" action="/guild/${guild.id}/test">${hidden('csrf', csrf)}${hidden('page', 'welcome')}${hidden('kind', kind)}
<button class="ghost">📨 ${t.test}</button></form></div>`;
  };
  const views = {
    overview() {
      const days = storage.getStats(guild.id);
      const ping = client.ws.ping < 0 ? '—' : `${Math.round(client.ws.ping)} ms`;
      const graphs = [['joins', '#22c55e'], ['leaves', '#ef4444'], ['messages', '#7c3aed']].map(([key, color]) => {
        const values = days.map((day) => day[key]);
        return `<div class="card"><p>${t[key]} (${t.today})</p><span class="big">${values.at(-1)}</span>
<p>${t.week}: ${values.reduce((a, b) => a + b, 0)}</p>${chart(values, color, key)}</div>`;
      }).join('');
      const active = {
        welcome: settings.welcomeChannelId || settings.goodbyeChannelId || settings.autoRoleId,
        logs: settings.logChannelId || Object.keys(settings.logChannels ?? {}).length, protection: settings.antiSpam || settings.antiLink || settings.antiRaid || settings.automod, warnings: true, settings: true, commands: true,
      };
      const features = PAGES.map((key) => `<a class="card row" href="${link(key)}"><span class="icon">${ICONS[key]}</span>
<div><b>${t[key]}</b><p>${t[`${key}Desc`]}</p></div><span class="dot${active[key] ? ' on' : ''}"></span></a>`).join('');
      return `<div class="card hero">${image(client.user.displayAvatarURL({ size: 128 }), client.user.username, 'avatar')}
<div><b>${escape(client.user.username)}</b><p><span class="live"></span> ${t.online}</p><p>${t.by} <span class="brand">${AUTHOR}</span></p></div></div>
<div class="stats"><div class="card"><p>${t.members}</p><span class="big" data-count="${Number(guild.memberCount)}">${guild.memberCount}</span></div>
<div class="card"><p>${t.ping}</p><span class="big" dir="ltr">${ping}</span></div></div>${graphs}<h3>${t.features}</h3>${features}`;
    },
    welcome() {
      const roles = option('', t.off, settings.autoRoleId ?? '') +
        [...guild.roles.cache.filter((r) => r.id !== guild.id && !r.managed).values()]
          .sort((a, b) => b.position - a.position)
          .map((r) => option(r.id, r.name, settings.autoRoleId)).join('');
      return `${['welcome', 'goodbye'].map(styleEditor).join('')}<h3>${t.channels}</h3>` +
        form(channels('welcomeChannelId', textTypes) + channels('goodbyeChannelId', textTypes) + select('autoRoleId', roles));
    },
    logs() {
      const general = `<label for="logChannelId">${t.logGeneral}</label><select id="logChannelId" name="logChannelId">${
        option('', t.off, settings.logChannelId ?? '')}${textOptions([ChannelType.GuildText], settings.logChannelId)}</select>`;
      const own = LOG_TYPES.map((type) => `<label for="log_${type}">${t[`log_${type}`]}</label>
<select id="log_${type}" name="log_${type}">${option('', t.useGeneral, settings.logChannels?.[type] ?? '')}${
        textOptions([ChannelType.GuildText], settings.logChannels?.[type])}</select>`).join('');
      return form(general + own);
    },
    settings: () => form(select('language',
      option('ar', 'العربية', settings.language ?? 'en') + option('en', 'English', settings.language ?? 'en'))),
    warnings() {
      return warned.map((userId) => {
        const name = guild.members.cache.get(userId)?.user.username ?? userId;
        const list = storage.getWarnings(guild.id, userId);
        return `<form class="card" method="post" action="/guild/${guild.id}/clear">
<b>${escape(name)} (${list.length})</b>${list.slice(-5).reverse().map((w) => `<p>${escape(w.reason)}</p>`).join('')}
${hidden('csrf', csrf)}${hidden('page', 'warnings')}${hidden('userId', userId)}<button>${t.clear}</button></form>`;
      }).join('') || `<div class="card"><p>${t.none}</p></div>`;
    },
    protection: () => form(['antiSpam', 'antiLink', 'antiRaid', 'automod'].map((key) =>
      select(key, option('', t.off, settings[key] ? 'on' : '') + option('on', t.on, settings[key] ? 'on' : ''))).join('') +
      `<label for="badWords">${t.badWords}</label><input type="text" id="badWords" name="badWords" value="${escape((settings.badWords ?? []).join(', '))}">`),
    commands: () => `<p>${t.renameHint}</p><form method="post" action="/guild/${guild.id}/rename">
${hidden('csrf', csrf)}${hidden('page', page)}${client.commands.map((c) => `<div class="card">
<code dir="ltr">/${c.data.name}</code><p>${escape(c.data.description)}</p>
<input type="text" name="name_${c.data.name}" value="${escape(commandName(guild.id, c.data.name))}" maxlength="32"></div>`).join('')}
<button>${t.save}</button></form>`,
  };

  return layout({
    lang, nav, title: guild.name, nonce,
    body: `${problem ? `<p class="notice">${t[problem.why]} <bdi>${escape(problem.name)}</bdi></p>` : ''}${status ? `<p class="notice">${t[status]}</p>` : ''}<h3>${t[current]}</h3>${views[current]()}`,
  });
}
