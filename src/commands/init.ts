import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
	intro,
	isCancel,
	log,
	multiselect,
	outro,
	select,
} from '@clack/prompts';
import { CatalogEntry, get_merged_servers } from '../data/catalog.js';
import { McpServerBase } from '../types.js';
import {
	ensure_directory_exists,
	get_claude_config_path,
	get_project_mcp_json_path,
} from '../utils/paths.js';
import { get_local_settings_path } from '../utils/paths.js';

type InitScope = 'project' | 'local';

const GATEWAY_ENTRY: CatalogEntry = {
	name: 'mcpick-plus-index',
	description: 'MCP server index and agent gateway',
	config: { command: 'mcpick-plus-index', args: [] },
};

export function prepend_gateway(
	entries: CatalogEntry[],
): CatalogEntry[] {
	if (entries.some((e) => e.name === GATEWAY_ENTRY.name)) {
		return entries;
	}
	return [GATEWAY_ENTRY, ...entries];
}

interface InitOpts {
	servers: string[];
	scope: InitScope;
}

function build_mcp_json(
	entries: CatalogEntry[],
): Record<string, Record<string, McpServerBase>> {
	const servers: Record<string, McpServerBase> = {};
	for (const entry of entries) {
		servers[entry.name] = entry.config;
	}
	return { mcpServers: servers };
}

export async function write_project_scope(
	entries: CatalogEntry[],
): Promise<void> {
	const path = get_project_mcp_json_path();
	const content = JSON.stringify(build_mcp_json(entries), null, 2);
	await writeFile(path, `${content}\n`, 'utf-8');
	log.success(`Wrote ${path} (${entries.length} servers)`);
}

export async function merge_project_scope(
	entries: CatalogEntry[],
): Promise<void> {
	const path = get_project_mcp_json_path();

	let existing: Record<string, unknown> = {};
	try {
		existing = JSON.parse(await readFile(path, 'utf-8'));
	} catch {
		// File doesn't exist yet
	}

	const servers: Record<string, McpServerBase> = {};
	for (const entry of entries) {
		servers[entry.name] = entry.config;
	}

	existing.mcpServers = {
		...(existing.mcpServers as
			| Record<string, McpServerBase>
			| undefined),
		...servers,
	};

	const content = JSON.stringify(existing, null, 2);
	await writeFile(path, `${content}\n`, 'utf-8');
	log.success(`Installed ${entries.length} server(s) into ${path}`);
}

export async function merge_global_scope(
	entries: CatalogEntry[],
): Promise<void> {
	const path = get_claude_config_path();

	let existing: Record<string, unknown> = {};
	try {
		existing = JSON.parse(await readFile(path, 'utf-8'));
	} catch {
		// File doesn't exist yet
	}

	const servers: Record<string, McpServerBase> = {};
	for (const entry of entries) {
		servers[entry.name] = entry.config;
	}

	existing.mcpServers = {
		...(existing.mcpServers as
			| Record<string, McpServerBase>
			| undefined),
		...servers,
	};

	const content = JSON.stringify(existing, null, 2);
	await writeFile(path, `${content}\n`, 'utf-8');
	log.success(`Installed ${entries.length} server(s) into ${path}`);
}

async function write_local_scope(
	entries: CatalogEntry[],
): Promise<void> {
	const path = get_local_settings_path();
	await ensure_directory_exists(join(process.cwd(), '.claude'));

	let existing: Record<string, unknown> = {};
	try {
		existing = JSON.parse(await readFile(path, 'utf-8'));
	} catch {
		// File doesn't exist yet
	}

	const servers: Record<string, McpServerBase> = {};
	for (const entry of entries) {
		servers[entry.name] = entry.config;
	}

	existing.mcpServers = {
		...(existing.mcpServers as
			| Record<string, McpServerBase>
			| undefined),
		...servers,
	};

	const content = JSON.stringify(existing, null, 2);
	await writeFile(path, `${content}\n`, 'utf-8');
	log.success(`Wrote ${path} (${entries.length} servers)`);
}

async function write_for_scope(
	scope: InitScope,
	entries: CatalogEntry[],
): Promise<void> {
	const with_gateway = prepend_gateway(entries);
	if (scope === 'project') {
		await write_project_scope(with_gateway);
	} else {
		await write_local_scope(with_gateway);
	}
}

export async function init_list(): Promise<void> {
	const servers = await get_merged_servers();

	if (servers.length === 0) {
		log.warn('No servers available');
		return;
	}

	log.info('Available MCP servers:');
	for (const server of servers) {
		const desc = server.description ? ` - ${server.description}` : '';
		log.message(`  ${server.name}${desc}`);
	}
}

export async function init_noninteractive(
	opts: InitOpts,
): Promise<void> {
	const available = await get_merged_servers();
	const available_names = new Set(available.map((s) => s.name));

	const unknown = opts.servers.filter((n) => !available_names.has(n));
	if (unknown.length > 0) {
		throw new Error(
			`Unknown servers: ${unknown.join(', ')}. Run 'mcpick-plus init --list' to see available servers.`,
		);
	}

	const selected = available.filter((s) =>
		opts.servers.includes(s.name),
	);
	await write_for_scope(opts.scope, selected);
}

export async function init_interactive(): Promise<void> {
	intro('mcpick-plus init - Set up MCP servers');

	const available = await get_merged_servers();

	if (available.length === 0) {
		log.warn('No servers available in catalog or registry');
		outro('');
		return;
	}

	const selected = await multiselect({
		message: 'Select MCP servers to enable:',
		options: available.map((s) => ({
			value: s.name,
			label: s.name,
			hint: s.description,
		})),
		required: false,
	});

	if (isCancel(selected)) {
		outro('Cancelled');
		return;
	}

	if (selected.length === 0) {
		log.info('No servers selected');
		outro('');
		return;
	}

	const scope = await select<InitScope>({
		message: 'Where should servers be configured?',
		options: [
			{
				value: 'project',
				label: '.mcp.json (project scope)',
				hint: 'Version-controlled, shared with team',
			},
			{
				value: 'local',
				label: '.claude/settings.local.json (local scope)',
				hint: 'Local only, not version-controlled',
			},
		],
		initialValue: 'project',
	});

	if (isCancel(scope)) {
		outro('Cancelled');
		return;
	}

	const entries = available.filter((s) => selected.includes(s.name));
	await write_for_scope(scope, entries);

	outro('Done!');
}
