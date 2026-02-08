# Agent Guide: Adding MCP Servers with mcpick-plus

> **Version:** 0.1.1 **Last Updated:** 2025-02-04

## Quick Reference

**mcpick-plus** manages MCP server configurations for Claude Code. Use
it to add/toggle servers across different scopes.

**Server Catalog Sources:**

- **Built-in catalog**: Bundled with mcpick-plus (common MCP servers)
- **User registry**: `~/.claude/mcpick/servers.json` (custom servers
  you add)

**Config File Locations (where servers get enabled):**

- **Global**: `~/.claude.json` (machine-wide Claude Code settings)
- **Project**: `.mcp.json` (project root, shared via version control)

### Add Server (Interactive)

```bash
bunx mcpick-plus
# Select: "Add MCP server" → follow prompts
```

### Add Server (Init - Recommended for Agents)

```bash
# List available servers from catalog
bunx mcpick-plus init --list

# Add servers non-interactively
bunx mcpick-plus init --servers "server1,server2" --scope project
bunx mcpick-plus init --servers "server-name" --scope local
```

**Scopes:**

- `project` - Shared via `.mcp.json` (default, recommended for project
  work)
- `local` - Machine-specific, stored in `~/.claude.json` projects
  config

### Toggle Existing Servers

```bash
bunx mcpick-plus
# Select: "Enable / Disable MCP servers" → toggle checkboxes
```

### Manage Profiles

```bash
# Save current config
bunx mcpick-plus --save-profile myprofile

# Load profile
bunx mcpick-plus --profile myprofile

# List profiles
bunx mcpick-plus --list-profiles
```

## Example Workflow

```bash
# 1. Check available servers
bunx mcpick-plus init --list

# 2. Add servers for current project
bunx mcpick-plus init --servers "filesystem,sqlite" --scope project

# 3. Verify in interactive menu (optional)
bunx mcpick-plus
```

## Important Notes

- `bunx mcpick-plus` works from any directory
- **Project scope**: Creates/updates `.mcp.json` in current directory
  (portable, shared via git)
- **Local scope**: Updates `~/.claude.json` with project-specific
  config (machine-specific, not shared)
- Changes take effect on next Claude Code session start
- Global config is at `~/.claude.json` (NOT `~/.claude/mcp.json`)
