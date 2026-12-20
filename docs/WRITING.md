# Writing guide

This guide covers every word a person reads in this project: UI copy, recipe text, error messages, README and docs, commit messages and pull request descriptions. It follows the [avoid-ai-writing](https://github.com/conorbronsdon/avoid-ai-writing) skill (v3.42.0), applied to a small household app.

Run `npm run copy:check` before committing copy changes. It fails on the house rules below and on the detector's pattern findings.

## House rules

These always apply and the check enforces them.

- No em dashes or en dashes. Use a comma, a colon, a period or two sentences. Ranges use "to" ("1 to 2 minutes").
- No exclamation marks.
- Sentence case for headings, section labels, buttons and sheet titles. Tab names (Menu, This Week, Groceries, Kitchen) are names and keep their capitals.
- No emoji.

## Voice

The app talks to two people planning dinner. Write the way a friend who cooks would leave a note.

- Plain and direct. Say what happens: "Add 12 items to Walmart cart", not "Get started".
- Address the reader as "you". Contractions are fine.
- Name things the way the rest of the app names them: dinners, groceries, Kitchen, next order. Pick one word and keep it.
- Short. One idea per sentence. A footnote under a section is one or two sentences.
- State facts at the confidence the app has. "Some prices missing" is honest; "Estimated total" with missing prices is not.

## Patterns to avoid

From the skill's catalog, the ones most likely to show up in app copy:

| Avoid | Example | Instead |
|---|---|---|
| Hype words | seamless, effortless, robust, elevate, delve, leverage, unlock, game-changing | Describe what the feature does |
| Promises without tradeoffs | "Save time without sacrificing quality" | Say what it saves, or cut the clause |
| Significance claims | "A smarter way to plan meals" | Say what the screen does |
| Rhetorical questions as transitions | "Running low on one? Mark it…" | "If one runs low, mark it…" |
| "Let's" openers and chatbot lines | "Let's get cooking", "All set!", "Great choice" | Start with the point, or say nothing |
| Hollow intensifiers | just, really, actually, truly (as emphasis) | Cut them |
| Figures where a literal phrase works | "Leftovers land here" | "Leftovers are added here" |
| Negation chains and staccato drama | "No planning. No waste. No stress." | One plain sentence about what it does |
| "Whether you're X or Y" | "Whether you're busy or…" | Address the actual reader |
| Filler | "It's worth noting that", "In order to" | Cut, or "to" |

Copy that sells is a warning sign in this app. Nobody needs to be persuaded to use a tool they built for themselves.

## Specific kinds of copy

### Errors

Say what failed, then what to do: "Couldn't save your rating. Try again." No apologies, no "Oops".

### Empty states

Say what's missing and how to fill it: "Pick dinners on the Menu tab. Their ingredients show up here, combined into one list."

### Confirmations and toasts

Past tense, a few words: "Rating saved", "Invite code copied".

### Labels and placeholders

Placeholders show an example of the expected input ("Chicken thighs, rice, feta…"), never instructions the person needs after they start typing.

### Recipe text

- Steps are imperative and give quantities, times and a sensory cue: "Cook 5 to 6 minutes per side, until browned and 165°F inside."
- No "perfect", "delicious", "flavorful" or "restaurant-quality". The photo and the rating do that job.
- A step's title names the action ("Sear the steak"), not a mood.
- One "For more heat" note at the end of a recipe is fine. It repeats across recipes on purpose so it's easy to find.
- Never invent a fact: times, nutrition and sources come from the recipe research, and an estimate is labeled as one.

### Commit messages, pull requests and docs

Same rules. Describe what changed and why, in plain sentences. No "This PR introduces a robust…".

## When writing something longer

For a README section, a doc or anything beyond a few UI strings, run the skill itself in detect mode, or paste the text into the detector:

```
npx --package avoid-ai-writing-detector avoid-ai-writing --context general draft.md
```

Treat its findings as candidates. The skill's own rule applies: change a flagged phrase only when the flag holds up in context, and never add facts, opinions or experiences to make copy sound more human.
