# Agent Guide: Managing MCP Integrations with mcpick-plus

> **Version:** 0.1.1 **Last Updated:** 2025-02-04

## Quick Reference

**mcpick-plus** manages MCP integration configurations for Claude
Code. Use it to enable/disable integrations across different layers.

**Integration Catalog Sources:**

- **Built-in catalog**: Bundled with mcpick-plus (common MCP
  integrations)
- **User registry**: `~/.claude/mcpick/servers.json` (custom
  integrations you add)

**Config File Locations (where integrations get enabled):**

- **User**: `~/.claude.json` (machine-wide Claude Code settings)
- **Project**: `.mcp.json` (project root, shared via version control)
- **Local**: `.claude/settings.local.json` (project-specific, not
  shared)

### Enable Integrations (Recommended for Agents)

```bash
# List available integrations from catalog
bunx mcpick-plus integrations catalog

# Enable integrations non-interactively
bunx mcpick-plus integrations enable docs-context7,fs-filesystem --layer project
bunx mcpick-plus integrations enable ui-consult-user --layer local

# Disable integrations
bunx mcpick-plus integrations disable docs-context7 --layer project
```

### List Installed

```bash
# All layers
bunx mcpick-plus integrations list

# One layer
bunx mcpick-plus integrations list --layer project
```

### Manage Agents

```bash
# Create agent with integrations
bunx mcpick-plus agents create my-agent --integrations docs-context7,fs-filesystem

# List agents
bunx mcpick-plus agents list

# Show agent details
bunx mcpick-plus agents show my-agent
```

### Manage Profiles

```bash
# Save current config
bunx mcpick-plus profiles save myprofile

# Load profile
bunx mcpick-plus profiles load myprofile

# List profiles
bunx mcpick-plus profiles list
```

**Layers:**

- `project` - Shared via `.mcp.json` (default, recommended for project
  work)
- `local` - Machine-specific, stored in `.claude/settings.local.json`
- `user` - Global, stored in `~/.claude.json`

## Example Workflow

```bash
# 1. Check available integrations
bunx mcpick-plus integrations catalog

# 2. Enable integrations for current project
bunx mcpick-plus integrations enable docs-context7,fs-filesystem --layer project

# 3. Verify
bunx mcpick-plus integrations list --layer project
```

## Important Notes

- `bunx mcpick-plus` works from any directory
- **Project layer**: Creates/updates `.mcp.json` in current directory
  (portable, shared via git)
- **Local layer**: Updates `.claude/settings.local.json` with
  project-specific config (machine-specific, not shared)
- Changes take effect on next Claude Code session start
- Global config is at `~/.claude.json` (NOT `~/.claude/mcp.json`)
