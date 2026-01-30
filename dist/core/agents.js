/**
 * Future sub-agent discovery support
 *
 * This module is prepared for when Claude Code exposes sub-agent discovery APIs.
 * Sub-agents are specialized AI assistants that can be invoked for specific tasks.
 *
 * They can come from:
 * - User config: ~/.claude/agents/
 * - Project config: .claude/agents/
 * - Plugins: bundled in plugin directories
 */
/**
 * Discover available sub-agents
 * TODO: Implement when Claude Code exposes agent discovery
 */
export async function discover_agents() {
    // Placeholder for future implementation
    // Will scan:
    // - ~/.claude/agents/*.yaml
    // - .claude/agents/*.yaml
    // - plugin agents/ directories
    return [];
}
/**
 * Get agent by name
 */
export async function get_agent(name) {
    const agents = await discover_agents();
    return agents.find((a) => a.name === name) || null;
}
/**
 * Count total agents available
 */
export async function count_agents() {
    const agents = await discover_agents();
    return agents.length;
}
//# sourceMappingURL=agents.js.map