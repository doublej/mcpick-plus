#!/usr/bin/env node

import {
	cancel,
	intro,
	isCancel,
	log,
	outro,
	select,
	text,
} from '@clack/prompts';
import { parse_args } from './cli/parse-args.js';
import { route } from './cli/router.js';
import { add_server } from './commands/add-server.js';
import { backup_config } from './commands/backup.js';
import { show_dashboard } from './commands/dashboard.js';
import { edit_config } from './commands/edit-config.js';
import {
	agent_interactive,
	agent_remove_interactive,
} from './commands/agent.js';
import { manage_plugins } from './commands/plugins.js';
import { restore_config } from './commands/restore.js';
import { write_claude_config } from './core/config.js';
import {
	list_profiles,
	load_profile,
	save_profile,
} from './core/profile.js';
import type { MenuAction } from './types.js';

// ── Branch registrations (lazy-loaded in each stage) ──────────────────

async function register_branches(): Promise<void> {
	const integrations = await import('./commands/integrations.js');
	const agents_cmd = await import('./commands/agents-cmd.js');
	const profiles_cmd = await import('./commands/profiles-cmd.js');
	const layers_cmd = await import('./commands/layers-cmd.js');
	const mcp_cmd = await import('./commands/mcp-cmd.js');
	const overview_cmd = await import('./commands/overview-cmd.js');

	integrations.register();
	agents_cmd.register();
	profiles_cmd.register();
	layers_cmd.register();
	mcp_cmd.register();
	overview_cmd.register();
}

// ── Interactive menu helpers ──────────────────────────────────────────

async function handle_load_profile(): Promise<void> {
	const profiles = await list_profiles();

	if (profiles.length === 0) {
		log.warn('No profiles found');
		log.info(
			'Save a profile first or create one in ~/.claude/mcpick/profiles/',
		);
		return;
	}

	const profile_name = await select({
		message: 'Select a profile to load:',
		options: profiles.map((p) => ({
			value: p.name,
			label: p.name,
			hint: `${p.serverCount} integrations`,
		})),
	});

	if (isCancel(profile_name)) return;

	const profile_config = await load_profile(profile_name);
	await write_claude_config(profile_config);
	const count = Object.keys(profile_config.mcpServers || {}).length;
	log.success(
		`Profile '${profile_name}' applied (${count} integrations)`,
	);
}

async function handle_save_profile(): Promise<void> {
	const name = await text({
		message: 'Profile name:',
		placeholder: 'e.g. database, web-dev, minimal',
		validate: (value) => {
			if (!value || value.trim().length === 0) {
				return 'Profile name is required';
			}
			if (!/^[\w-]+$/.test(value)) {
				return 'Use only letters, numbers, underscores, hyphens';
			}
		},
	});

	if (isCancel(name)) return;

	const count = await save_profile(name);
	log.success(`Profile '${name}' saved (${count} integrations)`);
}

// ── Interactive menu ──────────────────────────────────────────────────

async function interactive_menu(): Promise<void> {
	intro('mcpick-plus - Enhanced MCP Configuration Manager');

	while (true) {
		try {
			const action = await select({
				message: 'What would you like to do?',
				options: [
					{
						value: 'edit-config' as MenuAction,
						label: 'Enable / Disable integrations',
						hint: 'Toggle MCP integrations on/off',
					},
					{
						value: 'manage-plugins' as MenuAction,
						label: 'Manage plugins',
						hint: 'Toggle plugins and their MCPs',
					},
					{
						value: 'dashboard' as MenuAction,
						label: 'MCP cost dashboard',
						hint: 'Analyse token & performance costs',
					},
					{
						value: 'backup' as MenuAction,
						label: 'Backup config',
						hint: 'Create a timestamped backup',
					},
					{
						value: 'add-server' as MenuAction,
						label: 'Add integration',
						hint: 'Register a new MCP integration',
					},
					{
						value: 'restore' as MenuAction,
						label: 'Restore from backup',
						hint: 'Restore from a previous backup',
					},
					{
						value: 'load-profile' as MenuAction,
						label: 'Load profile',
						hint: 'Apply a saved profile',
					},
					{
						value: 'save-profile' as MenuAction,
						label: 'Save profile',
						hint: 'Save current config as profile',
					},
					{
						value: 'create-agent' as MenuAction,
						label: 'Create agent',
						hint: 'Create a .claude/agents/ file',
					},
					{
						value: 'remove-agent' as MenuAction,
						label: 'Remove agent',
						hint: 'Delete an agent file',
					},
					{
						value: 'exit' as MenuAction,
						label: 'Exit',
						hint: 'Quit mcpick-plus (Esc)',
					},
				],
			});

			if (isCancel(action)) {
				cancel('Operation cancelled');
				break;
			}

			switch (action) {
				case 'edit-config':
					await edit_config();
					break;
				case 'manage-plugins':
					await manage_plugins();
					break;
				case 'dashboard':
					await show_dashboard();
					break;
				case 'backup':
					await backup_config();
					break;
				case 'add-server':
					await add_server();
					break;
				case 'restore':
					await restore_config();
					break;
				case 'load-profile':
					await handle_load_profile();
					break;
				case 'save-profile':
					await handle_save_profile();
					break;
				case 'create-agent':
					await agent_interactive();
					break;
				case 'remove-agent':
					await agent_remove_interactive();
					break;
				case 'exit':
					outro('Goodbye!');
					process.exit(0);
			}
		} catch (error) {
			if (error instanceof Error) {
				cancel(error.message);
			} else {
				cancel('An unexpected error occurred');
			}

			const should_continue = await select({
				message: 'Would you like to continue?',
				options: [
					{ value: true, label: 'Yes, return to main menu' },
					{ value: false, label: 'No, exit' },
				],
			});

			if (isCancel(should_continue) || !should_continue) {
				outro('Goodbye!');
				break;
			}
		}
	}
}

// ── Entry ─────────────────────────────────────────────────────────────

async function main(): Promise<void> {
	const args = parse_args();

	// Apply --cwd if provided
	if (args.global.cwd) process.chdir(args.global.cwd);

	await register_branches();

	// Try 2-level routing first
	const handled = await route(args);
	if (handled) return;

	// No branch provided — launch interactive menu
	await interactive_menu();
}

main().catch((error) => {
	console.error('Fatal error:', error);
	process.exit(1);
});
