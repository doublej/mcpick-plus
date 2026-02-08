#!/usr/bin/env node

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import {
	format_index,
	format_descriptions,
	format_agents_list,
	format_agent_search,
} from './handlers.js';

const server = new McpServer({
	name: 'mcpick-plus-index',
	version: '0.1.0',
});

server.tool(
	'index',
	'List all available MCP servers with tags. Call this BEFORE asking the user to enable any MCP server. Returns server names and capability tags so you can identify the right server without loading it. Use get_description() to get full details for a specific server.',
	{},
	async () => ({
		content: [{ type: 'text', text: format_index() }],
	}),
);

server.tool(
	'get_description',
	'Get full description, available tools, and setup instructions for one or more MCP servers. Call this after using index() to identify which server you need. Returns enough detail to decide whether to enable the server and how to use it.',
	{
		servers: z
			.string()
			.describe(
				'Server name(s), semicolon-separated (e.g. "puppeteer" or "puppeteer;github")',
			),
	},
	async ({ servers }) => ({
		content: [{ type: 'text', text: format_descriptions(servers) }],
	}),
);

server.tool(
	'list_agents',
	'List all available Claude Code agents with their MCP capabilities and layers.',
	{},
	async () => ({
		content: [{ type: 'text', text: await format_agents_list() }],
	}),
);

server.tool(
	'find_agent',
	'Find agents by capability keyword (e.g. "browser", "docs", "github"). Searches agent names, descriptions, and MCP server bindings.',
	{
		query: z
			.string()
			.describe(
				'Keyword to search for in agent names, descriptions, and MCP servers',
			),
	},
	async ({ query }) => ({
		content: [
			{ type: 'text', text: await format_agent_search(query) },
		],
	}),
);

async function main() {
	const transport = new StdioServerTransport();
	await server.connect(transport);
}

main().catch((err) => {
	console.error('mcpick-plus-index fatal:', err);
	process.exit(1);
});
