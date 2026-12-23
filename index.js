import { Client, GatewayIntentBits, Partials, Events } from 'discord.js';
import { loadCommands, loadEvents } from './utils/loaders.js';
import { storage } from './utils/storage.js';

const { DISCORD_TOKEN, ENABLE_MESSAGE_CONTENT } = process.env;
if (!DISCORD_TOKEN) {
  console.error('DISCORD_TOKEN is missing. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

const intents = [
  GatewayIntentBits.Guilds,
  GatewayIntentBits.GuildMembers, // privileged: join/leave events
  GatewayIntentBits.GuildMessages, // message events
  GatewayIntentBits.GuildVoiceStates, // voice logs (not privileged)
];
if (ENABLE_MESSAGE_CONTENT === 'true') intents.push(GatewayIntentBits.MessageContent); // privileged

const client = new Client({
  intents,
  // Lets us receive events for members and messages that are not cached.
  partials: [Partials.GuildMember, Partials.Message, Partials.Channel],
  allowedMentions: { parse: [] }, // never ping by accident
});

storage.load(); // fail fast if the data file is corrupted
client.commands = await loadCommands();
await loadEvents(client);

client.on(Events.Error, (error) => console.error('[client error]', error));
client.on(Events.Warn, (message) => console.warn('[client warn]', message));
process.on('unhandledRejection', (error) => console.error('[unhandledRejection]', error));
process.on('uncaughtException', (error) => {
  console.error('[uncaughtException]', error);
  process.exit(1); // state is unknown: let the process manager restart us
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, async () => {
    console.log(`${signal} received, shutting down.`);
    await client.destroy();
    process.exit(0);
  });
}

try {
  await client.login(DISCORD_TOKEN);
} catch (error) {
  console.error('Login failed. Check the token and the privileged intents in the portal.', error.message);
  process.exit(1);
}
