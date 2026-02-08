import type { ParsedArgs } from './parse-args.js';

type Handler = (args: ParsedArgs) => Promise<void>;
type BranchMap = Record<string, Handler>;

const BRANCHES: Record<string, BranchMap | Handler> = {};

const BRANCH_DESCRIPTIONS: Record<string, string> = {
	integrations:
		'Manage MCP integrations (catalog, enable, disable, list, describe)',
	agents: 'Manage Claude Code agents (create, list, show, remove)',
	profiles: 'Configuration profiles (save, load, list)',
	layers: 'Configuration layer paths and effective config',
	mcp: 'MCP runtime tools (tools, call)',
	overview: 'System overview and agent details',
};

export function register_branch(
	branch: string,
	commands: BranchMap | Handler,
): void {
	BRANCHES[branch] = commands;
}

function print_usage(): void {
	console.log('mcpick-plus <branch> <command> [options]\n');
	console.log('Branches:\n');

	for (const [name, desc] of Object.entries(BRANCH_DESCRIPTIONS)) {
		console.log(`  ${name.padEnd(16)} ${desc}`);
	}

	console.log('\nGlobal flags:\n');
	console.log(
		'  --layer <layer>    Target layer (project, local, user)',
	);
	console.log('  --format <fmt>     Output format (table, json)');
	console.log('  --cwd <path>       Override working directory');
	console.log('  --quiet, -q        Suppress non-essential output');
	console.log('  --verbose, -v      Enable verbose output');
	console.log('\nRun mcpick-plus <branch> for branch-specific help.');
}

function print_branch_help(
	branch: string,
	commands: BranchMap,
): void {
	console.log(`mcpick-plus ${branch} <command> [options]\n`);
	console.log('Commands:\n');
	for (const cmd of Object.keys(commands)) {
		console.log(`  ${cmd}`);
	}
}

export async function route(args: ParsedArgs): Promise<boolean> {
	if (!args.branch) return false;

	const branch = BRANCHES[args.branch];
	if (!branch) {
		console.error(`Unknown branch: "${args.branch}"\n`);
		print_usage();
		process.exit(1);
	}

	// Branch is a single handler (e.g. overview)
	if (typeof branch === 'function') {
		await branch(args);
		return true;
	}

	// Branch is a command map
	if (!args.command) {
		print_branch_help(args.branch, branch);
		return true;
	}

	const handler = branch[args.command];
	if (!handler) {
		console.error(
			`Unknown command: "${args.command}" for branch "${args.branch}"\n`,
		);
		print_branch_help(args.branch, branch);
		process.exit(1);
	}

	await handler(args);
	return true;
}

export { print_usage };
