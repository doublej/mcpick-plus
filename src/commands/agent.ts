import { readdir, unlink, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import {
	confirm,
	intro,
	isCancel,
	log,
	multiselect,
	outro,
	select,
	text,
} from '@clack/prompts';
import { CatalogEntry, get_merged_servers } from '../data/catalog.js';
import {
	ensure_directory_exists,
	get_current_project_path,
} from '../utils/paths.js';
import {
	merge_global_scope,
	merge_project_scope,
	prepend_gateway,
} from './init.js';

export type AgentScope = 'project' | 'global';
type AgentModel = 'default' | 'sonnet' | 'haiku';

interface AgentOpts {
	name: string;
	description?: string;
	servers: string[];
	model: AgentModel;
	scope: AgentScope;
}

function get_agents_dir(scope: AgentScope = 'project'): string {
	if (scope === 'global') return join(homedir(), '.claude', 'agents');
	return join(get_current_project_path(), '.claude', 'agents');
}

function scope_label(scope: AgentScope): string {
	return scope === 'global' ? '~/.claude/agents/' : '.claude/agents/';
}

function validate_agent_name(name: string): string | undefined {
	if (!name || name.trim().length === 0) return 'Name is required';
	if (!/^[a-z0-9-]+$/.test(name))
		return 'Use only lowercase letters, numbers, and hyphens';
}

function build_tools_field(servers: string[]): string {
	const base_tools = [
		'Read',
		'Write',
		'Edit',
		'Bash',
		'Glob',
		'Grep',
	];
	const mcp_tools = servers.map((s) => `mcp__${s}`);
	return [...base_tools, ...mcp_tools].join(', ');
}

function yaml_value(val: string): string {
	if (/[:{}\[\],&*?|>!%@`'"]/.test(val) || val.includes(' ')) {
		return `"${val.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
	}
	return val;
}

function build_mcp_servers_yaml(entries: CatalogEntry[]): string[] {
	if (entries.length === 0) return [];

	const lines: string[] = ['mcpServers:'];
	for (const entry of entries) {
		lines.push(`  ${entry.name}:`);
		const cfg = entry.config as Record<string, unknown>;

		for (const [key, value] of Object.entries(cfg)) {
			if (value === undefined || value === null) continue;

			if (typeof value === 'string') {
				lines.push(`    ${key}: ${yaml_value(value)}`);
			} else if (Array.isArray(value)) {
				if (value.length === 0) continue;
				lines.push(`    ${key}:`);
				for (const item of value) {
					lines.push(`      - ${yaml_value(String(item))}`);
				}
			} else if (typeof value === 'object') {
				const obj = value as Record<string, string>;
				if (Object.keys(obj).length === 0) continue;
				lines.push(`    ${key}:`);
				for (const [k, v] of Object.entries(obj)) {
					lines.push(`      ${k}: ${yaml_value(v)}`);
				}
			}
		}
	}
	return lines;
}

function build_frontmatter(
	opts: AgentOpts,
	entries: CatalogEntry[],
): string {
	const lines = [
		'---',
		`name: ${opts.name}`,
		`description: ${opts.description ?? `Agent specialized for ${opts.servers.join(', ') || 'general tasks'}`}`,
	];
	if (opts.model !== 'default') lines.push(`model: ${opts.model}`);
	if (opts.servers.length > 0) {
		lines.push(`tools: ${build_tools_field(opts.servers)}`);
	}
	if (entries.length > 0) {
		lines.push(...build_mcp_servers_yaml(entries));
	}
	lines.push('---');
	return lines.join('\n');
}

function build_agent_body(entries: CatalogEntry[]): string {
	const lines = ['', '## Role', ''];
	if (entries.length === 0) {
		lines.push('General-purpose agent.', '');
		return lines.join('\n');
	}

	lines.push(
		'Specialized agent with access to the following MCP tools:',
		'',
	);
	for (const entry of entries) {
		lines.push(
			`- **${entry.name}** (\`mcp__${entry.name}__*\`): ${entry.description}`,
		);
	}

	lines.push(
		'',
		'## When invoked',
		'',
		'1. Read the task from your briefing',
		'2. Use the MCP tools above to complete it',
		'3. Return a concise result summary to the caller',
	);

	return lines.join('\n');
}

function build_agent_markdown(
	opts: AgentOpts,
	entries: CatalogEntry[],
): string {
	return `${build_frontmatter(opts, entries)}\n${build_agent_body(entries)}\n`;
}

async function write_agent_file(
	name: string,
	content: string,
	scope: AgentScope = 'project',
): Promise<string> {
	const dir = get_agents_dir(scope);
	await ensure_directory_exists(dir);
	const path = join(dir, `${name}.md`);
	await writeFile(path, content, 'utf-8');
	return path;
}

async function list_agent_files(
	scope: AgentScope,
): Promise<string[]> {
	try {
		return (await readdir(get_agents_dir(scope))).filter((f) =>
			f.endsWith('.md'),
		);
	} catch {
		return [];
	}
}

export async function agent_list(scope?: AgentScope): Promise<void> {
	const scopes: AgentScope[] = scope
		? [scope]
		: ['project', 'global'];
	let found = false;

	for (const s of scopes) {
		const files = await list_agent_files(s);
		if (files.length === 0) continue;
		found = true;
		log.info(`${scope_label(s)}`);
		for (const file of files) {
			log.message(`  ${file.replace(/\.md$/, '')}`);
		}
	}

	if (!found) {
		log.info('No agents found');
	}
}

export async function agent_noninteractive(opts: {
	name: string;
	description?: string;
	servers: string[];
	model: AgentModel;
	scope: AgentScope;
}): Promise<void> {
	const name_error = validate_agent_name(opts.name);
	if (name_error) throw new Error(name_error);

	const available = await get_merged_servers();
	const available_names = new Set(available.map((s) => s.name));

	const unknown = opts.servers.filter((n) => !available_names.has(n));
	if (unknown.length > 0) {
		throw new Error(
			`Unknown servers: ${unknown.join(', ')}. Run 'mcpick-plus init --list' to see available servers.`,
		);
	}

	const entries = available.filter((s) =>
		opts.servers.includes(s.name),
	);
	const content = build_agent_markdown(
		{ ...opts, scope: opts.scope },
		entries,
	);
	const path = await write_agent_file(opts.name, content, opts.scope);
	log.success(`Created agent: ${path}`);

	if (entries.length > 0) {
		const with_gateway = prepend_gateway(entries);
		if (opts.scope === 'project') {
			await merge_project_scope(with_gateway);
		} else {
			await merge_global_scope(with_gateway);
		}
	}
}

export async function agent_remove(opts: {
	name: string;
	scope: AgentScope;
}): Promise<void> {
	const name_error = validate_agent_name(opts.name);
	if (name_error) throw new Error(name_error);

	const dir = get_agents_dir(opts.scope);
	const path = join(dir, `${opts.name}.md`);

	try {
		await unlink(path);
		log.success(`Removed agent: ${path}`);
	} catch {
		throw new Error(
			`Agent '${opts.name}' not found in ${scope_label(opts.scope)}`,
		);
	}
}

async function ask_scope(): Promise<AgentScope | null> {
	const scope = await select<AgentScope>({
		message: 'Scope:',
		options: [
			{
				value: 'project',
				label: 'Project',
				hint: '.claude/agents/ (shared via git)',
			},
			{
				value: 'global',
				label: 'Global',
				hint: '~/.claude/agents/ (all projects)',
			},
		],
		initialValue: 'project',
	});
	return isCancel(scope) ? null : scope;
}

export async function agent_interactive(): Promise<void> {
	intro('mcpick-plus agent - Create a Claude Code agent');

	const scope = await ask_scope();
	if (!scope) {
		outro('Cancelled');
		return;
	}

	const name = await text({
		message: 'Agent name:',
		placeholder: 'e.g. docs-helper, code-reviewer',
		validate: validate_agent_name,
	});
	if (isCancel(name)) {
		outro('Cancelled');
		return;
	}

	// Check if agent already exists
	const existing_path = join(get_agents_dir(scope), `${name}.md`);
	try {
		const { access } = await import('node:fs/promises');
		await access(existing_path);
		const overwrite = await confirm({
			message: `Agent '${name}' already exists in ${scope_label(scope)}. Overwrite?`,
		});
		if (isCancel(overwrite) || !overwrite) {
			outro('Cancelled');
			return;
		}
	} catch {
		// File doesn't exist, continue
	}

	const description = await text({
		message: 'Description (optional):',
		placeholder: 'What this agent specializes in',
	});
	if (isCancel(description)) {
		outro('Cancelled');
		return;
	}

	const available = await get_merged_servers();
	let selected_names: string[] = [];

	if (available.length > 0) {
		const selected = await multiselect({
			message: 'Select MCP servers for this agent:',
			options: available.map((s) => ({
				value: s.name,
				label: s.name,
				hint: s.description,
			})),
			required: false,
		});
		if (isCancel(selected)) {
			outro('Cancelled');
			return;
		}
		selected_names = selected;
	}

	const model = await select<AgentModel>({
		message: 'Model preference:',
		options: [
			{
				value: 'default',
				label: 'Default',
				hint: 'Uses whatever model is configured',
			},
			{
				value: 'sonnet',
				label: 'Sonnet',
				hint: 'Fast and capable',
			},
			{
				value: 'haiku',
				label: 'Haiku',
				hint: 'Fastest and most affordable',
			},
		],
		initialValue: 'default',
	});
	if (isCancel(model)) {
		outro('Cancelled');
		return;
	}

	const entries = available.filter((s) =>
		selected_names.includes(s.name),
	);
	const opts: AgentOpts = {
		name,
		description: description || undefined,
		servers: selected_names,
		model,
		scope,
	};

	const content = build_agent_markdown(opts, entries);
	const path = await write_agent_file(name, content, scope);
	log.success(`Created agent: ${path}`);

	if (entries.length > 0) {
		const with_gateway = prepend_gateway(entries);
		if (scope === 'project') {
			await merge_project_scope(with_gateway);
		} else {
			await merge_global_scope(with_gateway);
		}
	}

	outro('Done!');
}

export async function agent_remove_interactive(): Promise<void> {
	intro('mcpick-plus agent - Remove a Claude Code agent');

	const scope = await ask_scope();
	if (!scope) {
		outro('Cancelled');
		return;
	}

	const files = await list_agent_files(scope);
	if (files.length === 0) {
		log.info(`No agents found in ${scope_label(scope)}`);
		outro('');
		return;
	}

	const selected = await select<string>({
		message: 'Select agent to remove:',
		options: files.map((f) => {
			const name = f.replace(/\.md$/, '');
			return { value: name, label: name };
		}),
	});
	if (isCancel(selected)) {
		outro('Cancelled');
		return;
	}

	const ok = await confirm({
		message: `Remove agent '${selected}' from ${scope_label(scope)}?`,
	});
	if (isCancel(ok) || !ok) {
		outro('Cancelled');
		return;
	}

	const path = join(get_agents_dir(scope), `${selected}.md`);
	await unlink(path);
	log.success(`Removed agent: ${path}`);

	outro('Done!');
}
