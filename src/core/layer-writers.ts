import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { log } from '@clack/prompts';
import { CatalogEntry } from '../data/catalog.js';
import { McpServerBase } from '../types.js';
import {
	ensure_directory_exists,
	get_claude_config_path,
	get_local_settings_path,
	get_project_mcp_json_path,
} from '../utils/paths.js';

const GATEWAY_ENTRY: CatalogEntry = {
	name: 'mcpick-plus-index',
	description: 'MCP integration index and agent gateway',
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
	log.success(`Wrote ${path} (${entries.length} integrations)`);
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
	log.success(
		`Installed ${entries.length} integration(s) into ${path}`,
	);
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
	log.success(
		`Installed ${entries.length} integration(s) into ${path}`,
	);
}
