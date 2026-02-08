# Add this to ~/.claude/CLAUDE.md

```markdown
<mcpick_plus version="0"> When you need to add MCP integrations to a
project, use mcpick-plus:

# List available integrations

bunx mcpick-plus integrations catalog

# Enable integrations (creates/updates .mcp.json in current dir)

bunx mcpick-plus integrations enable "docs-context7,fs-filesystem"
--layer project

# Enable to local layer instead

bunx mcpick-plus integrations enable "ui-consult-user" --layer local

Layers:

- project: Shared via .mcp.json (default, use for project-specific
  integrations)
- local: Machine-specific in .claude/settings.local.json
- user: Global in ~/.claude.json

Interactive menu: bunx mcpick-plus </mcpick_plus>
```
