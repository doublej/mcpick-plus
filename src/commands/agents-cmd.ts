import { log } from '@clack/prompts';
import { register_branch } from '../cli/router.js';
import type { ParsedArgs } from '../cli/parse-args.js';
import type { AgentLayer } from '../core/agents.js';
import { discover_agents } from '../core/agents.js';
import { get_merged_servers } from '../data/catalog.js';
import {
	agent_noninteractive,
	agent_list,
	agent_remove,
} from './agent.js';

// ── create ────────────────────────────────────────────────────────────

async function create_cmd(args: ParsedArgs): Promise<void> {
	const name = args.positional[0];
	if (!name) {
		console.error(
			'Usage: mcpick-plus agents create <name> --integrations a,b [--layer project|user] [--model sonnet|haiku] [--description "..."]',
		);
		process.exit(1);
	}

	const integrations_raw = args.flags['integrations'] as
		| string
		| undefined;
	const servers = integrations_raw
		? integrations_raw
				.split(',')
				.map((s) => s.trim())
				.filter(Boolean)
		: [];

	const layer = (args.global.layer ?? 'project') as AgentLayer;
	const model = (args.flags['model'] as string) ?? 'default';
	const description = args.flags['description'] as string | undefined;

	await agent_noninteractive({
		name,
		description,
		servers,
		model: model as 'default' | 'sonnet' | 'haiku',
		scope: layer,
	});
}

// ── list ──────────────────────────────────────────────────────────────

async function list_cmd(args: ParsedArgs): Promise<void> {
	const layer = args.global.layer as AgentLayer | undefined;
	await agent_list(layer);
}

// ── show ──────────────────────────────────────────────────────────────

async function show_cmd(args: ParsedArgs): Promise<void> {
	const name = args.positional[0];
	if (!name) {
		console.error('Usage: mcpick-plus agents show <name>');
		process.exit(1);
	}

	const layer = args.global.layer as AgentLayer | undefined;
	const scopes = layer ? [layer] : undefined;
	const agents = await discover_agents(scopes);
	const agent = agents.find((a) => a.name === name);

	if (!agent) {
		console.error(`Agent '${name}' not found.`);
		process.exit(1);
	}

	const lines = [`# Agent: ${agent.name}`, ''];
	lines.push(`- Layer: ${agent.scope}`);
	if (agent.description)
		lines.push(`- Description: ${agent.description}`);
	if (agent.model) lines.push(`- Model: ${agent.model}`);
	if (agent.mcpServers.length)
		lines.push(`- Integrations: ${agent.mcpServers.join(', ')}`);
	if (agent.tools.length)
		lines.push(`- Tools: ${agent.tools.join(', ')}`);
	console.log(lines.join('\n'));
}

// ── remove ────────────────────────────────────────────────────────────

async function remove_cmd(args: ParsedArgs): Promise<void> {
	const name = args.positional[0];
	if (!name) {
		console.error(
			'Usage: mcpick-plus agents remove <name> [--layer project|user]',
		);
		process.exit(1);
	}

	const layer = (args.global.layer ?? 'project') as AgentLayer;
	await agent_remove({ name, scope: layer });
}

// ── register ──────────────────────────────────────────────────────────

export function register(): void {
	register_branch('agents', {
		create: create_cmd,
		list: list_cmd,
		show: show_cmd,
		remove: remove_cmd,
	});
}
