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
import { add_server } from './commands/add-server.js';
import { backup_config } from './commands/backup.js';
import { show_dashboard } from './commands/dashboard.js';
import { edit_config } from './commands/edit-config.js';
import {
	agent_interactive,
	agent_list,
	agent_noninteractive,
	agent_remove,
	agent_remove_interactive,
} from './commands/agent.js';
import type { AgentScope } from './commands/agent.js';
import {
	init_interactive,
	init_list,
	init_noninteractive,
} from './commands/init.js';
import { list_servers } from './commands/list.js';
import { prime } from './commands/prime.js';
import { run_list_tools, run_call_tool } from './commands/run.js';
import { get_catalog_path } from './data/catalog.js';
import { cli_index, cli_describe } from './commands/index-cmd.js';
import { manage_plugins } from './commands/plugins.js';
import { restore_config } from './commands/restore.js';
import { write_claude_config } from './core/config.js';
import {
	list_profiles,
	load_profile,
	save_profile,
} from './core/profile.js';
import { MenuAction } from './types.js';

interface CliArgs {
	subcommand?: 'init' | 'agent' | 'index' | 'prime' | 'list' | 'run';
	profile?: string;
	saveProfile?: string;
	listProfiles?: boolean;
	catalogPath?: boolean;
	// init flags
	initList?: boolean;
	initServers?: string[];
	initScope?: 'project' | 'local';
	// agent flags
	agentList?: boolean;
	agentRemove?: boolean;
	agentName?: string;
	agentServers?: string[];
	agentModel?: 'default' | 'sonnet' | 'haiku';
	agentDescription?: string;
	agentScope?: AgentScope;
	// index flags
	indexServer?: string;
	indexTool?: string;
	// prime flags
	primeName?: string;
	primeScope?: AgentScope;
	// list flags
	listScope?: 'project' | 'local' | 'user' | 'plugin';
	// run flags
	runServer?: string;
	runTool?: string;
	runListTools?: boolean;
	runArgs?: Record<string, unknown>;
}

