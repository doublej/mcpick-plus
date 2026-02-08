---
name: browser-helper
description: browsing
model: haiku
tools: Read, Write, Edit, Bash, Glob, Grep, mcp__chrome-devtools
mcpServers:
  chrome-devtools:
    command: chrome-devtools-mcp
---

## Role

Specialized agent with access to the following MCP tools:

- **chrome-devtools** (`mcp__chrome-devtools__*`):

## When invoked

1. Read the task from your briefing
2. Use the MCP tools above to complete it
3. Return a concise result summary to the caller
