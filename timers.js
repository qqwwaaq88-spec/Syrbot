// Reminders and giveaways are stored, so they survive restarts.
import { storage } from './storage.js';

export function addTimer(guildId, timer) {
  const data = storage.guildData(guildId);
  (data.timers ??= []).push(timer);
  storage.save();
}

const pickWinners = (entries, count) => {
  const pool = [...entries];
  return Array.from({ length: Math.min(count, pool.length) },
    () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
};

async function finish(guild, timer) {
  const channel = await guild.channels.fetch(timer.channelId);
  if (timer.type === 'remind') {
    await channel.send({ content: `⏰ <@${timer.userId}>: ${timer.text}`, allowedMentions: { users: [timer.userId] } });
  } else {
    const winners = pickWinners(timer.entries, timer.winners);
    await channel.send({
      content: winners.length
        ? `🎉 **${timer.prize}** — الفائزون | Winners: ${winners.map((id) => `<@${id}>`).join(' ')}`
        : `🎁 **${timer.prize}** — لا يوجد مشاركون | No entries.`,
      allowedMentions: { users: winners },
    });
  }
}

export function startTimers(client) {
  setInterval(async () => {
    for (const guild of client.guilds.cache.values()) {
      const data = storage.load().guilds[guild.id];
      const due = data?.timers?.filter((t) => t.at <= Date.now()) ?? [];
      if (!due.length) continue;
      data.timers = data.timers.filter((t) => !due.includes(t));
      storage.save();
      for (const timer of due) await finish(guild, timer).catch((e) => console.warn(`[timer] ${e.message}`));
    }
  }, 10_000).unref();
}
