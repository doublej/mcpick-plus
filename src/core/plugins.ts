import {
	access,
	readdir,
	readFile,
	writeFile,
} from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { McpServerBase, Plugin, PluginScope } from '../types.js';
import {
	get_base_dir,
	get_current_project_path,
} from '../utils/paths.js';

interface PluginManifest {
	name: string;
	description?: string;
	version?: string;
	author?: string;
}

interface PluginMcpConfig {
	mcpServers?: Record<string, McpServerBase>;
}

function get_plugin_dirs(): Array<{
	path: string;
	scope: PluginScope;
}> {
	const { baseDir } = get_base_dir();
	const cwd = get_current_project_path();

	return [
		{ path: join(baseDir, 'plugins'), scope: 'user' },
		{ path: join(cwd, '.claude', 'plugins'), scope: 'project' },
	];
}

async function read_plugin_manifest(
	plugin_path: string,
): Promise<PluginManifest | null> {
	const manifest_path = join(
		plugin_path,
		'.claude-plugin',
		'plugin.json',
	);
	try {
		await access(manifest_path);
		const content = await readFile(manifest_path, 'utf-8');
		return JSON.parse(content) as PluginManifest;
	} catch {
		return null;
	}
}

async function read_plugin_mcp_servers(
	plugin_path: string,
): Promise<Record<string, McpServerBase>> {
	const mcp_path = join(plugin_path, '.mcp.json');
	try {
		await access(mcp_path);
		const content = await readFile(mcp_path, 'utf-8');
		const config = JSON.parse(content) as PluginMcpConfig;
		return config.mcpServers || {};
	} catch {
		return {};
	}
}

async function is_plugin_enabled(
	plugin_name: string,
): Promise<boolean> {
	const state_path = get_plugin_state_path();
	try {
		await access(state_path);
		const content = await readFile(state_path, 'utf-8');
		const state = JSON.parse(content) as Record<string, boolean>;
		return state[plugin_name] !== false; // Default to enabled
	} catch {
		return true; // Default to enabled
	}
}

function get_plugin_state_path(): string {
	const { baseDir } = get_base_dir();
	return join(baseDir, 'mcpick', 'plugin-state.json');
}

export async function discover_plugins(): Promise<Plugin[]> {
	const plugins: Plugin[] = [];
	const dirs = get_plugin_dirs();

	for (const { path: plugins_dir, scope } of dirs) {
		try {
			await access(plugins_dir);
			const entries = await readdir(plugins_dir, {
				withFileTypes: true,
			});

			for (const entry of entries) {
				if (!entry.isDirectory()) continue;

				const plugin_path = join(plugins_dir, entry.name);
				const manifest = await read_plugin_manifest(plugin_path);

				if (manifest) {
					const mcp_servers =
						await read_plugin_mcp_servers(plugin_path);
					const enabled = await is_plugin_enabled(manifest.name);

					plugins.push({
						name: manifest.name,
						path: plugin_path,
						scope,
						enabled,
						description: manifest.description,
						version: manifest.version,
						author: manifest.author,
						mcpServers: mcp_servers,
					});
				}
			}
		} catch {
			// Directory doesn't exist, skip
		}
	}

	return plugins;
}

export async function toggle_plugin(
	plugin_name: string,
	enabled: boolean,
): Promise<void> {
	const state_path = get_plugin_state_path();
	let state: Record<string, boolean> = {};

	try {
		await access(state_path);
		const content = await readFile(state_path, 'utf-8');
		state = JSON.parse(content);
	} catch {
		// State file doesn't exist, start fresh
	}

	state[plugin_name] = enabled;
	await writeFile(
		state_path,
		JSON.stringify(state, null, 2),
		'utf-8',
	);
}

export async function get_plugin_mcp_server_names(): Promise<
	string[]
> {
	const plugins = await discover_plugins();
	const server_names: string[] = [];

	for (const plugin of plugins) {
		if (plugin.enabled) {
			server_names.push(...Object.keys(plugin.mcpServers));
		}
	}

	return server_names;
}

export function count_plugin_servers(plugins: Plugin[]): number {
	return plugins.reduce(
		(count, plugin) => count + Object.keys(plugin.mcpServers).length,
		0,
	);
}
