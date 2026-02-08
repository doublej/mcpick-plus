import * as v from 'valibot';
import {
	mcp_server_schema,
	mcp_server_schema_base,
} from './core/validation.js';

export type McpServer = v.InferOutput<typeof mcp_server_schema>;
export type McpServerBase = v.InferOutput<
	typeof mcp_server_schema_base
>;

export interface ClaudeConfig {
	mcpServers?: {
		[key: string]: McpServerBase;
	};
}

export interface ServerRegistry {
	servers: McpServer[];
}

export interface BackupInfo {
	filename: string;
	timestamp: Date;
	path: string;
}

export type MenuAction =
	| 'edit-config'
	| 'manage-plugins'
	| 'dashboard'
	| 'backup'
	| 'add-server'
	| 'restore'
	| 'load-profile'
	| 'save-profile'
	| 'create-agent'
	| 'remove-agent'
	| 'exit';

// Layer for MCP integration installation
// - local: Project-specific in ~/.claude.json (default)
// - project: Shared via .mcp.json in project root
// - user: Global in ~/.claude.json for all projects
// - plugin: Bundled in installed plugins
export type McpLayer = 'local' | 'project' | 'user' | 'plugin';

// Layer for plugins specifically
export type PluginScope = 'user' | 'project';

// Plugin discovered from ~/.claude/plugins or .claude/plugins
export interface Plugin {
	name: string;
	path: string;
	scope: PluginScope;
	enabled: boolean;
	description?: string;
	version?: string;
	author?: string;
	mcpServers: Record<string, McpServerBase>;
}

// Cost metrics for MCP analysis dashboard
export interface CostMetrics {
	serverCount: number;
	estimatedStartupMs: number;
	estimatedMemoryMb: number;
	tokenBudgetImpact: string;
	tokenCost: number;
	highOutputRiskCount: number;
}
