import { readFile } from 'node:fs/promises';
import { McpServerBase } from '../types.js';
import { get_server_registry_path } from '../utils/paths.js';

export interface CatalogEntry {
	name: string;
	description: string;
	config: McpServerBase;
}

export const SERVER_CATALOG: CatalogEntry[] = [
	{
		name: 'context7',
		description: 'Up-to-date docs and code examples for any library',
		config: {
			type: 'stdio',
			command: 'npx',
			args: ['-y', '@upstash/context7-mcp@latest'],
		},
	},
	{
		name: 'consult-user-mcp',
		description: 'Ask the user questions via native macOS dialogs',
		config: {
			type: 'stdio',
			command: 'npx',
			args: ['-y', 'consult-user-mcp@latest'],
		},
	},
];

/**
 * Merge catalog entries with user registry servers.
 * Catalog entries win on name conflicts.
 */
export async function get_merged_servers(): Promise<CatalogEntry[]> {
	const merged = new Map<string, CatalogEntry>();

	// Load user registry servers first (lower priority)
	try {
		const content = await readFile(
			get_server_registry_path(),
			'utf-8',
		);
		const registry = JSON.parse(content);
		for (const server of registry.servers ?? []) {
			if (server.name) {
				const { name, description, ...config } = server;
				merged.set(name, {
					name,
					description: description ?? '',
					config,
				});
			}
		}
	} catch {
		// Registry doesn't exist yet — that's fine
	}

	// Catalog entries overwrite registry on name conflicts
	for (const entry of SERVER_CATALOG) {
		merged.set(entry.name, entry);
	}

	return Array.from(merged.values());
}
