import { PermissionFlagsBits, PermissionsBitField, RESTJSONErrorCodes } from 'discord.js';

export const permissionNames = (bits) => new PermissionsBitField(bits).toArray().join(', ');

/** Returns the permissions in `required` that `granted` lacks (Administrator covers all). */
export function missingPermissions(granted, required = []) {
  return required.filter((perm) => !granted?.has(perm));
}

/** A member, or null if the user is not in the guild. Other API errors are re-thrown. */
export async function fetchMember(guild, userId) {
  try {
    return await guild.members.fetch(userId);
  } catch (error) {
    if ([RESTJSONErrorCodes.UnknownMember, RESTJSONErrorCodes.UnknownUser].includes(error.code)) return null;
    throw error;
  }
}

/**
 * Role hierarchy check. Returns an i18n error key, or null if the action is allowed.
 * `target` is null for users who are not in the server.
 */
export function checkHierarchy({ guild, moderator, bot, targetId, target }) {
  if (targetId === moderator.id) return 'error.self';
  if (targetId === bot.id) return 'error.botSelf';
  if (targetId === guild.ownerId) return 'error.owner';
  if (!target) return null;
  if (moderator.id !== guild.ownerId && moderator.roles.highest.comparePositionTo(target.roles.highest) <= 0) {
    return 'error.hierarchyUser';
  }
  if (bot.roles.highest.comparePositionTo(target.roles.highest) <= 0) return 'error.hierarchyBot';
  return null;
}

/** Resolves the target of a moderation command and applies the hierarchy check. */
export async function resolveTarget(interaction, userId) {
  const { guild } = interaction;
  const [target, moderator, bot] = await Promise.all([
    fetchMember(guild, userId),
    guild.members.fetch(interaction.user.id),
    guild.members.fetchMe(),
  ]);
  return { target, error: checkHierarchy({ guild, moderator, bot, targetId: userId, target }) };
}

const DANGEROUS = [
  'Administrator', 'ManageGuild', 'ManageRoles', 'ManageChannels', 'KickMembers', 'BanMembers',
  'ModerateMembers', 'ManageMessages', 'ManageThreads', 'ManageWebhooks', 'MentionEveryone',
  'ManageNicknames', 'ViewAuditLog', 'ManageGuildExpressions', 'ManageEvents', 'MoveMembers',
  'MuteMembers', 'DeafenMembers',
].map((name) => PermissionFlagsBits[name]);

/** Why a role can't be auto-assigned (i18n key), or null if it can. */
export function checkAutoRole(role, bot, moderator = null) {
  if (role.id === role.guild.id) return 'role.default';
  if (role.managed) return 'role.managed';
  if (DANGEROUS.some((perm) => role.permissions.has(perm, false))) return 'role.dangerous';
  if (bot.roles.highest.comparePositionTo(role) <= 0) return 'role.aboveBot';
  if (moderator && moderator.id !== role.guild.ownerId && moderator.roles.highest.comparePositionTo(role) <= 0) {
    return 'role.aboveUser';
  }
  return null;
}
