/**
 * Future slash command discovery support
 *
 * This module is prepared for when Claude Code exposes slash command discovery APIs.
 * Slash commands are user-defined shortcuts that execute specific actions.
 *
 * They can come from:
 * - User config: ~/.claude/commands/
 * - Project config: .claude/commands/
 * - Plugins: bundled in plugin directories
 */

export interface SlashCommand {
	name: string;
	description: string;
	plugin?: string;
	scope: 'user' | 'project' | 'plugin';
}

/**
 * Discover available slash commands
 * TODO: Implement when Claude Code exposes command discovery
 */
export async function discover_commands(): Promise<SlashCommand[]> {
	// Placeholder for future implementation
	// Will scan:
	// - ~/.claude/commands/*.md
	// - .claude/commands/*.md
	// - plugin commands/ directories
	return [];
}

/**
 * Get command by name
 */
export async function get_command(
	name: string,
): Promise<SlashCommand | null> {
	const commands = await discover_commands();
	return commands.find((c) => c.name === name) || null;
}

/**
 * Count total commands available
 */
export async function count_commands(): Promise<number> {
	const commands = await discover_commands();
	return commands.length;
}
