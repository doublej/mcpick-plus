import {
	INDEX_CATALOG,
	find_server,
	type IndexEntry,
} from '../data/index-catalog.js';
import { discover_agents, type SubAgent } from '../core/agents.js';

export function format_index(context: 'cli' | 'mcp' = 'mcp'): string {
	const lines = INDEX_CATALOG.map(
		(s, i) => `${i + 1}. ${s.name}: ${s.tags.join(', ')}`,
	);
	const hint =
		context === 'cli'
			? 'Details: mcpick-plus integrations describe <name>'
			: 'Use get_description("name") for full details and tools.';
	return [
		`${INDEX_CATALOG.length} integrations available:`,
		'',
		...lines,
		'',
		hint,
		'Enable with: bunx mcpick-plus integrations enable <name> --layer project',
	].join('\n');
}

export function format_descriptions(
	input: string,
	context: 'cli' | 'mcp' = 'mcp',
): string {
	const names = input
		.split(';')
		.map((s) => s.trim())
		.filter(Boolean);

	if (names.length === 0) return 'No server names provided.';

	const sections = names.map((n) =>
		format_single_description(n, context),
	);
	return sections.join('\n---\n');
}

function format_single_description(
	name: string,
	context: 'cli' | 'mcp',
): string {
	const entry = find_server(name);
	if (!entry) {
		const hint =
			context === 'cli'
				? 'Run mcpick-plus integrations catalog to see available integrations.'
				: 'Call index() to see available integrations.';
		return `Unknown integration: "${name}". ${hint}`;
	}
	return format_entry(entry);
}

function format_entry(entry: IndexEntry): string {
	const tools_list = entry.tools
		.map((t) => `  - ${t.name}: ${t.description}`)
		.join('\n');

	return [
		`## ${entry.name}`,
		entry.description,
		'',
		`Tags: ${entry.tags.join(', ')}`,
		'',
		`Tools (${entry.tools.length}):`,
		tools_list,
		'',
		`Enable: bunx mcpick-plus integrations enable ${entry.name} --layer project`,
	].join('\n');
}

function format_agent(a: SubAgent): string {
	const model = a.model ? ` [${a.model}]` : '';
	const mcp = a.mcpServers.length
		? `\n  MCP: ${a.mcpServers.join(', ')}`
		: '';
	return `- ${a.name} (${a.scope})${model}: ${a.description}${mcp}`;
}

export async function format_agents_list(): Promise<string> {
	const agents = await discover_agents();
	if (agents.length === 0) return 'No agents found.';

	const lines = [
		`${agents.length} agent(s) available:`,
		'',
		...agents.map(format_agent),
		'',
		'Invoke: Task(subagent_type="<name>", prompt="...")',
	];
	return lines.join('\n');
}

export async function format_agent_search(
	query: string,
): Promise<string> {
	const agents = await discover_agents();
	const q = query.toLowerCase();
	const matches = agents.filter(
		(a) =>
			a.name.toLowerCase().includes(q) ||
			a.description.toLowerCase().includes(q) ||
			a.mcpServers.some((s) => s.toLowerCase().includes(q)),
	);

	if (matches.length === 0) {
		return `No agents matching "${query}". Use list_agents to see all.`;
	}

	return [
		`${matches.length} agent(s) matching "${query}":`,
		'',
		...matches.map(format_agent),
	].join('\n');
}
