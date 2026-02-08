import { log } from '@clack/prompts';
import { register_branch } from '../cli/router.js';
import type { ParsedArgs } from '../cli/parse-args.js';
import { resolve_server_config } from '../core/config.js';
import {
	list_server_tools,
	call_server_tool,
} from '../core/mcp-client.js';

// ── tools ─────────────────────────────────────────────────────────────

async function tools_cmd(args: ParsedArgs): Promise<void> {
	const target = args.positional[0];
	if (!target) {
		console.error('Usage: mcpick-plus mcp tools <integration|agent>');
		process.exit(1);
	}

	const resolved = await resolve_server_config(target);
	if (!resolved) {
		throw new Error(
			`Integration '${target}' not found. Run 'mcpick-plus integrations list' to see installed integrations.`,
		);
	}

	log.info(`Tools for ${target} (${resolved.layer}):`);
	const tools = await list_server_tools(resolved.config);
	if (tools.length === 0) {
		log.info('  (no tools)');
		return;
	}
	for (const t of tools) {
		log.message(`  ${t.name}: ${t.description}`);
	}
}

// ── call ──────────────────────────────────────────────────────────────

async function call_cmd(args: ParsedArgs): Promise<void> {
	const target = args.positional[0];
	const tool = args.positional[1];
	if (!target || !tool) {
		console.error(
			"Usage: mcpick-plus mcp call <integration|agent> <tool> [--arg key=value] [--json '{...}']",
		);
		process.exit(1);
	}

	const resolved = await resolve_server_config(target);
	if (!resolved) {
		throw new Error(
			`Integration '${target}' not found. Run 'mcpick-plus integrations list' to see installed integrations.`,
		);
	}

	const call_args: Record<string, unknown> = {};

	// Parse --arg key=value
	const arg_values = args.flags['arg'];
	if (arg_values) {
		const items = Array.isArray(arg_values)
			? arg_values
			: [arg_values];
		for (const item of items) {
			if (typeof item === 'string') {
				const eq = item.indexOf('=');
				if (eq > 0) {
					call_args[item.slice(0, eq)] = item.slice(eq + 1);
				}
			}
		}
	}

	// Parse --json '{...}'
	const json_value = args.flags['json'];
	if (typeof json_value === 'string') {
		try {
			Object.assign(call_args, JSON.parse(json_value));
		} catch (e) {
			console.error(
				`Invalid JSON for --json flag: ${(e as Error).message}\nReceived: ${json_value}`,
			);
			process.exit(1);
		}
	}

	const result = await call_server_tool(
		resolved.config,
		tool,
		call_args,
	);
	console.log(result);
}

// ── register ──────────────────────────────────────────────────────────

export function register(): void {
	register_branch('mcp', {
		tools: tools_cmd,
		call: call_cmd,
	});
}
