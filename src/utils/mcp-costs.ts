import type { CostMetrics, McpServerBase, Plugin } from '../types.js';

// Cost estimation constants (based on observed Claude Code behavior)
const STARTUP_MS_PER_STDIO_SERVER = 350;
const STARTUP_MS_PER_HTTP_SERVER = 150;
const MEMORY_MB_PER_STDIO_SERVER = 30;
const MEMORY_MB_PER_HTTP_SERVER = 5;
const TOKEN_COST_PER_SERVER_DESCRIPTION = 150;
const TOKEN_COST_TOOL_OVERHEAD = 500;
const TOKEN_WARNING_THRESHOLD = 10000;
const TOKEN_MAX_THRESHOLD = 25000;

export function calculate_server_startup_ms(
	server: McpServerBase,
): number {
	if (server.type === 'http' || server.type === 'sse') {
		return STARTUP_MS_PER_HTTP_SERVER;
	}
	return STARTUP_MS_PER_STDIO_SERVER;
}

export function calculate_server_memory_mb(
	server: McpServerBase,
): number {
	if (server.type === 'http' || server.type === 'sse') {
		return MEMORY_MB_PER_HTTP_SERVER;
	}
	return MEMORY_MB_PER_STDIO_SERVER;
}

export function calculate_server_token_cost(
	server: McpServerBase,
): number {
	let cost = TOKEN_COST_TOOL_OVERHEAD;
	if (server.description) {
		cost += Math.ceil(server.description.length / 4);
	} else {
		cost += TOKEN_COST_PER_SERVER_DESCRIPTION;
	}
	return cost;
}

export function calculate_metrics(
	servers: Map<string, McpServerBase>,
): CostMetrics {
	let startup_ms = 0;
	let memory_mb = 0;
	let token_cost = 0;
	let high_output_risk_count = 0;

	for (const server of servers.values()) {
		startup_ms += calculate_server_startup_ms(server);
		memory_mb += calculate_server_memory_mb(server);
		token_cost += calculate_server_token_cost(server);

		// Servers without pagination might produce high output
		if (server.type === 'stdio' || !server.type) {
			high_output_risk_count++;
		}
	}

	return {
		serverCount: servers.size,
		estimatedStartupMs: startup_ms,
		estimatedMemoryMb: memory_mb,
		tokenBudgetImpact: format_token_impact(token_cost),
		tokenCost: token_cost,
		highOutputRiskCount: high_output_risk_count,
	};
}

function format_token_impact(tokens: number): string {
	if (tokens < 1000) {
		return `~${tokens} tokens`;
	}
	return `~${(tokens / 1000).toFixed(1)}k tokens`;
}

export function format_dashboard(
	metrics: CostMetrics,
	by_layer: Map<string, number>,
): string {
	const lines: string[] = [];

	lines.push('');
	lines.push('  MCP Cost Analysis Dashboard');
	lines.push('  ═══════════════════════════════════════════');
	lines.push('');
	lines.push('  Integrations Enabled');
	lines.push('  ───────────────────────────────────────────');

	for (const [layer, count] of by_layer) {
		const pad = layer.padEnd(12);
		lines.push(
			`    ${pad} ${count} integration${count !== 1 ? 's' : ''}`,
		);
	}

	lines.push(
		`    ${'Total'.padEnd(12)} ${metrics.serverCount} integrations`,
	);
	lines.push('');

	lines.push('  Performance Impact (Estimated)');
	lines.push('  ───────────────────────────────────────────');
	lines.push(
		`    Startup time   +${(metrics.estimatedStartupMs / 1000).toFixed(1)}s`,
	);
	lines.push(`    Memory usage   +${metrics.estimatedMemoryMb}MB`);
	lines.push('');

	lines.push('  Token Budget Impact');
	lines.push('  ───────────────────────────────────────────');
	lines.push(`    Context cost   ${metrics.tokenBudgetImpact}`);

	if (metrics.highOutputRiskCount > 0) {
		lines.push(
			`    Output risk    ${metrics.highOutputRiskCount} server${metrics.highOutputRiskCount !== 1 ? 's' : ''} may hit ${TOKEN_WARNING_THRESHOLD / 1000}k limit`,
		);
	}

	lines.push('');

	return lines.join('\n');
}

export function get_optimization_tips(
	metrics: CostMetrics,
): string[] {
	const tips: string[] = [];

	if (metrics.serverCount > 10) {
		tips.push(
			'Consider using profiles to switch between server sets',
		);
	}

	if (metrics.estimatedStartupMs > 3000) {
		tips.push(
			'High startup time - consider disabling unused servers',
		);
	}

	if (metrics.tokenCost > 5000) {
		tips.push('High token cost - each server consumes context space');
	}

	if (metrics.highOutputRiskCount > 3) {
		tips.push(
			`${metrics.highOutputRiskCount} stdio servers may produce large outputs (>${TOKEN_WARNING_THRESHOLD / 1000}k tokens)`,
		);
	}

	if (tips.length === 0) {
		tips.push('Your configuration looks optimized!');
	}

	return tips;
}

export function get_token_thresholds() {
	return {
		warning: TOKEN_WARNING_THRESHOLD,
		max: TOKEN_MAX_THRESHOLD,
		maxEnvVar: 'MAX_MCP_OUTPUT_TOKENS',
	};
}
