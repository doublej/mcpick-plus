#!/usr/bin/env node

import {
	cancel,
	intro,
	isCancel,
	outro,
	select,
} from '@clack/prompts';
import { parse_args } from './cli/parse-args.js';
import { route } from './cli/router.js';
import { backup_config } from './commands/backup.js';
import { show_dashboard } from './commands/dashboard.js';
import { edit_config } from './commands/edit-config.js';
import {
	agent_interactive,
	agent_remove_interactive,
} from './commands/agent.js';
import { manage_plugins } from './commands/plugins.js';
import { restore_config } from './commands/restore.js';
import type { MenuAction } from './types.js';

// ── Branch registrations ──────────────────────────────────────────────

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

// ── 2-level interactive sub-menus ─────────────────────────────────────

async function integrations_submenu(): Promise<void> {
	const action = await select({
		message: 'Integrations:',
		options: [
			{
				value: 'enable-disable',
				label: 'Enable / Disable',
				hint: 'Toggle MCP integrations on/off',
			},
			{
				value: 'add',
				label: 'Add new',
				hint: 'Register a custom MCP integration',
			},
			{ value: 'back', label: 'Back' },
		],
	});
	if (isCancel(action) || action === 'back') return;

	if (action === 'enable-disable') await edit_config();
	else if (action === 'add') {
		const { add_server } = await import('./commands/add-server.js');
		await add_server();
	}
}

async function agents_submenu(): Promise<void> {
	const action = await select({
		message: 'Agents:',
		options: [
			{
				value: 'create',
				label: 'Create agent',
				hint: 'Create a .claude/agents/ file',
			},
			{
				value: 'remove',
				label: 'Remove agent',
				hint: 'Delete an agent file',
			},
			{ value: 'back', label: 'Back' },
		],
	});
	if (isCancel(action) || action === 'back') return;

	if (action === 'create') await agent_interactive();
	else if (action === 'remove') await agent_remove_interactive();
}

async function profiles_submenu(): Promise<void> {
	const { list_profiles, load_profile, save_profile } =
		await import('./core/profile.js');
	const { write_claude_config } = await import('./core/config.js');
	const {
		isCancel: ic,
		select: sel,
		text: txt,
		log,
	} = await import('@clack/prompts');

	const action = await sel({
		message: 'Profiles:',
		options: [
			{
				value: 'load',
				label: 'Load profile',
				hint: 'Apply a saved profile',
			},
			{
				value: 'save',
				label: 'Save profile',
				hint: 'Save current config as profile',
			},
			{
				value: 'list',
				label: 'List profiles',
				hint: 'Show all saved profiles',
			},
			{ value: 'back', label: 'Back' },
		],
	});
	if (ic(action) || action === 'back') return;

	if (action === 'list') {
		const profiles = await list_profiles();
		if (profiles.length === 0) {
			log.warn('No profiles found');
			return;
		}
		for (const p of profiles) {
			log.info(`${p.name} (${p.serverCount} integrations)`);
		}
	} else if (action === 'load') {
		const profiles = await list_profiles();
		if (profiles.length === 0) {
			log.warn('No profiles found');
			return;
		}
		const name = await sel({
			message: 'Select a profile to load:',
			options: profiles.map((p) => ({
				value: p.name,
				label: p.name,
				hint: `${p.serverCount} integrations`,
			})),
		});
		if (ic(name)) return;
		const config = await load_profile(name);
		await write_claude_config(config);
		const count = Object.keys(config.mcpServers || {}).length;
		log.success(`Profile '${name}' applied (${count} integrations)`);
	} else if (action === 'save') {
		const name = await txt({
			message: 'Profile name:',
			placeholder: 'e.g. database, web-dev, minimal',
			validate: (v) => {
				if (!v?.trim()) return 'Profile name is required';
				if (!/^[\w-]+$/.test(v))
					return 'Use only letters, numbers, underscores, hyphens';
			},
		});
		if (ic(name)) return;
		const count = await save_profile(name);
		log.success(`Profile '${name}' saved (${count} integrations)`);
	}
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
						value: 'integrations' as MenuAction,
						label: 'Integrations',
						hint: 'Enable, disable, or add MCP integrations',
					},
					{
						value: 'agents' as MenuAction,
						label: 'Agents',
						hint: 'Create or remove agents',
					},
					{
						value: 'profiles' as MenuAction,
						label: 'Profiles',
						hint: 'Save, load, or list profiles',
					},
					{
						value: 'plugins' as MenuAction,
						label: 'Plugins',
						hint: 'Toggle plugins and their MCPs',
					},
					{
						value: 'layers' as MenuAction,
						label: 'Layers',
						hint: 'View config paths and effective config',
					},
					{
						value: 'dashboard' as MenuAction,
						label: 'Dashboard',
						hint: 'Analyse token & performance costs',
					},
					{
						value: 'backup' as MenuAction,
						label: 'Backup config',
						hint: 'Create a timestamped backup',
					},
					{
						value: 'restore' as MenuAction,
						label: 'Restore from backup',
						hint: 'Restore from a previous backup',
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
				case 'integrations':
					await integrations_submenu();
					break;
				case 'agents':
					await agents_submenu();
					break;
				case 'profiles':
					await profiles_submenu();
					break;
				case 'plugins':
					await manage_plugins();
					break;
				case 'layers': {
					const paths = await import('./utils/paths.js');
					console.log('');
					console.log(
						`project    ${paths.get_project_mcp_json_path()}`,
					);
					console.log(
						`local      ${paths.get_local_settings_path()}`,
					);
					console.log(`user       ${paths.get_claude_config_path()}`);
					break;
				}
				case 'dashboard':
					await show_dashboard();
					break;
				case 'backup':
					await backup_config();
					break;
				case 'restore':
					await restore_config();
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

	if (args.global.cwd) process.chdir(args.global.cwd);

	await register_branches();

	const handled = await route(args);
	if (handled) return;

	await interactive_menu();
}

main().catch((error) => {
	console.error('Fatal error:', error);
	process.exit(1);
});
