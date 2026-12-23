import { Events, ActivityType } from 'discord.js';
import { syncAll } from '../utils/commandSync.js';
import { startTimers } from '../utils/timers.js';
import { startDashboard } from '../dashboard/server.js';

export default {
  name: Events.ClientReady,
  once: true,
  async execute(client) {
    console.log(`Logged in as ${client.user.tag} — ${client.guilds.cache.size} server(s), ${client.commands.size} commands.`);
    client.user.setActivity('/help | مساعدة', { type: ActivityType.Watching });

    startTimers(client);
    await syncAll(client);

    if (process.env.DASHBOARD !== 'off') {
      if (!process.env.CLIENT_SECRET) {
        console.log('Dashboard off: add CLIENT_SECRET to .env to enable Discord login.');
        return;
      }
      const { PUBLIC_URL, SERVER_PORT, PORT, DASHBOARD_PORT, CLIENT_SECRET } = process.env;
      // Hosting services tell the app which port to use (SERVER_PORT or PORT).
      const port = Number((PUBLIC_URL && (SERVER_PORT || PORT)) || DASHBOARD_PORT) || 3000;
      startDashboard(client, { port, clientSecret: CLIENT_SECRET, publicUrl: PUBLIC_URL });
    }
  },
};
