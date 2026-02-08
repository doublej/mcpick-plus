import { log } from '@clack/prompts';
import { resolve_server_config } from '../core/config.js';
import {
	list_server_tools,
	call_server_tool,
} from '../core/mcp-client.js';

export async function run_list_tools(server: string): Promise<void> {
	const resolved = await resolve_server_config(server);
	if (!resolved) {
		throw new Error(
			`Server '${server}' not found. Run 'mcpick-plus list' to see installed servers.`,
		);
	}

	log.info(`Tools for ${server} (${resolved.layer}):`);
	const tools = await list_server_tools(resolved.config);
	if (tools.length === 0) {
		log.info('  (no tools)');
		return;
	}
	for (const t of tools) {
		log.message(`  ${t.name}: ${t.description}`);
	}
}

export async function run_call_tool(
	server: string,
	tool: string,
	args: Record<string, unknown>,
): Promise<void> {
	const resolved = await resolve_server_config(server);
	if (!resolved) {
		throw new Error(
			`Server '${server}' not found. Run 'mcpick-plus list' to see installed servers.`,
		);
	}

	const result = await call_server_tool(resolved.config, tool, args);
	console.log(result);
}
