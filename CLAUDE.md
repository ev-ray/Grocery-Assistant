# Grocery Assistant

## Writing

Every word a person reads follows `docs/WRITING.md`: UI copy, recipe text, docs, commit messages and pull requests. It is based on the avoid-ai-writing skill (github.com/conorbronsdon/avoid-ai-writing).

- No em or en dashes and no exclamation marks in anything others read.
- Plain, direct sentences. No hype words, rhetorical-question transitions or chatbot lines.
- Run `npm run copy:check` after changing UI strings or `data/recipes.json`. It must pass.

## Checks

- `npm test` for the planner, `npx tsc --noEmit` for types, `npx eslint src` for lint, `npm run build` before deploying.
