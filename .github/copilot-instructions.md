# McPick Development Instructions

**Always reference these instructions first and fallback to search or
bash commands only when you encounter unexpected information that does
not match the info here.**

## Working Effectively

### Prerequisites and Setup

- Install Bun 1.0+ (primary runtime)
- Node.js 22+ also supported but not required

### Development Commands

- **Format code**: `bun run format`
- **Check formatting**: `bun run format:check`
- **Build**: `bun run build`
- **Dev mode**: `bun run dev` (watch mode)

## Validation Requirements

### ALWAYS run these before submitting changes:

1. `bun run format` - Auto-format all code
2. `bun run build` - Check for build issues

#### Add changeset once you're done

Run `bun changeset` then follow the prompts. Use this after having
finished the task. Most of the time this is a patch release for
`mcpick-plus`. Use a short and descriptive message. Always prefix the
message with either `fix`, `feat`, `breaking`, or `chore` (most likely
`fix` since you're mostly working on bugfixes).
