# Add this to ~/.claude/CLAUDE.md

This snippet makes the mcpick-plus-index MCP server the default
discovery path for agents. It replaces direct MCP server knowledge
with a two-step lookup: `index()` then `get_description()`.

## Snippet

```markdown
<mcpick-plus-index version="0.1.0">
  MCP server discovery is available via the mcpick-plus-index MCP server.

Before enabling or recommending any MCP server:

1. Call index() to see all available servers and their tags
2. Call get_description("server-name") for full details and tool list
3. If the server fits the task, enable it: bunx mcpick-plus init
   --servers "server-name" --scope project

Do NOT suggest MCP servers from memory. Always check the index first.
The index is always loaded — no setup needed.

CLI shorthand (for terminal use): mcpick-plus index # list all servers
mcpick-plus index puppeteer # describe server + tools mcpick-plus
index puppeteer 2 # describe specific tool </mcpick-plus-index>
```

## MCP server config

Add to `.mcp.json` or `~/.claude.json`:

```json
{
	"mcpServers": {
		"mcpick-plus-index": {
			"type": "stdio",
			"command": "npx",
			"args": ["-y", "mcpick-plus-index"]
		}
	}
}
```

Or for local development:

```json
{
	"mcpServers": {
		"mcpick-plus-index": {
			"type": "stdio",
			"command": "node",
			"args": ["/path/to/mcpick-plus/dist/mcp-server/index.js"]
		}
	}
}
```
