import { readFile } from 'node:fs/promises';
import { discover_agents, type AgentScope } from '../core/agents.js';
import { read_claude_config } from '../core/config.js';
import { discover_plugins } from '../core/plugins.js';
import { list_profiles, load_profile } from '../core/profile.js';
import { get_merged_servers } from '../data/catalog.js';
import type { McpServerBase } from '../types.js';
import {
	get_claude_config_path,
	get_current_project_path,
	get_local_settings_path,
	get_mcpick_dir,
	get_project_mcp_json_path,
	get_server_registry_path,
} from '../utils/paths.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type ScopeServers = Record<string, McpServerBase>;

async function read_json_safe(
	path: string,
): Promise<Record<string, unknown>> {
	try {
		return JSON.parse(await readFile(path, 'utf-8'));
	} catch {
		return {};
	}
}

function server_names(servers: ScopeServers): string[] {
	return Object.keys(servers);
}

async function read_scope_servers(
	path: string,
): Promise<ScopeServers> {
	const data = await read_json_safe(path);
	return (data.mcpServers ?? {}) as ScopeServers;
}

// ---------------------------------------------------------------------------
// Build
// ---------------------------------------------------------------------------

async function build_full_overview(): Promise<string> {
	const project_path = get_project_mcp_json_path();
	const local_path = get_local_settings_path();
	const user_path = get_claude_config_path();

	const [
		project_servers,
		local_servers,
		user_config,
		agents,
		plugins,
		catalog,
		profiles,
	] = await Promise.all([
		read_scope_servers(project_path),
		read_scope_servers(local_path),
		read_claude_config(),
		discover_agents(),
		discover_plugins(),
		get_merged_servers(),
		list_profiles(),
	]);

	const user_servers = (user_config.mcpServers ?? {}) as ScopeServers;

	const lines: string[] = [
		'# mcpick-plus Prime',
		'',
		`Project: \`${get_current_project_path()}\``,
		'',
	];

	// ── Config paths ───────────────────────────────────────────────────
	lines.push(
		'## Config Paths',
		'',
		`- Project scope: \`${project_path}\``,
		`- Local scope: \`${local_path}\``,
		`- User scope: \`${user_path}\``,
		`- Registry: \`${get_server_registry_path()}\``,
		`- Profiles: \`${get_mcpick_dir()}/profiles/\``,
		'',
	);

	// ── Installed servers (names only, by scope) ───────────────────────
	lines.push('## Installed Servers', '');

	const ps = server_names(project_servers);
	const ls = server_names(local_servers);
	const us = server_names(user_servers);
	const enabled_plugins = plugins.filter((p) => p.enabled);
	const plugin_srv: string[] = [];
	for (const p of enabled_plugins) {
		plugin_srv.push(...Object.keys(p.mcpServers));
	}

	if (ps.length > 0) lines.push(`- Project: ${ps.join(', ')}`);
	if (ls.length > 0) lines.push(`- Local: ${ls.join(', ')}`);
	if (us.length > 0) lines.push(`- User: ${us.join(', ')}`);
	if (plugin_srv.length > 0)
		lines.push(`- Plugin: ${plugin_srv.join(', ')}`);
	if (ps.length + ls.length + us.length + plugin_srv.length === 0)
		lines.push('(none)');
	lines.push('');

	// ── Agents managed ─────────────────────────────────────────────────
	lines.push('## Agents', '');
	if (agents.length === 0) {
		lines.push('(none)', '');
	} else {
		const project_agents = agents.filter(
			(a) => a.scope === 'project',
		);
		const global_agents = agents.filter((a) => a.scope === 'global');
		if (project_agents.length > 0) {
			lines.push(
				`- Project: ${project_agents.map((a) => a.name).join(', ')}`,
			);
		}
		if (global_agents.length > 0) {
			lines.push(
				`- Global: ${global_agents.map((a) => a.name).join(', ')}`,
			);
		}
		lines.push('');
	}

	// ── Plugins ────────────────────────────────────────────────────────
	if (plugins.length > 0) {
		lines.push('## Plugins', '');
		for (const p of plugins) {
			const status = p.enabled ? 'enabled' : 'disabled';
			const srvs = Object.keys(p.mcpServers);
			const srv_info = srvs.length
				? `, servers: ${srvs.join(', ')}`
				: '';
			lines.push(`- ${p.name} [${status}]${srv_info}`);
		}
		lines.push('');
	}

	// ── Profiles ───────────────────────────────────────────────────────
	if (profiles.length > 0) {
		lines.push('## Profiles', '');
		for (const p of profiles) {
			let srv_list = '';
			try {
				const cfg = await load_profile(p.name);
				const names = Object.keys(cfg.mcpServers ?? {});
				if (names.length > 0) srv_list = `: ${names.join(', ')}`;
			} catch {
				// skip
			}
			lines.push(
				`- ${p.name} (${p.serverCount} server${p.serverCount !== 1 ? 's' : ''})${srv_list}`,
			);
		}
		lines.push('');
	}

	// ── Catalog ────────────────────────────────────────────────────────
	lines.push('## Catalog', '');
	for (const e of catalog) {
		lines.push(`- ${e.name}: ${e.description}`);
	}
	lines.push('');

	// ── CLI Reference ──────────────────────────────────────────────────
	lines.push(
		'## CLI Reference',
		'',
		'### Interactive',
		'',
		'```',
		'mcpick-plus                           # Main menu',
		'mcpick-plus init                      # Pick servers + scope interactively',
		'mcpick-plus agent                     # Create agent interactively',
		'mcpick-plus agent --remove            # Remove agent interactively',
		'```',
		'',
		'### Server Management',
		'',
		'```',
		'mcpick-plus init --list                                # List catalog',
		'mcpick-plus init --servers "a,b" --scope project       # Install to .mcp.json',
		'mcpick-plus init --servers "a" --scope local            # Install to .claude/settings.local.json',
		'mcpick-plus list                                       # Show installed (all scopes)',
		'mcpick-plus list --scope project|local|user|plugin     # Show installed (one scope)',
		'```',
		'',
		'### Agent Management',
		'',
		'```',
		'mcpick-plus agent --list                               # List agents',
		'mcpick-plus agent --list --scope project|global        # List agents (one scope)',
		'mcpick-plus agent --name "n" --servers "a,b"           # Create agent (project scope)',
		'mcpick-plus agent --name "n" --servers "a" --scope global --model sonnet --description "desc"',
		'mcpick-plus agent --remove --name "n"                  # Remove agent by name',
		'mcpick-plus agent --remove --name "n" --scope global   # Remove from global scope',
		'```',
		'',
		'### Profiles',
		'',
		'```',
		'mcpick-plus --save-profile name        # Save current user config as profile',
		'mcpick-plus --profile name              # Load profile into user config',
		'mcpick-plus --list-profiles             # List saved profiles',
		'```',
		'',
		'### Index & Run',
		'',
		'```',
		'mcpick-plus index                      # List all servers in index',
		'mcpick-plus index <name>               # Describe server + tools',
		'mcpick-plus index <name> <n>           # Describe specific tool',
		'mcpick-plus run <server> --list-tools  # List tools on a running server',
		'mcpick-plus run <server> <tool> --arg key=value   # Call a tool',
		'mcpick-plus run <server> <tool> --json \'{"k":"v"}\'  # Call with JSON args',
		'```',
		'',
		'### Other',
		'',
		'```',
		'mcpick-plus prime                      # This overview',
		'mcpick-plus prime <agent-name>         # Agent detail',
		'mcpick-plus --catalog-path             # Print catalog.json path',
		'```',
		'',
		'### Scopes',
		'',
		'| Scope   | File                          | Shared |',
		'|---------|-------------------------------|--------|',
		'| project | .mcp.json                     | yes    |',
		'| local   | .claude/settings.local.json   | no     |',
		'| user    | ~/.claude.json                | no     |',
		'| plugin  | plugin .mcp.json files        | varies |',
	);

	return lines.join('\n');
}

export async function prime(opts: {
	name?: string;
	scope?: AgentScope;
}): Promise<void> {
	if (opts.name) {
		const scopes = opts.scope ? [opts.scope] : undefined;
		const agents = await discover_agents(scopes);
		const agent = agents.find((a) => a.name === opts.name);
		if (!agent) {
			console.error(`Agent '${opts.name}' not found.`);
			process.exit(1);
		}
		const lines = [`# Agent: ${agent.name}`, ''];
		lines.push(`- Scope: ${agent.scope}`);
		if (agent.description)
			lines.push(`- Description: ${agent.description}`);
		if (agent.model) lines.push(`- Model: ${agent.model}`);
		if (agent.mcpServers.length)
			lines.push(`- MCP servers: ${agent.mcpServers.join(', ')}`);
		if (agent.tools.length)
			lines.push(`- Tools: ${agent.tools.join(', ')}`);
		console.log(lines.join('\n'));
		return;
	}

	console.log(await build_full_overview());
}
