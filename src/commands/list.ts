import { log } from '@clack/prompts';
import { get_enabled_servers_for_layer } from '../core/config.js';
import { get_plugin_mcp_server_names } from '../core/plugins.js';
import type { McpLayer } from '../types.js';

const DISPLAY_SCOPES: McpLayer[] = [
	'project',
	'local',
	'user',
	'plugin',
];

const SCOPE_LABELS: Record<McpLayer, string> = {
	project: '.mcp.json (project)',
	local: '.claude/settings.local.json (local)',
	user: '~/.claude.json (user)',
	plugin: 'plugins',
};

export async function list_servers(scope?: McpLayer): Promise<void> {
	const scopes = scope ? [scope] : DISPLAY_SCOPES;
	let found = false;

	for (const s of scopes) {
		const names =
			s === 'plugin'
				? await get_plugin_mcp_server_names()
				: await get_enabled_servers_for_layer(s);

		if (names.length === 0) continue;
		found = true;

		log.info(`${SCOPE_LABELS[s]}:`);
		for (const name of names) {
			log.message(`  ${name}`);
		}
	}

	if (!found) {
		log.info('No servers found across any scope.');
	}
}
