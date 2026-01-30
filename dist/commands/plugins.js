import { confirm, isCancel, log, multiselect, note, select, } from '@clack/prompts';
import { count_plugin_servers, discover_plugins, toggle_plugin, } from '../core/plugins.js';
function format_plugin_option(plugin) {
    const status = plugin.enabled ? '[ON]' : '[OFF]';
    const servers = Object.keys(plugin.mcpServers).length;
    const server_text = servers === 1 ? '1 MCP' : `${servers} MCPs`;
    return `${status} ${plugin.name} (${server_text})`;
}
function format_plugin_details(plugin) {
    const lines = [];
    lines.push(`Name: ${plugin.name}`);
    if (plugin.version)
        lines.push(`Version: ${plugin.version}`);
    if (plugin.author)
        lines.push(`Author: ${plugin.author}`);
    if (plugin.description)
        lines.push(`Description: ${plugin.description}`);
    lines.push(`Scope: ${plugin.scope}`);
    lines.push(`Status: ${plugin.enabled ? 'Enabled' : 'Disabled'}`);
    lines.push('');
    const mcp_names = Object.keys(plugin.mcpServers);
    if (mcp_names.length > 0) {
        lines.push('MCP Servers:');
        for (const name of mcp_names) {
            const server = plugin.mcpServers[name];
            const type = server.type || 'stdio';
            lines.push(`  - ${name} (${type})`);
        }
    }
    else {
        lines.push('MCP Servers: None');
    }
    return lines.join('\n');
}
export async function manage_plugins() {
    const plugins = await discover_plugins();
    if (plugins.length === 0) {
        log.warn('No plugins found');
        log.info('Plugins are searched in:');
        log.info('  - ~/.claude/plugins/ (user scope)');
        log.info('  - .claude/plugins/ (project scope)');
        return;
    }
    const total_mcps = count_plugin_servers(plugins);
    log.info(`Found ${plugins.length} plugin${plugins.length !== 1 ? 's' : ''} with ${total_mcps} MCP server${total_mcps !== 1 ? 's' : ''}`);
    const action = await select({
        message: 'What would you like to do?',
        options: [
            {
                value: 'toggle',
                label: 'Toggle plugins on/off',
                hint: 'Enable or disable plugin MCPs',
            },
            {
                value: 'details',
                label: 'View plugin details',
                hint: 'See MCP servers in each plugin',
            },
            { value: 'back', label: 'Back to main menu' },
        ],
    });
    if (isCancel(action) || action === 'back')
        return;
    if (action === 'toggle') {
        await toggle_plugins_menu(plugins);
    }
    else if (action === 'details') {
        await view_plugin_details(plugins);
    }
}
async function toggle_plugins_menu(plugins) {
    const selected = await multiselect({
        message: 'Select plugins to enable (space to toggle, enter to confirm):',
        options: plugins.map((p) => ({
            value: p.name,
            label: p.name,
            hint: `${Object.keys(p.mcpServers).length} MCPs - ${p.scope}`,
        })),
        initialValues: plugins.filter((p) => p.enabled).map((p) => p.name),
    });
    if (isCancel(selected))
        return;
    const selected_set = new Set(selected);
    let changed = 0;
    for (const plugin of plugins) {
        const should_enable = selected_set.has(plugin.name);
        if (plugin.enabled !== should_enable) {
            await toggle_plugin(plugin.name, should_enable);
            changed++;
            const status = should_enable ? 'enabled' : 'disabled';
            log.success(`${plugin.name} ${status}`);
        }
    }
    if (changed === 0) {
        log.info('No changes made');
    }
    else {
        log.info('Restart Claude Code for changes to take effect');
    }
}
async function view_plugin_details(plugins) {
    const plugin_name = await select({
        message: 'Select a plugin to view:',
        options: plugins.map((p) => ({
            value: p.name,
            label: format_plugin_option(p),
        })),
    });
    if (isCancel(plugin_name))
        return;
    const plugin = plugins.find((p) => p.name === plugin_name);
    if (!plugin)
        return;
    note(format_plugin_details(plugin), `Plugin: ${plugin.name}`);
    // Offer to toggle after viewing
    const should_toggle = await confirm({
        message: `Would you like to ${plugin.enabled ? 'disable' : 'enable'} this plugin?`,
    });
    if (isCancel(should_toggle))
        return;
    if (should_toggle) {
        await toggle_plugin(plugin.name, !plugin.enabled);
        const status = !plugin.enabled ? 'enabled' : 'disabled';
        log.success(`${plugin.name} ${status}`);
        log.info('Restart Claude Code for changes to take effect');
    }
}
//# sourceMappingURL=plugins.js.map