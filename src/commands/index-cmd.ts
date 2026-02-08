import {
	INDEX_CATALOG,
	find_server,
	find_server_by_index,
} from '../data/index-catalog.js';
import {
	format_index,
	format_descriptions,
} from '../mcp-server/handlers.js';

/**
 * `mcpick-plus index` — list all servers with tags
 */
export function cli_index(): void {
	console.log(format_index('cli'));
}

/**
 * `mcpick-plus index <server>` — show description for a server (by name or 1-based index)
 * `mcpick-plus index <server> <tool>` — show a specific tool's description
 */
export function cli_describe(
	server_ref: string,
	tool_ref?: string,
): void {
	const entry = resolve_server(server_ref);
	if (!entry) {
		console.error(
			`Unknown server: "${server_ref}". Run \`mcpick-plus index\` to see available servers.`,
		);
		process.exit(1);
	}

	if (!tool_ref) {
		console.log(format_descriptions(entry.name, 'cli'));
		return;
	}

	const tool = resolve_tool(entry, tool_ref);
	if (!tool) {
		console.error(
			`Unknown tool: "${tool_ref}" on server "${entry.name}".`,
		);
		console.error(
			`Available: ${entry.tools.map((t) => t.name).join(', ')}`,
		);
		process.exit(1);
	}

	console.log(`${entry.name} > ${tool.name}`);
	console.log(tool.description);
}

function resolve_server(ref: string) {
	const idx = Number(ref);
	if (!isNaN(idx)) return find_server_by_index(idx);
	return find_server(ref);
}

function resolve_tool(
	entry: ReturnType<typeof find_server> & {},
	ref: string,
) {
	const idx = Number(ref);
	if (!isNaN(idx)) return entry.tools[idx - 1]; // 1-based
	return entry.tools.find(
		(t) => t.name.toLowerCase() === ref.toLowerCase(),
	);
}
