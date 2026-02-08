import { log } from '@clack/prompts';
import { register_branch } from '../cli/router.js';
import type { ParsedArgs } from '../cli/parse-args.js';
import type { McpLayer } from '../types.js';
import {
	get_merged_servers,
	type CatalogEntry,
} from '../data/catalog.js';
import { get_enabled_servers_for_layer } from '../core/config.js';
import { get_plugin_mcp_server_names } from '../core/plugins.js';
import {
	INDEX_CATALOG,
	find_server,
	find_server_by_index,
} from '../data/index-catalog.js';
import {
	format_index,
	format_descriptions,
} from '../mcp-server/handlers.js';
import {
	write_project_scope,
	merge_project_scope,
	merge_global_scope,
	prepend_gateway,
} from '../core/layer-writers.js';
import { readFile, writeFile } from 'node:fs/promises';
import {
	get_project_mcp_json_path,
	get_claude_config_path,
	get_local_settings_path,
} from '../utils/paths.js';

// ── catalog ───────────────────────────────────────────────────────────

async function catalog_cmd(args: ParsedArgs): Promise<void> {
	const servers = await get_merged_servers();

	if (servers.length === 0) {
		log.warn('No integrations available');
		return;
	}

	// Show rich index if available, otherwise simple list
	console.log(format_index('cli'));
}

// ── enable ────────────────────────────────────────────────────────────

async function enable_cmd(args: ParsedArgs): Promise<void> {
	const names = parse_integration_names(args);
	if (names.length === 0) {
		console.error(
			'Usage: mcpick-plus integrations enable <name> [<name>...] [--layer project|local|user]',
		);
		process.exit(1);
	}

	const layer = (args.global.layer ?? 'project') as
		| 'project'
		| 'local'
		| 'user';
	const available = await get_merged_servers();
	const available_names = new Set(available.map((s) => s.name));

	const unknown = names.filter((n) => !available_names.has(n));
	if (unknown.length > 0) {
		throw new Error(
			`Unknown integrations: ${unknown.join(', ')}. Run 'mcpick-plus integrations catalog' to see available.`,
		);
	}

	const selected = available.filter((s) => names.includes(s.name));
	const with_gateway = prepend_gateway(selected);

	if (layer === 'project') {
		await merge_project_scope(with_gateway);
	} else if (layer === 'user') {
		await merge_global_scope(with_gateway);
	} else {
		await write_local_layer(with_gateway);
	}
}

async function write_local_layer(
	entries: CatalogEntry[],
): Promise<void> {
	const { join } = await import('node:path');
	const { ensure_directory_exists } =
		await import('../utils/paths.js');
	const path = get_local_settings_path();
	await ensure_directory_exists(join(process.cwd(), '.claude'));

	let existing: Record<string, unknown> = {};
	try {
		existing = JSON.parse(await readFile(path, 'utf-8'));
	} catch {
		// File doesn't exist yet
	}

	const servers: Record<string, unknown> = {};
	for (const entry of entries) {
		servers[entry.name] = entry.config;
	}

	existing.mcpServers = {
		...(existing.mcpServers as Record<string, unknown> | undefined),
		...servers,
	};

	await writeFile(
		path,
		JSON.stringify(existing, null, 2) + '\n',
		'utf-8',
	);
	log.success(
		`Installed ${entries.length} integration(s) into ${path}`,
	);
}

// ── disable ───────────────────────────────────────────────────────────

async function disable_cmd(args: ParsedArgs): Promise<void> {
	const names = parse_integration_names(args);
	if (names.length === 0) {
		console.error(
			'Usage: mcpick-plus integrations disable <name> [<name>...] [--layer project|local|user]',
		);
		process.exit(1);
	}

	const layer = (args.global.layer ?? 'project') as
		| 'project'
		| 'local'
		| 'user';
	await remove_from_layer(names, layer);
}

