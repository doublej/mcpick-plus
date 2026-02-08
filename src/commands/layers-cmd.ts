import { log } from '@clack/prompts';
import { readFile } from 'node:fs/promises';
import { register_branch } from '../cli/router.js';
import type { ParsedArgs } from '../cli/parse-args.js';
import type { McpLayer, McpServerBase } from '../types.js';
import {
	get_project_mcp_json_path,
	get_local_settings_path,
	get_claude_config_path,
} from '../utils/paths.js';

type LayerInfo = { layer: McpLayer; path: string };

const LAYER_PATHS: LayerInfo[] = [
	{ layer: 'project', path: '' },
	{ layer: 'local', path: '' },
	{ layer: 'user', path: '' },
];

function get_layer_paths(): LayerInfo[] {
	return [
		{ layer: 'project', path: get_project_mcp_json_path() },
		{ layer: 'local', path: get_local_settings_path() },
		{ layer: 'user', path: get_claude_config_path() },
	];
}

// ── paths ─────────────────────────────────────────────────────────────

async function paths_cmd(args: ParsedArgs): Promise<void> {
	for (const { layer, path } of get_layer_paths()) {
		console.log(`${layer.padEnd(10)} ${path}`);
	}
}

// ── effective ─────────────────────────────────────────────────────────

async function read_layer_servers(
	path: string,
): Promise<Record<string, McpServerBase>> {
	try {
		const data = JSON.parse(await readFile(path, 'utf-8'));
		return (data.mcpServers ?? {}) as Record<string, McpServerBase>;
	} catch {
		return {};
	}
}

async function effective_cmd(args: ParsedArgs): Promise<void> {
	const layers = get_layer_paths();
	const merged = new Map<
		string,
		{ config: McpServerBase; layer: McpLayer }
	>();

	// Process in reverse precedence: user < local < project
	// So project wins on conflicts
	for (const { layer, path } of [...layers].reverse()) {
		const servers = await read_layer_servers(path);
		for (const [name, config] of Object.entries(servers)) {
			merged.set(name, { config, layer });
		}
	}

	if (merged.size === 0) {
		log.info('No integrations configured across any layer.');
		return;
	}

	const format = args.global.format;
	if (format === 'json') {
		const out: Record<string, unknown> = {};
		for (const [name, { config, layer }] of merged) {
			out[name] = { ...config, _layer: layer };
		}
		console.log(JSON.stringify(out, null, 2));
		return;
	}

	// Default table format
	for (const [name, { layer }] of merged) {
		console.log(`${name.padEnd(30)} [${layer}]`);
	}
}

// ── register ──────────────────────────────────────────────────────────

export function register(): void {
	register_branch('layers', {
		paths: paths_cmd,
		effective: effective_cmd,
	});
}
