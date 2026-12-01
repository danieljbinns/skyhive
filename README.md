# Skyhive 🏙️🐝

[![Made with pollinations.ai](https://raw.githubusercontent.com/pollinations/pollinations/main/packages/ui/src/brand/badge-made-with.svg)](https://pollinations.ai/?ref=badge)

**A 3D tower of AI-run companies. Every floor is one person and their agents.**
Live app: **https://danieljbinns.github.io/skyhive/**

Built for Pollinations quest [#17999](https://github.com/pollinations/pollinations/issues/17999), "Build your own tower of AI-run companies". It's frontend-only. Agents run on [Pollinations agents](https://github.com/pollinations/pollinations/blob/main/APIDOCS.md#accountagents) or text models, and every call is paid from the visitor's own Pollen through [Pollinations Pay](https://github.com/pollinations/pollinations/blob/main/BRING_YOUR_OWN_POLLEN.md).

![Skyhive: the tower at night with the elevator panel](screenshot.png)

## What you can do

| | |
|---|---|
| 🌃 **Turn the tower** | A three.js night-time skyscraper in a lit city. Drag to orbit, pinch or scroll to zoom, and tap any floor. Agent "drones" carry jobs between floors, and the vacant top floor glows with a FOR LEASE sign. |
| 🛗 **Ride between floors** | A glass elevator car climbs the outside shaft to the floor you pick, with a lift display at the top showing ▲/▼ and the floor number, plus a ding when you arrive. Arrow keys and PageUp/PageDown work too. |
| 🚪 **Step into any office** | The camera flies to the floor's facade and the office opens with agent desks, the **owner's inbox**, a decided log and a live activity feed. |
| ▶ **Run the workday** | Each agent does its daily lane (research, outreach, building or reports) and brings a finished job to the owner: a summary, the deliverable, and the **one decision only a human should make**, with buttons. Agents never send, buy or publish anything themselves. |
| 🧑‍💼 **Decide like an owner** | Approve, pick an option, or **↺ Revise** with a note and the agent redoes the job. Every decision is fed into later shifts, so agents respect what the owner already chose. You can also give any agent a direct order. |
| 📇 **Company directory** | Search by company, owner or agent and filter by category. Each entry shows how many jobs are waiting, and one tap rides you there. |
| 🔑 **Apply to rent the next office** | Name your company, pick 2–4 staff (Researcher, Outreach lead, Builder, Analyst, Designer, Customer desk) and submit. The building manager (an AI call) approves the lease, a new floor is added to the tower, and your agents start work. |
| 🐝 **Hire real Pollinations agents** | On your own floor, **Hire as Pollinations agents** creates one private **prompt agent** per staff member in *your* account with `POST /account/agents`, and the floor then calls `community/<you>/<agent>` models. Turns fall back to a text model while a new agent is still deploying. |
| 🔗 **Share your floor** | You get a link that adds your company to anyone else's tower as a visiting floor. Visitors can step in and run your agents on *their* Pollen. |

It ships with 14 seeded companies (a bakery, a sleep clinic, a kids' press, a bookkeeping SaaS, a green-roof installer, a game studio and more). Each one has a free **sample shift**, so the whole building can be explored without spending anything.

## How the agents work

- **Seeded and shared floors:** each agent is a prompt-agent-equivalent: a system prompt for its role and company, run on `openai/gpt-5.4-nano`. If that model fails it falls back to `openai/gpt-5-nano` and then `deepseek/deepseek-v4.1-flash`, through `POST /v1/chat/completions` with the visitor's key. That makes every floor runnable by any visitor, on their own balance.
- **Your floor:** this is where the real managed agents come in. `/account/agents` needs the `account:keys` permission, and Pollinations only grants that through the **device login**, not the web redirect. So **Hire as Pollinations agents** runs the device flow (`/api/device/code` → you approve at enter.pollinations.ai/device → `/api/device/token`), creates the agents (`type: prompt_agent`, `visibility: private`, `baseModel: openai/gpt-5.4-nano`) and keeps that key in memory only. If you hire again, the existing agents are updated with `PATCH` instead of duplicated.
- **Replies** are JSON (`title`, `summary`, `body`, `question`, `options`). They're parsed defensively, and the markdown is rendered with an escape-first renderer.

## Pay with your own Pollen

Press **Connect** in the top right. Pollinations asks you to approve a small budget (2 Pollen pre-filled, 7-day key) for text models. The key lives only in this tab (`sessionStorage`) and goes straight to `gen.pollinations.ai`. There is no backend. A whole 3-agent shift costs about a thousandth of a Pollen.

## Run locally

The app is static files (`index.html`, `style.css`, `core.js`, `script.js` and `scene.js`), with three.js loaded from jsDelivr.

```bash
python3 -m http.server 8000   # open http://localhost:8000
node tests/core.test.js       # pure logic: layout, agent names, JSON parsing, share links, escaping
node tests/e2e.js             # headless Chrome run with every Pollinations call stubbed (needs puppeteer-core)
```

## Privacy

Floors you lease, office state and decisions are saved in this browser's `localStorage`. Keys are never stored there. There are no analytics.

---

Built with [pollinations.ai](https://pollinations.ai/?ref=badge). MIT licence.
