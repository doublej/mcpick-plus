# mcpick-plus

Enhanced CLI tool for dynamically managing MCP integration
configurations in Claude Code. A fork of
[mcpick](https://github.com/spences10/mcpick) with added **plugin
support**, **cost analysis dashboard**, and **agent-friendly
tooling**.

## What's New in mcpick-plus

- **2-Level CLI** - Structured `<branch> <command>` interface for all
  operations
- **Plugin Management** - Discover and toggle MCP integrations bundled
  in Claude Code plugins
- **Cost Dashboard** - Analyze token usage, startup time, and memory
  impact of your MCP integrations
- **Agent Gateway** - MCP index server for agent discovery and tool
  routing

## Installation

```bash
# One-time usage
bunx mcpick-plus

# Global installation
bun install -g mcpick-plus

# Development (link globally)
bun install && bun run build && bun link
```

## The Problem

Claude Code loads **all** MCP integrations from your configuration at
startup, regardless of whether you need them. With plugins, this gets
even more complex as plugins can bundle their own MCP integrations.
This can lead to:

- Slower Claude Code startup times
- High context token usage (66,000+ tokens!)
- Cognitive overload from too many available tools
- No visibility into plugin-provided MCPs

## CLI Reference

```
mcpick-plus <branch> <command> [options]

CONFIG:
  integrations  catalog | enable | disable | list | describe
  agents        create  | list   | show    | remove
  profiles      save    | load   | list
  layers        paths   | effective

RUNTIME:
  mcp           tools | call

INFO:
  overview      [<agent>]

Global flags: --layer, --format table|json, --cwd <path>, --quiet, --verbose
```

### Integrations

```bash
# List available integrations from catalog
mcpick-plus integrations catalog

# Enable integrations to project layer (.mcp.json)
mcpick-plus integrations enable docs-context7 ui-consult-user --layer project

# Enable to user layer (~/.claude.json)
mcpick-plus integrations enable fs-filesystem --layer user

# Disable integrations from a layer
mcpick-plus integrations disable docs-context7 --layer project

# List installed integrations (all layers)
mcpick-plus integrations list

# List installed for one layer
mcpick-plus integrations list --layer project

# Describe an integration and its tools
mcpick-plus integrations describe docs-context7
```

### Agents

```bash
# Create an agent with MCP integrations
mcpick-plus agents create my-agent --integrations docs-context7,fs-filesystem

# List agents
mcpick-plus agents list
mcpick-plus agents list --layer user

# Show agent details
mcpick-plus agents show my-agent

# Remove an agent
mcpick-plus agents remove my-agent --layer user
```

### Profiles

```bash
# Save current config as a profile
mcpick-plus profiles save database

# Load a profile
mcpick-plus profiles load database

# List profiles
mcpick-plus profiles list
```

### Layers

```bash
# Show config file paths per layer
mcpick-plus layers paths

# Show merged config with source layer annotations
mcpick-plus layers effective
mcpick-plus layers effective --format json
```

### MCP Runtime

```bash
# List tools on a running integration
mcpick-plus mcp tools docs-context7

# Call a tool
mcpick-plus mcp call docs-context7 resolve-library-id --arg query=react
mcpick-plus mcp call docs-context7 query-docs --json '{"libraryId":"/facebook/react","query":"hooks"}'
```

### Overview

```bash
# Full system overview
mcpick-plus overview

# Agent detail
mcpick-plus overview my-agent
```

### Interactive Menu

```bash
# Launch interactive menu
mcpick-plus
```

## Layer Support

MCPick-plus supports **four** MCP integration layers:

| Layer       | Description                   | Storage Location                              |
| ----------- | ----------------------------- | --------------------------------------------- |
| **Project** | Shared via `.mcp.json`        | `.mcp.json` in project root                   |
| **Local**   | Project-specific integrations | `~/.claude.json` → `projects[cwd].mcpServers` |
| **User**    | Global integrations           | `~/.claude.json` → `mcpServers`               |
| **Plugin**  | Bundled in installed plugins  | `~/.claude/plugins/*/.mcp.json`               |

## Plugin Management

Toggle entire plugins on/off to control their bundled MCP
integrations:

**Plugin discovery locations:**

- `~/.claude/plugins/` (user layer)
- `.claude/plugins/` (project layer)

## Cost Analysis Dashboard

Understand the impact of your MCP configuration:

```
  MCP Cost Analysis Dashboard
  ═══════════════════════════════════════════

  Integrations Enabled
  ───────────────────────────────────────────
    user         8 integrations
    project      2 integrations
    plugin       5 integrations
    Total        15 integrations

  Performance Impact (Estimated)
  ───────────────────────────────────────────
    Startup time   +5.3s
    Memory usage   +450MB

  Token Budget Impact
  ───────────────────────────────────────────
    Context cost   ~7.5k tokens
    Output risk    3 integrations may hit 10k limit
```

## File Locations

- **Claude Config**: `~/.claude.json`
- **Project Config**: `.mcp.json` (project root)
- **MCPick Registry**: `~/.claude/mcpick/servers.json`
- **Backups**: `~/.claude/mcpick/backups/`
- **Profiles**: `~/.claude/mcpick/profiles/`
- **Plugin State**: `~/.claude/mcpick/plugin-state.json`

## Safety Features

- **Non-destructive**: Only modifies relevant configuration sections
- **Backup integration**: Creates backups before major changes
- **Validation**: Ensures all configurations are valid
- **Plugin isolation**: Plugin changes only affect plugin state, not
  plugin files

## Requirements

- Bun 1.0+ (recommended) or Node.js 22+
- Claude Code CLI installed

## Credits

Fork of [mcpick](https://github.com/spences10/mcpick) by Scott Spence.
Enhanced with plugin support and cost analysis.

## License

MIT