function parse_args(): CliArgs {
	const args = process.argv.slice(2);
	const result: CliArgs = {};

	// Detect 'init' subcommand
	if (args[0] === 'init') {
		result.subcommand = 'init';
		for (let i = 1; i < args.length; i++) {
			if (args[i] === '--list') {
				result.initList = true;
			} else if (args[i] === '--servers') {
				result.initServers = (args[i + 1] ?? '')
					.split(',')
					.map((s) => s.trim())
					.filter(Boolean);
				i++;
			} else if (args[i] === '--scope') {
				const scope = args[i + 1];
				if (scope === 'project' || scope === 'local') {
					result.initScope = scope;
				}
				i++;
			}
		}
		return result;
	}

	// Detect 'index' subcommand
	if (args[0] === 'index') {
		result.subcommand = 'index';
		result.indexServer = args[1]; // optional: server name or number
		result.indexTool = args[2]; // optional: tool name or number
		return result;
	}

	// Detect 'agent' subcommand
	if (args[0] === 'agent') {
		result.subcommand = 'agent';
		for (let i = 1; i < args.length; i++) {
			if (args[i] === '--list') {
				result.agentList = true;
			} else if (args[i] === '--remove') {
				result.agentRemove = true;
			} else if (args[i] === '--name') {
				result.agentName = args[i + 1];
				i++;
			} else if (args[i] === '--servers') {
				result.agentServers = (args[i + 1] ?? '')
					.split(',')
					.map((s) => s.trim())
					.filter(Boolean);
				i++;
			} else if (args[i] === '--model') {
				const model = args[i + 1];
				if (
					model === 'default' ||
					model === 'sonnet' ||
					model === 'haiku'
				) {
					result.agentModel = model;
				}
				i++;
			} else if (args[i] === '--description') {
				result.agentDescription = args[i + 1];
				i++;
			} else if (args[i] === '--scope') {
				const scope = args[i + 1];
				if (scope === 'project' || scope === 'global') {
					result.agentScope = scope;
				}
				i++;
			}
		}
		return result;
	}

	// Detect 'list' subcommand
	if (args[0] === 'list') {
		result.subcommand = 'list';
		for (let i = 1; i < args.length; i++) {
			if (args[i] === '--scope') {
				const scope = args[i + 1];
				if (
					scope === 'project' ||
					scope === 'local' ||
					scope === 'user' ||
					scope === 'plugin'
				) {
					result.listScope = scope;
				}
				i++;
			}
		}
		return result;
	}

	// Detect 'run' subcommand
	if (args[0] === 'run') {
		result.subcommand = 'run';
		result.runServer = args[1];
		if (args[2] === '--list-tools') {
			result.runListTools = true;
		} else if (args[2]) {
			result.runTool = args[2];
			const run_args: Record<string, unknown> = {};
			for (let i = 3; i < args.length; i++) {
				if (args[i] === '--arg') {
					const pair = args[i + 1];
					if (pair) {
						const eq = pair.indexOf('=');
						if (eq > 0) {
							run_args[pair.slice(0, eq)] = pair.slice(eq + 1);
						}
					}
					i++;
				} else if (args[i] === '--json') {
					try {
						Object.assign(run_args, JSON.parse(args[i + 1]));
					} catch {
						// invalid JSON, skip
					}
					i++;
				}
			}
			result.runArgs = run_args;
		} else {
			result.runListTools = true;
		}
		return result;
	}

	// Detect 'prime' subcommand
	if (args[0] === 'prime') {
		result.subcommand = 'prime';
		for (let i = 1; i < args.length; i++) {
			if (args[i] === '--scope') {
				const scope = args[i + 1];
				if (scope === 'project' || scope === 'global') {
					result.primeScope = scope;
				}
				i++;
			} else if (!args[i].startsWith('--')) {
				result.primeName = args[i];
			}
		}
		return result;
	}

	for (let i = 0; i < args.length; i++) {
		if (args[i] === '--profile' || args[i] === '-p') {
			result.profile = args[i + 1];
			i++;
		} else if (args[i] === '--save-profile' || args[i] === '-s') {
			result.saveProfile = args[i + 1];
			i++;
		} else if (args[i] === '--list-profiles' || args[i] === '-l') {
			result.listProfiles = true;
		} else if (args[i] === '--catalog-path') {
			result.catalogPath = true;
		}
	}

	return result;
}

async function apply_profile(name: string): Promise<void> {
	intro(`mcpick-plus - Loading profile: ${name}`);

	try {
		const profile_config = await load_profile(name);
		await write_claude_config(profile_config);
		const server_count = Object.keys(
			profile_config.mcpServers || {},
		).length;
		log.success(
			`Profile '${name}' applied (${server_count} servers)`,
		);
		outro('Done!');
	} catch (error) {
		if (error instanceof Error) {
			cancel(error.message);
		} else {
			cancel('Failed to load profile');
		}
		process.exit(1);
	}
}

async function show_profiles(): Promise<void> {
	intro('mcpick-plus - Available Profiles');

	const profiles = await list_profiles();
	if (profiles.length === 0) {
		log.warn('No profiles found in ~/.claude/mcpick/profiles/');
		log.info('Create .json files there to use profiles');
	} else {
		for (const p of profiles) {
			log.info(`${p.name} (${p.serverCount} servers)`);
		}
	}

	outro('');
}

async function create_profile(name: string): Promise<void> {
	intro(`mcpick-plus - Saving profile: ${name}`);

	try {
		const server_count = await save_profile(name);
		log.success(`Profile '${name}' saved (${server_count} servers)`);
		outro('Done!');
	} catch (error) {
		if (error instanceof Error) {
			cancel(error.message);
		} else {
			cancel('Failed to save profile');
		}
		process.exit(1);
	}
}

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
			hint: `${p.serverCount} servers`,
		})),
	});

	if (isCancel(profile_name)) return;

	const profile_config = await load_profile(profile_name);
	await write_claude_config(profile_config);
	const server_count = Object.keys(
		profile_config.mcpServers || {},
	).length;
	log.success(
		`Profile '${profile_name}' applied (${server_count} servers)`,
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

	const server_count = await save_profile(name);
	log.success(`Profile '${name}' saved (${server_count} servers)`);
}

