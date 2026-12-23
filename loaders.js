import { readdir } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { Collection, PermissionFlagsBits } from 'discord.js';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function jsFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true, recursive: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.js'))
    .map((entry) => path.join(entry.parentPath, entry.name))
    .sort();
}

export async function loadCommands() {
  const commands = new Collection();
  for (const file of await jsFiles(path.join(SRC, 'commands'))) {
    const { default: exported } = await import(pathToFileURL(file).href);
    for (const command of [exported].flat()) {
      if (!command?.data || !command?.execute) throw new Error(`Invalid command file: ${file}`);
      if (commands.has(command.data.name)) throw new Error(`Duplicate command: ${command.data.name}`);
      command.category = path.basename(path.dirname(file));
      // Every command that needs any permission is for Administrators only.
      if (command.userPermissions?.length) {
        command.userPermissions = [PermissionFlagsBits.Administrator];
        command.data.setDefaultMemberPermissions(PermissionFlagsBits.Administrator);
      }
      commands.set(command.data.name, command);
    }
  }
  return commands;
}

export async function loadEvents(client) {
  for (const file of await jsFiles(path.join(SRC, 'events'))) {
    const { default: event } = await import(pathToFileURL(file).href);
    const run = async (...args) => {
      try {
        await event.execute(...args);
      } catch (error) {
        console.error(`[event ${event.name}]`, error);
      }
    };
    client[event.once ? 'once' : 'on'](event.name, run);
  }
}
