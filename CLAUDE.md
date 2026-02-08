# mcpick-plus Development Context

> **Project:** mcpick-plus v0.1.1 **Last Updated:** 2025-02-04
> **Stack:** TypeScript + Bun

## Project Overview

Enhanced MCP server configuration manager for Claude Code. A fork of
[mcpick](https://github.com/spences10/mcpick) with plugin support,
cost dashboard, and agent-friendly tooling.

**Key Features:**

- MCP server management (user/project/local/plugin scopes)
- Plugin discovery and toggling
- Cost analysis dashboard
- Configuration profiles
- Non-interactive CLI for agent automation

## Development Workflow

### Prerequisites

- Bun 1.0+ (primary runtime)
- Node.js 22+ also supported

### Essential Commands

```bash
# Format code
bun run format

# Build
bun run build

# Dev mode (watch)
bun run dev

# Start CLI
bun run start
```

### Validation Before Commits

**ALWAYS run:**

```bash
bun run format    # Auto-format all code
bun run build     # Check for build errors
```

## Versioning & Releases

### Version Scheme

Semantic versioning: `MAJOR.MINOR.PATCH`

- **MAJOR**: Breaking changes to CLI, config format, or APIs
- **MINOR**: New features, significant enhancements
- **PATCH**: Bug fixes, docs, refactors

### Release Process

1. **Make Changes**: Implement feature/fix
2. **Format & Build**: Run validation commands
3. **Create Changeset**: Document the change

```bash
# Create changeset (or manually add to .changeset/)
echo '---
"mcpick-plus": patch
---

fix: your change description here' > .changeset/your-change-name.md
```

4. **Update Version**: Bump version in package.json and CHANGELOG.md

```bash
# Manual version bump
# Edit package.json: "version": "0.1.X"
# Edit CHANGELOG.md: Add ## 0.1.X section
# Delete consumed changeset from .changeset/
```

5. **Commit**: Use conventional commit format

```bash
git add .
git commit -m "chore: v0.1.X - brief description"
```

### Changeset Format

```markdown
---
'mcpick-plus': patch|minor|major
---

prefix: description

- fix: bug fixes
- feat: new features
- chore: maintenance, docs, refactors
- breaking: breaking changes (always use major)
```

## Documentation Update Process

### When to Update Docs

Update documentation when:

- Adding/removing features
- Changing CLI commands or flags
- Modifying configuration format
- Updating dependencies or requirements
- Fixing inaccurate information

### Documentation Files & Versioning

| File                              | Purpose          | Version When Updated                 |
| --------------------------------- | ---------------- | ------------------------------------ |
| `README.md`                       | User-facing docs | ✅ Always sync with package.json     |
| `CHANGELOG.md`                    | Version history  | ✅ Always update on release          |
| `docs/AGENT_GUIDE.md`             | Agent reference  | ✅ Update version header             |
| `docs/CLAUDE_MD_SNIPPET.md`       | Global context   | ✅ Update XML version attribute      |
| `docs/ROADMAP.md`                 | Feature planning | Update "Current State" version       |
| `docs/features/*.md`              | Design proposals | Add status headers when implementing |
| `.github/copilot-instructions.md` | Dev guidelines   | Update when workflow changes         |

### Version Sync Checklist

When releasing a new version, update these files:

```bash
# 1. package.json
"version": "0.1.X"

# 2. CHANGELOG.md
## 0.1.X
### Patch Changes
- description

# 3. docs/AGENT_GUIDE.md
> **Version:** 0.1.X
> **Last Updated:** YYYY-MM-DD

# 4. docs/CLAUDE_MD_SNIPPET.md
<mcpick-plus version="0.1.X">

# 5. docs/ROADMAP.md (if feature status changes)
## Current State (v0.1.X)
```

### Documentation Audit

Run documentation audit when:

- Major version bump
- After implementing designed features
- When documentation drift is suspected
- Before public release

Audit checklist:

- ✅ All version numbers match
- ✅ Feature claims match implementation
- ✅ File paths are accurate
- ✅ Commands run successfully
- ✅ Links are not broken
- ✅ Design docs have status headers

## Architecture Notes

### Project Structure

```
src/
├── cli/           # Argument parser + router
├── commands/      # CLI branch command handlers
├── core/          # Core logic (config, plugins, profiles, layer-writers)
├── data/          # MCP integration catalog + index
├── mcp-server/    # MCP index server (gateway)
├── utils/         # Helpers (paths, costs, Claude CLI)
└── index.ts       # Main entry point
```

### Key Files

- `src/core/config.ts` - Claude config reading/writing
- `src/core/plugins.ts` - Plugin discovery and management
- `src/core/profile.ts` - Profile save/load/list
- `src/core/layer-writers.ts` - Write helpers for config layers
- `src/commands/integrations.ts` - Integrations branch (catalog,
  enable, disable, list, describe)
- `src/data/catalog.ts` - Built-in MCP integration catalog

### MCP Integration Layers

1. **Project**: `.mcp.json` in project root
2. **Local**: `.claude/settings.local.json` → `mcpServers`
3. **User**: `~/.claude.json` → `mcpServers`
4. **Plugin**: `~/.claude/plugins/*/.mcp.json`

### Configuration Storage

- **Claude Config**: `~/.claude.json`
- **MCP Registry**: `~/.claude/mcpick/servers.json`
- **Profiles**: `~/.claude/mcpick/profiles/*.json`
- **Plugin State**: `~/.claude/mcpick/plugin-state.json`
- **Backups**: `~/.claude/mcpick/backups/`

## Agent Integration

### Non-Interactive Commands

Agents should use these commands:

```bash
# List available integrations
bunx mcpick-plus integrations catalog

# Enable integrations to project
bunx mcpick-plus integrations enable "docs-context7,fs-filesystem" --layer project

# Enable integrations to local
bunx mcpick-plus integrations enable "ui-consult-user" --layer local

# Disable integrations
bunx mcpick-plus integrations disable "docs-context7" --layer project

# Load profile
bunx mcpick-plus profiles load profile-name

# List profiles
bunx mcpick-plus profiles list
```

### Adding to Global CLAUDE.md

See `docs/CLAUDE_MD_SNIPPET.md` for versioned snippet to add to
`~/.claude/CLAUDE.md`.

## Testing Changes

### Manual Testing

```bash
# Test build
bun run build

# Test CLI (interactive menu)
bun run start

# Test integrations
bun run start integrations catalog
bun run start integrations list
bun run start integrations describe docs-context7

# Test agents
bun run start agents list

# Test profiles
bun run start profiles list

# Test layers
bun run start layers paths
bun run start layers effective

# Test overview
bun run start overview
```

### Verify Changes

- ✅ Commands execute without errors
- ✅ Config files are created/updated correctly
- ✅ Interactive menu flows work
- ✅ Non-interactive flags work for agents
- ✅ Error messages are clear

## Code Style

- Use Prettier for formatting (auto-run via format script)
- Prefer explicit over implicit
- Keep functions small and focused
- Use TypeScript strict mode
- Follow existing patterns in codebase

## Common Tasks

### Add New MCP Integration to Catalog

Edit `src/data/catalog.json` and `src/data/index-catalog.json` with
the `<category>-<capability>` naming convention.

### Add New CLI Command

1. Add handler in the relevant `src/commands/<branch>.ts`
2. Register in `register()` function for that branch
3. Update `README.md` and `docs/AGENT_GUIDE.md`

### Modify Configuration Format

⚠️ **Breaking Change** - requires major version bump

1. Update types in `src/types.ts`
2. Update read/write in `src/core/config.ts`
3. Add migration logic if needed
4. Update all documentation
5. Create changeset with "breaking" prefix

## Troubleshooting

### Build Errors

```bash
# Clear and rebuild
rm -rf dist/
bun run build
```

### TypeScript Errors

Check `tsconfig.json` settings and ensure all imports use `.js`
extension for ESM.

### Format Issues

```bash
# Check formatting
bun run format:check

# Auto-fix
bun run format
```

## References

- [Upstream mcpick](https://github.com/spences10/mcpick)
- [Claude Code Docs](https://docs.anthropic.com/claude/docs)
- [MCP Specification](https://modelcontextprotocol.io/)
- [Changesets Docs](https://github.com/changesets/changesets)
