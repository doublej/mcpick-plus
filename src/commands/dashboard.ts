import { log, note } from '@clack/prompts';
import {
	get_enabled_servers_for_scope,
	read_claude_config,
} from '../core/config.js';
import {
	discover_plugins,
	count_plugin_servers,
} from '../core/plugins.js';
import type { McpServerBase, McpScope } from '../types.js';
import {
	calculate_metrics,
	format_dashboard,
	get_optimization_tips,
	get_token_thresholds,
} from '../utils/mcp-costs.js';

async function gather_all_servers(): Promise<{
	servers: Map<string, McpServerBase>;
	by_scope: Map<string, number>;
}> {
	const servers = new Map<string, McpServerBase>();
	const by_scope = new Map<string, number>();

	// User scope
	const config = await read_claude_config();
	const user_servers = config.mcpServers || {};
	for (const [name, server] of Object.entries(user_servers)) {
		servers.set(name, server);
	}
	by_scope.set('user', Object.keys(user_servers).length);

	// Project scope
	const project_server_names =
		await get_enabled_servers_for_scope('project');
	by_scope.set('project', project_server_names.length);

	// Local scope
	const local_server_names =
		await get_enabled_servers_for_scope('local');
	by_scope.set('local', local_server_names.length);

	// Plugin scope
	const plugins = await discover_plugins();
	const enabled_plugins = plugins.filter((p) => p.enabled);
	let plugin_server_count = 0;
	for (const plugin of enabled_plugins) {
		for (const [name, server] of Object.entries(plugin.mcpServers)) {
			servers.set(`plugin:${plugin.name}:${name}`, server);
			plugin_server_count++;
		}
	}
	by_scope.set('plugin', plugin_server_count);

	return { servers, by_scope };
}

export async function show_dashboard(): Promise<void> {
	log.step('Analyzing MCP configuration...');

	const { servers, by_scope } = await gather_all_servers();
	const metrics = calculate_metrics(servers);

	const dashboard = format_dashboard(metrics, by_scope);
	console.log(dashboard);

	// Show optimization tips
	const tips = get_optimization_tips(metrics);
	if (tips.length > 0) {
		const tips_text = tips.map((t) => `  - ${t}`).join('\n');
		note(tips_text, 'Optimization Tips');
	}

	// Show token threshold info
	const thresholds = get_token_thresholds();
	log.info(
		`Token limits: ${thresholds.warning / 1000}k warning, ${thresholds.max / 1000}k max (set ${thresholds.maxEnvVar} to adjust)`,
	);
}
