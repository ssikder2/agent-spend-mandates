# Mandate Gate

A browser playground for controlling what an AI shopping agent is allowed to buy.

You set a cardholder's spending rules (a per-purchase cap, a daily budget, allowed merchant
categories and an amount above which the cardholder must approve). Then you replay the agent's
purchase requests and watch each one get **approved**, **declined** or **held for approval**, with
the deciding rule named in the log. Retried requests that reuse an ID are never charged twice.

Inspired by problems in agent-led card payments: an agent holding a card credential has to stay
inside the limits its owner set, and every charge must be approved once and only once.

**Live:** https://ssikder2.github.io/agent-spend-mandates/

## Try it

The page opens with a fictional cardholder, Alex ($200 cap, $500 daily budget, groceries / travel /
electronics allowed, approval needed above $150) and a script of 16 agent requests. Things to try:

- **Reject the $180 flight (#2).** Its held money is released, and the later requests that hit the
  daily budget (#10, #15) now go through. Rows that change outcome flash.
- **Allow "subscriptions"** or **raise the cap to $250** and watch the log re-check itself.
- **Press "Play from start"** to see the agent send requests one by one.
- **Send your own request** with an ID that already exists. If the details match, you get the
  original result back. If they differ, the request is refused.

## How it works

Every change (a rule, a cardholder decision, a new request) re-runs one function, `replayLog`,
over the request log from the start:

```
for each request, in order:
    ID seen before? ── yes ─> same details?  yes -> return original result (no new charge)
         │                                   no  -> decline (Idempotency)
         no
         ▼
    checkRequest(request, rules, spent + held)
         1. valid request?          no -> declined (Request validation)
         2. category allowed?       no -> declined (Allowed categories)
         3. amount <= cap?          no -> declined (Per-purchase cap)
         4. fits in daily budget?   no -> declined (Daily budget)
         5. amount <= threshold?    no -> pending approval ─┬─ cardholder approves -> approved
                                                            └─ cardholder rejects  -> rejected
         all passed -> approved
    update running totals: spent, held
```

| File | What it does |
| --- | --- |
| `js/money.js` | Converts dollars to whole cents and formats them |
| `js/sample-data.js` | The fictional cardholder's rules and the agent's request script |
| `js/mandate.js` | `checkRequest`: checks one request against the rules, in a fixed order |
| `js/ledger.js` | `replayLog`: idempotency, state transitions, running totals and counts |
| `js/view.js` | Turns ledger results into HTML (no rules live here) |
| `js/main.js` | App state, event listeners, replay controls |

## Run it

Open `index.html` in a browser. There's no build step, no dependencies and no network requests,
so it works offline. It's also served as is by GitHub Pages.

## Design decisions and tradeoffs

- **Replay instead of mutate.** Results are never edited in place. The whole log is re-run from
  the start, so the same rules and decisions always give the same outcome, and a change to one
  early request correctly affects every later one. That costs O(n) per change, which is nothing
  for a log this size. A real system would store results and only re-check what is still open.
- **Held money counts against the budget.** A pending purchase reserves its amount, so the agent
  can't spend money the cardholder may still approve. The downside is that a forgotten pending
  request blocks spending until someone answers it. A real system would add an expiry.
- **First failing rule wins.** Rules are checked in a fixed order so every decline names exactly
  one reason. A request that breaks several rules only reports the first.
- **Idempotency compares details.** A reused ID with the same merchant, category and amount is a
  safe retry. A reused ID with different details is refused, not treated as a new purchase.
- **Cents, not floats.** All sums use whole cents to avoid rounding errors.
- **Classic scripts, not ES modules.** Browsers block module imports from `file://`, so plain
  `<script>` tags loaded in order keep the "just open index.html" promise. The tradeoff is that
  the files share one global scope, so names are kept distinct.
- **One day only.** There's no calendar or reset at midnight, which keeps the logic small.

## What I'd do next

- Per-merchant and per-category limits, plus time windows (for example, no purchases overnight).
- Expiry for pending approvals, and an audit export of the log as JSON.
- Save rules and decisions in `localStorage`.
- Unit tests for `checkRequest` and `replayLog` covering every rule boundary (exactly at the cap,
  exactly at the budget).

## Built with Claude Code

This project was built with [Claude Code](https://claude.com/claude-code) (AI-assisted) by
Shams Sikder. All cardholders, merchants and amounts are made up. It isn't affiliated with or
endorsed by any company.
