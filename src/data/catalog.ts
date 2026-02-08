import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer, McpServerBase } from '../types.js';
import { get_server_registry_path } from '../utils/paths.js';
import catalogData from './catalog.json' with { type: 'json' };

export interface CatalogEntry {
	name: string;
	description: string;
	config: McpServerBase;
}

export const SERVER_CATALOG: CatalogEntry[] =
	catalogData.servers as CatalogEntry[];

export function catalog_entry_to_server(
	entry: CatalogEntry,
): McpServer {
	const { config, ...rest } = entry;
	return { ...rest, ...config } as McpServer;
}

export function get_catalog_path(): string {
	return join(
		dirname(fileURLToPath(import.meta.url)),
		'catalog.json',
	);
}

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
