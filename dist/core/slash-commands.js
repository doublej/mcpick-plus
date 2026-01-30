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
/**
 * Discover available slash commands
 * TODO: Implement when Claude Code exposes command discovery
 */
export async function discover_commands() {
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
export async function get_command(name) {
    const commands = await discover_commands();
    return commands.find((c) => c.name === name) || null;
}
/**
 * Count total commands available
 */
export async function count_commands() {
    const commands = await discover_commands();
    return commands.length;
}
//# sourceMappingURL=slash-commands.js.map