async function main(): Promise<void> {
	const args = parse_args();

	// Handle 'init' subcommand
	if (args.subcommand === 'init') {
		if (args.initList) {
			await init_list();
			return;
		}
		if (args.initServers) {
			await init_noninteractive({
				servers: args.initServers,
				scope: args.initScope ?? 'project',
			});
			return;
		}
		await init_interactive();
		return;
	}

	// Handle 'index' subcommand
	if (args.subcommand === 'index') {
		if (args.indexServer) {
			cli_describe(args.indexServer, args.indexTool);
		} else {
			cli_index();
		}
		return;
	}

	// Handle 'agent' subcommand
	if (args.subcommand === 'agent') {
		if (args.agentList) {
			await agent_list(args.agentScope);
			return;
		}
		if (args.agentRemove) {
			if (args.agentName) {
				await agent_remove({
					name: args.agentName,
					scope: args.agentScope ?? 'project',
				});
			} else {
				await agent_remove_interactive();
			}
			return;
		}
		if (args.agentName && args.agentServers) {
			await agent_noninteractive({
				name: args.agentName,
				description: args.agentDescription,
				servers: args.agentServers,
				model: args.agentModel ?? 'default',
				scope: args.agentScope ?? 'project',
			});
			return;
		}
		await agent_interactive();
		return;
	}

	// Handle 'list' subcommand
	if (args.subcommand === 'list') {
		await list_servers(args.listScope);
		return;
	}

	// Handle 'run' subcommand
	if (args.subcommand === 'run') {
		if (!args.runServer) {
			console.error(
				"Usage: mcpick-plus run <server> [--list-tools | <tool> [--arg key=value] [--json '{}']]",
			);
			process.exit(1);
		}
		if (args.runListTools) {
			await run_list_tools(args.runServer);
		} else if (args.runTool) {
			await run_call_tool(
				args.runServer,
				args.runTool,
				args.runArgs ?? {},
			);
		}
		return;
	}

	// Handle 'prime' subcommand
	if (args.subcommand === 'prime') {
		await prime({
			name: args.primeName,
			scope: args.primeScope,
		});
		return;
	}

	// Handle --catalog-path
	if (args.catalogPath) {
		console.log(get_catalog_path());
		return;
	}

	// Handle --list-profiles
	if (args.listProfiles) {
		await show_profiles();
		return;
	}

	// Handle --save-profile <name>
	if (args.saveProfile) {
		await create_profile(args.saveProfile);
		return;
	}

	// Handle --profile <name>
	if (args.profile) {
		await apply_profile(args.profile);
		return;
	}

	intro('mcpick-plus - Enhanced MCP Configuration Manager');

	while (true) {
		try {
			const action = await select({
				message: 'What would you like to do?',
				options: [
					{
						value: 'edit-config' as MenuAction,
						label: 'Enable / Disable MCP servers',
						hint: 'Toggle MCP servers on/off',
					},
					{
						value: 'manage-plugins' as MenuAction,
						label: 'Manage plugins',
						hint: 'Toggle plugins and their MCPs',
					},
					{
						value: 'dashboard' as MenuAction,
						label: 'MCP cost dashboard',
						hint: 'Analyze token & performance costs',
					},
					{
						value: 'backup' as MenuAction,
						label: 'Backup config',
						hint: 'Create a timestamped backup',
					},
					{
						value: 'add-server' as MenuAction,
						label: 'Add MCP server',
						hint: 'Register a new MCP server',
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

main().catch((error) => {
	console.error('Fatal error:', error);
	process.exit(1);
});
