import { log } from '@clack/prompts';
import { register_branch } from '../cli/router.js';
import type { ParsedArgs } from '../cli/parse-args.js';
import {
	save_profile,
	load_profile,
	list_profiles,
} from '../core/profile.js';
import { write_claude_config } from '../core/config.js';

// ── save ──────────────────────────────────────────────────────────────

async function save_cmd(args: ParsedArgs): Promise<void> {
	const name = args.positional[0];
	if (!name) {
		console.error('Usage: mcpick-plus profiles save <name>');
		process.exit(1);
	}

	const count = await save_profile(name);
	log.success(`Profile '${name}' saved (${count} integrations)`);
}

// ── load ──────────────────────────────────────────────────────────────

async function load_cmd(args: ParsedArgs): Promise<void> {
	const name = args.positional[0];
	if (!name) {
		console.error('Usage: mcpick-plus profiles load <name>');
		process.exit(1);
	}

	const config = await load_profile(name);
	await write_claude_config(config);
	const count = Object.keys(config.mcpServers || {}).length;
	log.success(`Profile '${name}' applied (${count} integrations)`);
}

// ── list ──────────────────────────────────────────────────────────────

async function list_cmd(args: ParsedArgs): Promise<void> {
	const profiles = await list_profiles();
	if (profiles.length === 0) {
		log.warn('No profiles found in ~/.claude/mcpick/profiles/');
		log.info('Create .json files there to use profiles');
		return;
	}

	for (const p of profiles) {
		log.info(`${p.name} (${p.serverCount} integrations)`);
	}
}

// ── register ──────────────────────────────────────────────────────────

export function register(): void {
	register_branch('profiles', {
		save: save_cmd,
		load: load_cmd,
		list: list_cmd,
	});
}
