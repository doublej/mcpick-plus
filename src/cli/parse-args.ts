import type { McpLayer } from '../types.js';

export interface GlobalFlags {
	layer?: McpLayer;
	format?: 'table' | 'json';
	cwd?: string;
	quiet?: boolean;
	verbose?: boolean;
}

export interface ParsedArgs {
	global: GlobalFlags;
	branch?: string;
	command?: string;
	positional: string[];
	flags: Record<string, string | boolean | string[]>;
}

const GLOBAL_FLAGS = new Set([
	'--layer',
	'--format',
	'--cwd',
	'--quiet',
	'--verbose',
]);

function is_global_flag(arg: string): boolean {
	return GLOBAL_FLAGS.has(arg) || arg === '-q' || arg === '-v';
}

export function parse_args(
	argv: string[] = process.argv.slice(2),
): ParsedArgs {
	const global: GlobalFlags = {};
	const positional: string[] = [];
	const flags: Record<string, string | boolean | string[]> = {};
	let branch: string | undefined;
	let command: string | undefined;

	let i = 0;

	// Extract global flags first
	while (i < argv.length && is_global_flag(argv[i])) {
		const flag = argv[i];
		if (flag === '--layer' && argv[i + 1]) {
			global.layer = argv[++i] as McpLayer;
		} else if (flag === '--format' && argv[i + 1]) {
			global.format = argv[++i] as 'table' | 'json';
		} else if (flag === '--cwd' && argv[i + 1]) {
			global.cwd = argv[++i];
		} else if (flag === '--quiet' || flag === '-q') {
			global.quiet = true;
		} else if (flag === '--verbose' || flag === '-v') {
			global.verbose = true;
		}
		i++;
	}

	// Extract branch
	if (i < argv.length && !argv[i].startsWith('-')) {
		branch = argv[i++];
	}

	// Extract command
	if (i < argv.length && !argv[i].startsWith('-')) {
		command = argv[i++];
	}

	// Remaining args: positional values and flags
	while (i < argv.length) {
		const arg = argv[i];

		// Global flags can appear anywhere
		if (is_global_flag(arg)) {
			if (arg === '--layer' && argv[i + 1]) {
				global.layer = argv[++i] as McpLayer;
			} else if (arg === '--format' && argv[i + 1]) {
				global.format = argv[++i] as 'table' | 'json';
			} else if (arg === '--cwd' && argv[i + 1]) {
				global.cwd = argv[++i];
			} else if (arg === '--quiet' || arg === '-q') {
				global.quiet = true;
			} else if (arg === '--verbose' || arg === '-v') {
				global.verbose = true;
			}
			i++;
			continue;
		}

		if (arg.startsWith('--')) {
			const key = arg.slice(2);
			const next = argv[i + 1];
			if (next && !next.startsWith('-')) {
				// --key value
				const existing = flags[key];
				if (Array.isArray(existing)) {
					existing.push(next);
				} else if (typeof existing === 'string') {
					flags[key] = [existing, next];
				} else {
					flags[key] = next;
				}
				i++;
			} else {
				// --flag (boolean)
				flags[key] = true;
			}
		} else {
			positional.push(arg);
		}
		i++;
	}

	return { global, branch, command, positional, flags };
}
