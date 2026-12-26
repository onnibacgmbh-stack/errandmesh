# ErrandMesh — an open agentic website

**One goal in, an executable cross-site errand map out. Zero backend, zero API cost.**

ErrandMesh turns a big life errand — moving home, traveling abroad, opening a small shop — into a dated timeline, an itemized budget, a documents checklist, and cross-site errand cards that point to the public official entry points where each step is actually done.

Built for the **Open Agentic Web Challenge** (Cognizant AI Lab · Mozilla · MIT Media Lab NANDA · AWS · UT Austin · AI Commons).

## Why it fits the open agentic web

| Requirement | ErrandMesh |
|---|---|
| Public `.json` describing an agent network | [`agent-network.json`](agent-network.json) — declarative agents, tools, edges, capabilities, privacy boundaries |
| Runtime that runs the network in the browser | [`runtime.js`](runtime.js) — executes coordinator → planner/budget/documents/errands/reminders → reviewer, client-side only |
| Interface for users/agents | [`index.html`](index.html) — goal form, live agent-network visualization, errand map; also callable via `window.ErrandMesh.runErrandPlan()` and WebMCP (`navigator.modelContext`) when available |
| Optional LLM/key configuration | BYOK panel in the page; default is a deterministic offline rule engine, so **no key and no cost** |
| Interact with / be called by other agentic websites | Network + manifest are public JSON; `site_actions` declare read-only callable actions |

## The agent network

```
                 ┌─ Planner ────► Reminders
                 ├─ Budget ─────► Reviewer
Coordinator ─────┼─ Documents ──► Errands
                 ├─ Errands
                 ├─ Reminders
                 └─ Reviewer
```

- **Coordinator** routes the goal and assembles the map.
- **Planner** builds a backwards-dated timeline from the target date.
- **Budget** itemizes estimates (scaled by household, pet-aware) against your budget.
- **Documents** lists materials, long-lead items flagged "start early".
- **Errands** generates cross-site cards: where to go (public official entry points), what to bring, expected time, receipt checkbox. It never asks for credentials — you sign in on the official site yourself.
- **Reminders** exports a Markdown checklist and `.ics` calendar file.
- **Reviewer** catches impossible dates, budget shortfalls and special cases, each with a concrete fix.

## Privacy & safety

- Everything runs in the visitor's browser; there is no server to send data to.
- Inputs/progress live only in `localStorage`; one-click clear in the page.
- Optional BYOK keys are stored only in the visitor's browser.
- Agents only link to public pages; no login simulation, no scraping, no credential handling.
- Cost figures are planning estimates, labelled as such.

## Run locally

```bash
python3 -m http.server 8080 --directory .
# open http://127.0.0.1:8080/
```

## Deploy (free, GitHub Pages)

1. Create a public GitHub repo (e.g. `errandmesh`) and upload **all files in this folder, including `.nojekyll` and `.well-known/`** (`.nojekyll` stops GitHub Pages/Jekyll from stripping dot-directories).
2. Repo → Settings → Pages → Source: *Deploy from a branch*, branch `main`, folder `/ (root)`.
3. Wait ~1 minute; the site is live at `https://<user>.github.io/errandmesh/`, with the network at `https://<user>.github.io/errandmesh/agent-network.json`.
4. Verify: open the page, run a scenario, and open `agent-network.json` directly to confirm it is publicly accessible.

## Files

- `index.html` — interface (English, responsive, print styles)
- `runtime.js` — browser runtime + scenario rule packs (moving / travel / business)
- `agent-network.json` — public declarative agent network
- `agent-manifest.json` — site manifest (networks, front-man, peer policy)
- `.well-known/agent-manifest.json` — discovery mirror
- `.nojekyll` — GitHub Pages dot-directory fix
- `demo-script.md` — 2-minute human-narrated demo script for Devpost
