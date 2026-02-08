import { readdir, readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { get_current_project_path } from '../utils/paths.js';

export type AgentScope = 'project' | 'global';

export interface SubAgent {
	name: string;
	description: string;
	model?: string;
	scope: AgentScope;
	mcpServers: string[];
	tools: string[];
	body: string;
}

function get_agents_dir(scope: AgentScope): string {
	if (scope === 'global') return join(homedir(), '.claude', 'agents');
	return join(get_current_project_path(), '.claude', 'agents');
}

export function parse_frontmatter(raw: string): {
	fields: Record<string, string>;
	mcpServers: string[];
	body: string;
} {
	const match = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
	if (!match) return { fields: {}, mcpServers: [], body: raw.trim() };

	const fields: Record<string, string> = {};
	const mcp_servers: string[] = [];
	let in_mcp = false;

	for (const line of match[1].split('\n')) {
		if (line.startsWith('mcpServers:')) {
			in_mcp = true;
			continue;
		}
		if (in_mcp) {
			const server_match = line.match(/^\s{2}(\S+):$/);
			if (server_match) {
				mcp_servers.push(server_match[1]);
				continue;
			}
			if (/^\s{4}/.test(line)) continue;
			in_mcp = false;
		}
		const kv = line.match(/^(\w[\w-]*):\s*(.+)$/);
		if (kv) fields[kv[1]] = kv[2];
	}

	return { fields, mcpServers: mcp_servers, body: match[2].trim() };
}

async function read_agent(
	scope: AgentScope,
	filename: string,
): Promise<SubAgent | null> {
	try {
		const raw = await readFile(
			join(get_agents_dir(scope), filename),
			'utf-8',
		);
		const { fields, mcpServers, body } = parse_frontmatter(raw);
		const slug = filename.replace(/\.md$/, '');
		const tools_raw = fields.tools ?? '';
		const tools = tools_raw
			.split(',')
			.map((t) => t.trim())
			.filter(Boolean);

		return {
			name: fields.name ?? slug,
			description: fields.description ?? '',
			model: fields.model,
			scope,
			mcpServers,
			tools,
			body,
		};
	} catch {
		return null;
	}
}

async function list_agents_for_scope(
	scope: AgentScope,
): Promise<SubAgent[]> {
	let files: string[];
	try {
		files = (await readdir(get_agents_dir(scope))).filter((f) =>
			f.endsWith('.md'),
		);
	} catch {
		return [];
	}
	const results = await Promise.all(
		files.map((f) => read_agent(scope, f)),
	);
	return results.filter((a): a is SubAgent => a !== null);
}

export async function discover_agents(
	scopes?: AgentScope[],
): Promise<SubAgent[]> {
	const target_scopes = scopes ?? ['project', 'global'];
	const all: SubAgent[] = [];
	for (const s of target_scopes) {
		all.push(...(await list_agents_for_scope(s)));
	}
	return all;
}

export async function get_agent(
	name: string,
): Promise<SubAgent | null> {
	const agents = await discover_agents();
	return agents.find((a) => a.name === name) || null;
}

export async function count_agents(): Promise<number> {
	const agents = await discover_agents();
	return agents.length;
}
