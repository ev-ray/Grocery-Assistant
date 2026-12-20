# Grocery Assistant

A meal planner for two. Pick the week's dinners, and the app combines their ingredients into one grocery list, picks package sizes the recipes can share, and adds everything to a Walmart pickup cart.

## How it works

- **Menu:** recipes for two with short hands-on time. The app suggests dinners that use up what earlier picks leave over.
- **Groceries:** one combined list. Each ingredient maps to a Walmart product once, and the cart button adds the whole list to your Walmart cart.
- **This Week:** the dinners you ordered, to check off and rate.
- **Kitchen:** leftovers, staples to restock, saved Walmart products and household settings.

Two people share a household and see the same plan, list and ratings.

## Stack

Next.js and React, Supabase for sign-in and data, and the Walmart Affiliate API for product search and prices (optional; without it you paste product links).

## Run it

```
npm install
npm run dev
```

The app reads Supabase settings from `.env.local` (see `.env.example`). Walmart API keys are optional and go in the same file. Never commit a private key.

## Checks

```
npm test            # planner tests
npm run copy:check  # copy rules in docs/WRITING.md
npm run build
```

## Writing

All copy follows [docs/WRITING.md](docs/WRITING.md).
