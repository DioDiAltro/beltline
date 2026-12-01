# Beltline guide

*What Beltline does, how a job goes from your first message to the final summary, and what you can change.*
[Leggi in italiano](GUIDE.it.md)

This guide describes Beltline 0.3.1. The [README](README.md) is the reference, with every piece in one table; this is
the walk-through for someone who has never used it.

## What Beltline is

Beltline turns Claude Code into a small factory for large coding jobs. You and Claude design the job together until it
is clear, then you say "go". From then on a crew of agents builds it task by task without asking you anything. Each
task is built by the cheapest model that can do it, then checked by machines (build, tests, scope) and by a fresh
reviewer who did not write it. A task that fails goes back, one step up the model ladder. When everything is green you
get one summary: what was done, what it cost, what was learned.

Three ideas run through it:

- **Talk first, then silence.** Every question is asked before the go. After the go, doubts become decisions written
  in a ledger, not interruptions.
- **Proof, not promises.** A task is done when checks say so, not when the agent that built it says so.
- **Pay only for what is needed.** Cheap models first, small contexts, long outputs kept in files, a meter on every
  agent.

## When to use it

Good fits: a feature that touches several files, a roadmap item, a refactor across a codebase, "build all of this"
with a document. Several tasks, each testable on its own.

Not worth it: a one-line fix, a question, a quick experiment. Design, plan, contract and reviews cost more than they
save on small work: ask Claude directly. You can still use single pieces (see [One machine alone](#one-machine-alone)).

## Before you start

- **Claude Code** with plugins: terminal, desktop app, VS Code or on the web.
- **Node.js 18 or newer on the PATH** where Claude Code runs. The walls and the meters are Node scripts: without Node
  they silently do nothing. Check with `node --version`.
- **A git repository**: every task works on its own branch, in its own checkout.
- Recommended: the [superpowers](https://github.com/obra/superpowers) plugin. Design and planning hand over to its
  brainstorming and planning skills when it is installed.
- Recommended for long jobs: compact early, for example `/autocompact 200k`, or `"autoCompactWindow": 200000` in
  `.claude/settings.json`. The state is in the ledger, so a compaction loses nothing.

## Install

**Terminal.** In a Claude Code session:

```
/plugin marketplace add DioDiAltro/beltline
/plugin install beltline@beltline
```

Then type `/beltline:` and its skills appear. The desktop app's local sessions and the VS Code extension read the same
settings as the terminal on that computer, so a plugin installed there at user scope works in all three.

**Claude Code on the web.** Plugins installed on your computer do not reach cloud sessions. Add Beltline to your
claude.ai account at [claude.ai/customize/plugins](https://claude.ai/customize/plugins) (add the marketplace
`DioDiAltro/beltline`, or upload the plugin), then start a new session.

**Updating.** Marketplaces outside Anthropic's own do not update by themselves: in `/plugin`, open Beltline on the
**Installed** tab and choose **Update now** (or run `claude plugin update beltline@beltline` in your shell), or turn
auto-update on for the marketplace on the **Marketplaces** tab. If you uploaded the plugin to claude.ai, upload the new
version.

## A job, step by step

### 1. Hand it over

Ask in plain words, for example:

> Use beltline:capo to build the PDF export described in docs/export.md.

Or just hand over a large coding job: the `capo` skill picks it up. The capo (Italian for "boss") is the conductor: it
moves the job along the belt and calls the right machine at each step, doing almost nothing by hand.

### 2. Design, together

This is the only part where Claude asks questions, one at a time:

- it reads your project instructions (`CLAUDE.md`) and the lessons of earlier jobs;
- it looks at the code before asking, so it never asks what the code already says;
- it asks *why* first, and what would count as a failure even if it works;
- it shows real examples when adopting a library or product beats building one;
- it proposes two or three ways to build it, with what each costs, and recommends one; for a hard choice a *council*
  of four voices argues it first;
- it writes `docs/beltline/YYYY-MM-DD-<slug>/design.md`. A fresh agent reads only that document and lists what would
  stop it from building (the *builder test*); your answers go into the document.

You approve the design.

### 3. The plan

The design becomes tasks, in `plan.md` in the same folder. Each task has:

- **scope**: the exact files it may touch, enforced by the walls;
- **must not**: what it may not do to get green, such as changing existing tests, loosening a config or pushing;
- **done-check**: commands whose result a machine can judge;
- **type**: mechanical, repeated, feature or delicate. The type picks the model.

The plan also names the five cases that would hurt users most with the test that blocks each, and a table of the tasks
that share a file, a port or a name: those never run in parallel.

### 4. The contract

Before the go you agree on what may happen without asking you. Claude proposes these defaults and you correct them:

| Item | Default |
|---|---|
| Telling you | `quiet`: one summary at the end. `detailed`: also one line per finished task and per decision |
| Working branch | a branch for the job |
| Allowed at the end | commit, push to the working branch, preview build: yes. Merging into other branches, publishing: no |
| Push | at the end; on Claude Code on the web, after each merge |
| Already allowed | web search. New libraries, external services, database migrations, deleting files: no |
| Compaction | at about 200K tokens |
| Cleanup | `ask`: it shows what it would remove and waits for your yes |
| If something blocks | skip that check, log it, tell you in the summary |

What is not in the contract does not happen during the job.

### 5. The go

You have seen design, plan and contract: say go. If the conversation is already long, run `/compact` together with
the go: everything is in files. From here on Claude does not ask you anything, except in the stop cases below.

### 6. While it works

In quiet mode you see almost nothing. When the capo waits for agents, its turn ends with one line, `⏳ 2 · 3/14`:
agents working · tasks done / tasks.

Behind it, for each task:

1. **Recruit** picks agent, model and effort, writes a brief (`.capo/<job>/task-N.md`) and the task's scope, and
   creates a worktree: a separate checkout next to the repository, so your main checkout stays clean.
2. A **worker** builds the task test first, inside its scope. Everything it did goes into a report file; its answer is
   four lines (status, report, commit, checks).
3. **Verify** checks from the cheapest level to the most expensive, and stops at the first red:
   - machines, run by the **inspector**: build, linter, tests, no secrets in the diff, no test removed or weakened, no
     check config loosened, only files in scope, and new tests that really fail on the code before the task;
   - the **scout** (who else uses what changed) and, when relevant, the **silent-failure hunter** (swallowed errors)
     and the **test analyzer** (do the tests cover behavior?);
   - a **reviewer** with a clean context gives two verdicts: does it do what was asked, and is it done well. It is
     skipped only for mechanical tasks where nothing was found. The author never reviews its own work.
4. Green: the capo merges the task into the working branch, runs the tests and removes the worktree. Red: the ladder
   below.
5. The **ledger** (`.capo/<job>/ledger.md`) records every step, so a compaction or a usage limit loses nothing.

Doubts and small choices: the capo decides and writes `Decision: what — why — cost if wrong` in the ledger. It stops
and asks you only for what the contract does not cover and that cannot be undone or touches security: deleting things
or changing data users already saved; keys, accounts or other people's data; new libraries or services; pushing,
publishing or merging beyond the contract; a plan so wrong that every path is a guess. Even then it first finishes the
tasks that do not depend on your answer.

For a job with something to look at (a view, a layout, a chart), a reviewer takes screenshots and judges them after the
first merge that shows it.

### 7. The end

- **Verify** on the whole branch: all the project's checks and a final review of how the tasks fit together.
- **Lessons**: what went wrong or cost too much becomes short rules in `.claude/lessons.md`, read when the next job's
  design starts.
- **Sweep** removes the job's documents, `.capo` files, worktrees and merged branches, only after checking that the job
  is really finished and, by default, after your yes. It adds one line with the cost to `docs/beltline/INDEX.md`; the
  documents stay in git history.
- **One summary**: what was done, branch and commits, decisions taken alone, errors and how they were solved, blocked
  tasks, costs per task and model, new lessons, and what only you can test (real devices, real accounts, the live
  site).

## When a task fails: the ladder

Each task starts on the cheapest model its type allows: `haiku` for mechanical work with a complete list, `sonnet` for
features, `opus` for delicate code (security, saved data, concurrency). When verify finds a high or medium problem:

1. the same worker gets the list of problems (a fresh one at the same level if its context had grown large);
2. a new agent one step up: `haiku → sonnet → opus → fable`;
3. the capo changes something: it splits the task, corrects the plan, or fixes it itself;
4. still red: the task is marked BLOCKED with what was tried, and the job goes on with what does not depend on it.

Low findings (style, naming, rare cases with no harm) do not send a task back: they are collected and fixed in one
cleanup task before the final review. A task climbs only for a fact (a red check, a problem with file and line), never
for an impression. To change the table, add a "Beltline table" section to your project instructions.

## Pauses, limits, new sessions

Say **"resume the job"**. The running job is named in `.capo/active`, and after a compaction or in a new session a hook
points Claude at its ledger. It continues from the first unfinished task and never redoes finished ones.

To interrupt, stop Claude as usual (Esc, or the stop button); resume later the same way.

## The files it creates in your project

| Where | What | In git? |
|---|---|---|
| `docs/beltline/YYYY-MM-DD-<slug>/` | `design.md` and `plan.md`, each with a `status: active / done` header | yes, until sweep |
| `.capo/<job>/` | ledger, briefs, reports, checks, logs and costs of the job | no (gitignored) |
| `.capo/active` | the name of the running job | no |
| `../<repo>-worktrees/<job>-t<N>` | one checkout per task, next to the repository | removed after the merge |
| `.claude/lessons.md` | the project's lessons | yes |
| `docs/beltline/INDEX.md` | one line per finished job: what, where its documents are in git history, cost | yes |

## Costs and context

The final summary includes the costs. To see them at any time, ask "what did the job cost?": you get the cost per
task, model and agent (the capo included) and the largest tool results.

How the bill works: everything that enters a conversation is paid once to be written into the prompt cache, then
reread at every following step. Short agents pay mostly the writing, the long conversation of the capo mostly the
rereading. So Beltline keeps out what is not needed: test and build output goes to log files, agents answer in four
lines, and checks, searches and screenshots are read by agents while the capo reads only their first lines. A meter
warns the capo at 150K, 250K, 400K and 600K tokens. No proxy sits between Claude Code and the API, so the prompt cache
keeps working.

## The walls

Hooks that stop Beltline's own agents, never you or your main session:

- **guard-bash**: no push, no `--no-verify`, no stash, `reset --hard`, merges, branch or history changes, no writes to
  Beltline's control files, also when hidden in multi-line commands, `bash -c`, `eval` or PowerShell;
- **guard-files**: an agent may edit only its own task's files, inside its own checkout;
- **done-gate**: an agent cannot say DONE without its status lines and a report with real checks.

They are guardrails against habits and mistakes, not a sandbox: a program written to get around them could.

## One machine alone

Every piece also works without a job:

- "Use beltline:verify on this branch": the full check before merging or publishing.
- "beltline:council: should we use X or Y?": four voices argue a hard choice; you get the synthesis and decide.
- "beltline:design": design a feature together, without building it.
- "beltline:sweep", or "clean up": remove what finished jobs left behind, after checking they are finished.
- "beltline:lessons": what was learned, why tasks climbed the ladder, where the tokens went.

## Claude Code on the web

- Install it through your claude.ai account (see [Install](#install)).
- At the end of every turn, the web checks for uncommitted changes or unpushed commits and wakes the session if there
  are any. Beltline keeps the main checkout clean (one worktree per task), and the contract can push the working branch
  after each merge, so the capo can wait without being woken.
- The cloud machine can restart during a job: work in progress is committed as WIP and the ledger says where the job
  was, so "resume the job" goes on from there.

## Limits, honestly

- A crew with reviews reads and writes more than one session doing everything alone. Cheap models and small contexts
  keep the bill down, but on small jobs the extra steps cost more than they save.
- The rules are followed by models: walls and checks catch most slips, not all of them. The summary says what only you
  can test, and "live" is written only after seeing it.
- Only the main session starts agents, so a very large job is split into areas run one after another.
- Without Node.js the walls and meters are off.

## Questions

- **I want to see every step.** Say "detailed mode", or set it in the contract.
- **It asked me something after the go.** Either it was a stop case, or a question that should have come before the
  go: it becomes a lesson for the next job.
- **A task stays red.** After the ladder it is marked BLOCKED with what was tried, and the summary lists it.
- **Where did my tokens go?** Ask "what did the job cost?".
- **My project is not in English.** Documents, briefs, reports and commits follow your project's language, and Claude
  talks to you in yours.
- **Does it follow my CLAUDE.md?** Yes: the project's instructions win over every piece of Beltline, including test
  commands, branches and what may be published.