async function remove_from_layer(
	names: string[],
	layer: 'project' | 'local' | 'user',
): Promise<void> {
	const path = layer_config_path(layer);
	let data: Record<string, unknown> = {};
	try {
		data = JSON.parse(await readFile(path, 'utf-8'));
	} catch {
		log.warn(`No config file found at ${path}`);
		return;
	}

	const servers = (data.mcpServers ?? {}) as Record<string, unknown>;
	let removed = 0;
	for (const name of names) {
		if (name in servers) {
			delete servers[name];
			removed++;
		}
	}

	if (removed === 0) {
		log.info('No matching integrations found to disable.');
		return;
	}

	data.mcpServers = servers;
	await writeFile(
		path,
		JSON.stringify(data, null, 2) + '\n',
		'utf-8',
	);
	log.success(`Disabled ${removed} integration(s) from ${path}`);
}

function layer_config_path(
	layer: 'project' | 'local' | 'user',
): string {
	switch (layer) {
		case 'project':
			return get_project_mcp_json_path();
		case 'local':
			return get_local_settings_path();
		case 'user':
			return get_claude_config_path();
	}
}

// ── list ──────────────────────────────────────────────────────────────

const DISPLAY_LAYERS: McpLayer[] = [
	'project',
	'local',
	'user',
	'plugin',
];

const LAYER_LABELS: Record<McpLayer, string> = {
	project: '.mcp.json (project)',
	local: '.claude/settings.local.json (local)',
	user: '~/.claude.json (user)',
	plugin: 'plugins',
};

async function list_cmd(args: ParsedArgs): Promise<void> {
	const layer = args.global.layer;
	const layers = layer ? [layer] : DISPLAY_LAYERS;
	let found = false;

	for (const l of layers) {
		const names =
			l === 'plugin'
				? await get_plugin_mcp_server_names()
				: await get_enabled_servers_for_layer(l);

		if (names.length === 0) continue;
		found = true;

		log.info(`${LAYER_LABELS[l]}:`);
		for (const name of names) {
			log.message(`  ${name}`);
		}
	}

	if (!found) {
		log.info('No integrations found across any layer.');
	}
}

// ── describe ──────────────────────────────────────────────────────────

async function describe_cmd(args: ParsedArgs): Promise<void> {
	const ref = args.positional[0];
	if (!ref) {
		console.error(
			'Usage: mcpick-plus integrations describe <name|index> [--tool <tool>]',
		);
		process.exit(1);
	}

	const entry = resolve_integration(ref);
	if (!entry) {
		console.error(
			`Unknown integration: "${ref}". Run 'mcpick-plus integrations catalog' to see available.`,
		);
		process.exit(1);
	}

	const tool_ref = args.flags['tool'] as string | undefined;
	if (!tool_ref) {
		console.log(format_descriptions(entry.name, 'cli'));
		return;
	}

	const tool = resolve_tool(entry, tool_ref);
	if (!tool) {
		console.error(
			`Unknown tool: "${tool_ref}" on integration "${entry.name}".`,
		);
		console.error(
			`Available: ${entry.tools.map((t) => t.name).join(', ')}`,
		);
		process.exit(1);
	}

	console.log(`${entry.name} > ${tool.name}`);
	console.log(tool.description);
}

function resolve_integration(ref: string) {
	const idx = Number(ref);
	if (!isNaN(idx)) return find_server_by_index(idx);
	return find_server(ref);
}

function resolve_tool(
	entry: ReturnType<typeof find_server> & {},
	ref: string,
) {
	const idx = Number(ref);
	if (!isNaN(idx)) return entry.tools[idx - 1];
	return entry.tools.find(
		(t) => t.name.toLowerCase() === ref.toLowerCase(),
	);
}

// ── helpers ───────────────────────────────────────────────────────────

function parse_integration_names(args: ParsedArgs): string[] {
	// Names come from positional args, and can also be comma-separated
	return args.positional
		.flatMap((p) => p.split(','))
		.map((s) => s.trim())
		.filter(Boolean);
}

// ── register ──────────────────────────────────────────────────────────

export function register(): void {
	register_branch('integrations', {
		catalog: catalog_cmd,
		enable: enable_cmd,
		disable: disable_cmd,
		list: list_cmd,
		describe: describe_cmd,
	});
}
