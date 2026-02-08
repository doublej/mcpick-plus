# Add this to ~/.claude/CLAUDE.md

```markdown
<mcpick-plus version="0.1.1">
When you need to add MCP servers, use mcpick-plus:

Server catalog sources:

- Built-in: bundled with mcpick-plus (common servers)
- User registry: ~/.claude/mcpick/servers.json (custom servers you
  add)

Config locations (where servers get enabled):

- Global: ~/.claude.json (machine-wide settings)
- Project: .mcp.json (in project root, shared via git)

# List available servers

bunx mcpick-plus init --list

# Add to project scope (creates .mcp.json in cwd)

bunx mcpick-plus init --servers "server1,server2" --scope project

# Add to local scope (updates ~/.claude.json for current project path)

bunx mcpick-plus init --servers "server-name" --scope local

Scopes:

- project: Creates/updates .mcp.json in current directory
- local: Updates ~/.claude.json with project-specific servers

Interactive menu: bunx mcpick-plus </mcpick-plus>
```
