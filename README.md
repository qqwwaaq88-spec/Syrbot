# Bilingual Discord Bot (العربية / English)

discord.js 14, ES Modules, JSON storage.

## Setup

### 1. Requirements
Node.js **22.12 or newer** (a current LTS release is recommended).

### 2. Create the application
1. Open <https://discord.com/developers/applications> and click **New Application**.
2. **General Information:** copy the **Application ID** (`CLIENT_ID`).
3. **Bot:** click **Reset Token** and copy it (`DISCORD_TOKEN`). Never share or commit it.

### 3. Gateway intents (Bot > Privileged Gateway Intents)

| Intent | Privileged | Why | Portal |
|---|---|---|---|
| Guilds | No | Servers, channels, roles | Nothing to do |
| Server Members | **Yes** | Join/leave events, welcome, auto-role | **Enable** |
| Guild Messages | No | Message delete events | Nothing to do |
| Message Content | **Yes** | Text of deleted messages in logs | Optional: enable, then set `ENABLE_MESSAGE_CONTENT=true` |

If the code requests a privileged intent that is off in the portal, login fails with "Used disallowed intents".
Verified bots also need Discord's approval for privileged intents.

### 4. Invite the bot
Replace `CLIENT_ID` in this URL:

```
https://discord.com/oauth2/authorize?client_id=CLIENT_ID&scope=bot+applications.commands&permissions=1494917147670
```

Then, in **Server Settings > Roles**, drag the bot's role **above** every role it should moderate or assign.

### 5. Configure and run
```bash
npm install
cp .env.example .env     # Windows: copy .env.example .env
# edit .env: DISCORD_TOKEN, CLIENT_ID, and optionally GUILD_ID
npm run deploy           # register slash commands
npm start
```

- `GUILD_ID` set: commands are registered to that server only and appear at once (use while testing).
  Get it with User Settings > Advanced > Developer Mode, then right-click the server > Copy Server ID.
- `GUILD_ID` empty: global commands, for every server.
- Switching from guild to global? Run `npm run deploy:clear` **with `GUILD_ID` still set** first, or commands show twice.
- Run `npm run deploy` again only when command definitions change.

### 6. First configuration in Discord
```
/setlogs #mod-log
/setwelcome #welcome
/setgoodbye #goodbye
/setautorole @Member
/language language:العربية scope:Server
/welcome-test
```

## Behaviour worth knowing
- **Language:** personal choice, then server default, then English. Set with `/language`. Welcome and goodbye
  messages always show both languages; logs use the server language. Command descriptions show both,
  because Discord has no Arabic command localization.
- **Who can run what:** commands are hidden from members without the matching permission. `/setlogs` is
  administrator only, because logs can reveal deleted messages from private channels. Keep the log channel private.
- **Deleted messages:** messages sent before the bot started are not cached, so author and text show as unknown.
  `/clear` is logged as one summary entry.
- **/clear:** skips pinned messages and messages older than 14 days. With a user filter it searches the last 100.
- **/lock:** denies sending and thread creation for @everyone and allows roles that have Manage Messages,
  Moderate Members or Manage Channels. `/unlock` restores the previous values. Other roles that already have an
  explicit "allow" in that channel can still send.
- **Auto-role:** roles with moderation or admin permissions are refused. It is not given to bots.
- **Extras beyond the request:** `/language` and `/setgoodbye`.
- **Turning a feature off:** run `/setwelcome`, `/setgoodbye`, `/setautorole` or `/setlogs` with no value.

## Dashboard
Log in with Discord; only server Administrators get access, checked on every request.
1. Developer Portal > OAuth2: copy the Client Secret into `CLIENT_SECRET` in `.env`.
2. Add the redirects `http://localhost:3000/callback` and `http://syr-bot.localhost:3000/callback`
   (use the host name printed at startup).
3. Start the bot and open the printed address. It listens on 127.0.0.1 only.

Command names can be changed per server on the Commands page.

## Text commands
Type `-ping`, `-ban @user reason`, or a renamed command's name. Replying to a message targets its author.
Needs the Message Content intent. The same permission checks apply; replies are visible to the channel.

## Registering commands
The bot registers commands for each server when it starts. `npm run deploy` is no longer needed.

## Protection
`/anti-link` and `/automod` need the Message Content intent and `ENABLE_MESSAGE_CONTENT=true`.

## Production
- Run one instance only: the JSON store is not meant to be shared between processes or shards.
- Keep the `data/` folder on persistent disk and back it up.
- Restart automatically, for example `npm i -g pm2 && pm2 start npm --name discord-bot -- start`.

## Project layout
```
src/
  index.js              client, intents, loaders, error handlers
  deploy-commands.js    slash command registration
  commands/{moderation,welcome,utility}/
  events/               ready, interactionCreate, guildMemberAdd/Remove, messageDelete
  locales/              en.js, ar.js (all user-facing text)
  utils/                i18n, permissions, storage, logging, lock, welcome, helpers
test/                   npm test
```

---

## الإعداد باختصار

1. ثبّت Node.js بإصدار 22.12 أو أحدث.
2. أنشئ تطبيقًا في بوابة مطوري ديسكورد، وانسخ معرّف التطبيق ورمز البوت.
3. فعّل **Server Members Intent**، وفعّل **Message Content Intent** إن أردت تسجيل نص الرسائل المحذوفة.
4. ادعُ البوت بالرابط أعلاه، ثم ارفع رتبته فوق الرتب التي سيديرها.
5. انسخ `.env.example` إلى `.env` واملأ القيم، ثم نفّذ:

```bash
npm install
npm run deploy
npm start
```

6. داخل ديسكورد استخدم `/setlogs` و`/setwelcome` و`/setautorole` و`/language`.

## Welcome design, split logs
- **Dashboard → Welcome**: title, text, footer, colour, small image, large uploaded image (PNG/JPG/GIF/WEBP, 8MB), live preview, test button. Placeholders: `{user} {username} {server} {count} {created}`. The bot needs **Attach Files** in that channel for the large image.
- **Dashboard → Logs** (or `/setlogs type:`): a separate channel for messages, voice, channels/roles, members, moderation. Empty ones use the general channel.
- Voice logs show join, leave and move; Discord's event does not say who moved or disconnected a member.

## Hosting (code on GitHub, bot on a host)
1. Push this folder to a **private** GitHub repository. `.gitignore` keeps `.env` and `data/` out.
2. On the host, import the repository (entry file `index.js`, Node 22.12+) and add the values from `.env` as environment variables.
3. For the dashboard, set `PUBLIC_URL=https://your-address` and add `https://your-address/callback` under OAuth2 > Redirects.
4. Stop any other copy of the bot: two copies with one token answer twice.
