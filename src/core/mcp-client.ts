import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import type { McpServerBase } from '../types.js';

interface StdioConfig {
	command: string;
	args?: string[];
	env?: Record<string, string>;
}

function to_stdio(config: McpServerBase): StdioConfig {
	if (!('command' in config) || typeof config.command !== 'string') {
		throw new Error(
			'Only stdio servers are supported. HTTP/SSE not yet implemented.',
		);
	}
	return config as unknown as StdioConfig;
}

async function connect_to_server(config: McpServerBase) {
	const stdio = to_stdio(config);

	const env: Record<string, string> | undefined = stdio.env
		? { ...(process.env as Record<string, string>), ...stdio.env }
		: undefined;

	const transport = new StdioClientTransport({
		command: stdio.command,
		args: stdio.args ?? [],
		env,
	});

	const client = new Client(
		{ name: 'mcpick-plus', version: '0.1.1' },
		{ capabilities: {} },
	);
	await client.connect(transport);
	return { client, transport };
}

export interface ToolInfo {
	name: string;
	description: string;
}

export async function list_server_tools(
	config: McpServerBase,
): Promise<ToolInfo[]> {
	const { client } = await connect_to_server(config);
	try {
		const result = await client.listTools();
		return result.tools.map((t) => ({
			name: t.name,
			description: t.description ?? '',
		}));
	} finally {
		await client.close();
	}
}

export async function call_server_tool(
	config: McpServerBase,
	tool: string,
	args: Record<string, unknown>,
): Promise<string> {
	const { client } = await connect_to_server(config);
	try {
		const result = await client.callTool({
			name: tool,
			arguments: args,
		});
		const parts =
			(result.content as Array<{ type: string; text?: string }>) ??
			[];
		return parts
			.filter((p) => p.type === 'text' && p.text)
			.map((p) => p.text!)
			.join('\n');
	} finally {
		await client.close();
	}
}
