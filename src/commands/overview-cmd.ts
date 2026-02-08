import { register_branch } from '../cli/router.js';
import type { ParsedArgs } from '../cli/parse-args.js';
import { prime } from './prime.js';
import type { AgentLayer } from '../core/agents.js';

async function overview_handler(args: ParsedArgs): Promise<void> {
	const name = args.positional[0];
	const layer = args.global.layer as AgentLayer | undefined;

	await prime({
		name,
		scope: layer,
	});
}

export function register(): void {
	register_branch('overview', overview_handler);
}
