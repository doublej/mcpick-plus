import { readFile } from 'node:fs/promises';
import { discover_agents, type AgentLayer } from '../core/agents.js';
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

type LayerServers = Record<string, McpServerBase>;

async function read_json_safe(
	path: string,
): Promise<Record<string, unknown>> {
	try {
		return JSON.parse(await readFile(path, 'utf-8'));
	} catch {
		return {};
	}
}

function server_names(servers: LayerServers): string[] {
	return Object.keys(servers);
}

async function read_layer_servers(
	path: string,
): Promise<LayerServers> {
	const data = await read_json_safe(path);
	return (data.mcpServers ?? {}) as LayerServers;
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
		read_layer_servers(project_path),
		read_layer_servers(local_path),
		read_claude_config(),
		discover_agents(),
		discover_plugins(),
		get_merged_servers(),
		list_profiles(),
	]);

	const user_servers = (user_config.mcpServers ?? {}) as LayerServers;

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
		`- Project layer: \`${project_path}\``,
		`- Local layer: \`${local_path}\``,
		`- User layer: \`${user_path}\``,
		`- Registry: \`${get_server_registry_path()}\``,
		`- Profiles: \`${get_mcpick_dir()}/profiles/\``,
		'',
	);

	// ── Installed integrations (names only, by layer) ──────────────────
	lines.push('## Installed Integrations', '');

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
		const user_agents = agents.filter((a) => a.scope === 'user');
		if (project_agents.length > 0) {
			lines.push(
				`- Project: ${project_agents.map((a) => a.name).join(', ')}`,
			);
		}
		if (user_agents.length > 0) {
			lines.push(
				`- User: ${user_agents.map((a) => a.name).join(', ')}`,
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
		'mcpick-plus                                             # Main menu',
		'```',
		'',
		'### Integrations',
		'',
		'```',
		'mcpick-plus integrations catalog                        # List available integrations',
		'mcpick-plus integrations enable <name> --layer project  # Enable to .mcp.json',
		'mcpick-plus integrations enable <name> --layer local    # Enable to .claude/settings.local.json',
		'mcpick-plus integrations disable <name> --layer project # Disable from layer',
		'mcpick-plus integrations list                           # Show installed (all layers)',
		'mcpick-plus integrations list --layer project           # Show installed (one layer)',
		'mcpick-plus integrations describe <name>                # Show integration details + tools',
		'```',
		'',
		'### Agents',
		'',
		'```',
		'mcpick-plus agents list                                 # List agents',
		'mcpick-plus agents list --layer project|user            # List agents (one layer)',
		'mcpick-plus agents create <name> --integrations a,b     # Create agent (project layer)',
		'mcpick-plus agents show <name>                          # Show agent details',
		'mcpick-plus agents remove <name> --layer user           # Remove from user layer',
		'```',
		'',
		'### Profiles',
		'',
		'```',
		'mcpick-plus profiles save <name>                        # Save current config as profile',
		'mcpick-plus profiles load <name>                        # Load profile into user config',
		'mcpick-plus profiles list                               # List saved profiles',
		'```',
		'',
		'### Layers',
		'',
		'```',
		'mcpick-plus layers paths                                # Show config file paths',
		'mcpick-plus layers effective                            # Show merged config with sources',
		'```',
		'',
		'### MCP Runtime',
		'',
		'```',
		'mcpick-plus mcp tools <integration>                    # List tools on a running integration',
		'mcpick-plus mcp call <integration> <tool> --arg k=v    # Call a tool',
		"mcpick-plus mcp call <integration> <tool> --json '{}'  # Call with JSON args",
		'```',
		'',
		'### Overview',
		'',
		'```',
		'mcpick-plus overview                                    # This overview',
		'mcpick-plus overview <agent-name>                       # Agent detail',
		'```',
		'',
		'### Layers',
		'',
		'| Layer   | File                          | Shared |',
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
	scope?: AgentLayer;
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
		lines.push(`- Layer: ${agent.scope}`);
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
