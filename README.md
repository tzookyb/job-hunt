# Job Hunt

A local, spreadsheet-like tracker for job applications and interviews. It lives in a browser tab, saves every edit
to a JSON file on your own machine, and has **zero dependencies**: no accounts, no cloud, no `npm install`, no build
step.

![The main sheet](docs/screenshots/sheet.png)

## Features

- **A sheet you edit as you go.** One row per company: progress, next meeting, last interaction and status. Every
  change autosaves.
- **A pending action per company.** Write down the next thing to do (and paste a link, e.g. a scheduling page);
  a bold ⚑ badge sits next to the company, hover it to see the action, open the link or mark it done. Done actions
  are kept in a log on the company page. You can add or edit an action right from the sheet.
- **The exact CV you sent.** Drop a CV file on a company's Application row (or click 📎 CV) and that version is
  kept, even if you edit your CV later. Reuse it for similar companies in one click. Click the **CV** pill to preview
  it Quick Look–style (Space or Esc closes); **Delete** there removes it, so you can attach another.
- **Stages per company.** Every process is different, so each company has its own stage table, starting with
  Application. Fill anything on the blank last line to add a stage: name, done, when, duration (15-minute steps), remote or onsite,
  interviewer and their position, and a comment. Drag to reorder. Hover Progress in the sheet for a read-only quick
  view, where you can also tick a stage as done.
- **Prepare for a stage.** The Prepare button on an open stage gives a ready-to-paste prompt with everything you
  saved about it. Paste it into an assistant with web search and calendar access: it researches the interview,
  suggests questions to ask, proposes practice slots and books the ones you approve. Each slot gets its own practice
  prompt, and the last one is a short review with a cheat sheet right before the interview.
- **What's next at a glance.** The Next up column shows the earliest upcoming meeting (highlighted for today
  and tomorrow), and Last interaction turns amber after a week of silence. Ticking a stage counts as an interaction.
- **Three tables that sort themselves.** In process on top, Interested & approached me in the middle, and Rejected,
  withdrew & gone cold at the bottom (with a Reason column). Ticking a stage or scheduling a meeting moves a company
  to In process; a process with nothing new for more than 7 days moves to Gone cold.
- **Add a company by name.** A naive lookup fills in the website, logo and research links (Glassdoor, LinkedIn,
  Crunchbase…), mostly from Wikidata. Anything it can't find gets a one-click search.
- **A page per company:** points of contact (📞 call and WhatsApp Web links generated from the phone number), three
  research-site icons next to the name (LinkedIn, Glassdoor, Crunchbase), the stage table, and free-text note sections
  for interview prep. Scroll down and the company's name stays in the top bar.
- **Sort and reorder** any column, **search** across everything (`/`), and a **bookmarks drawer** (`B`) for job
  boards, salary calculators or your CV.
- **AI lookup (optional, free).** Bring a free API key and the lookup also writes read-only **AI notes**: what the
  company does, how it fits you, and — given the job post link or its pasted text — the role's requirements, your
  matches and gaps, what to prepare for the interviews and what to ask. If a lookup finds a different value for a
  field you already filled, it asks first (tick the changes you want). You can pick one model for reading pages and
  another for the analysis, and if your model times out or is down, the provider's default model is used instead.
  Without a key, everything works as before.
- **Automatic backups** (see below).

| Progress quick view | Company page |
|---|---|
| ![Progress quick view](docs/screenshots/progress-popover.png) | ![Company page](docs/screenshots/company.png) |
| **Bookmarks drawer** | **Prepare for a stage** |
| ![Bookmarks](docs/screenshots/bookmarks.png) | ![Prepare prompt](docs/screenshots/prepare.png) |

## Run it

You need [Node.js](https://nodejs.org) 18 or newer. Nothing else.

```sh
git clone https://github.com/tzookyb/job-hunt.git
cd job-hunt
npm start
```

Then open http://localhost:4317.

- **Try it with sample data first:** `npm run demo` (http://localhost:4318). It shows 15 sample applications
  (real company names, made-up people and notes) with dates relative to today, in `.demo-data/`; it is rebuilt on
  every start and never touches your own data. `npm run demo -- --keep` keeps your demo edits.
- **Another port:** `PORT=5000 npm start`.
- **On a Mac** you can also double-click `start.command` (or right-click → Open With → Terminal / iTerm).

If the top-right corner says **"No server — saving in this browser only"**, the page isn't talking to the server
(it was opened as a file, or the server isn't running). Start it and open http://localhost:4317.

**Why a server?** Browsers don't let a web page write files to your disk. The server's job is to write your data
file, make backups and run the company lookup. Everything else happens in the page.

## AI lookup (optional, free)

![AI lookup demo: add a company, the lookup runs, AI notes and job post analysis fill in](docs/screenshots/ai-lookup.gif)

Click **⚙** in the header to pick an AI provider. Only providers with a **free tier** are offered, and picking one
shows how to get its free key, with a link to the right page:

| Provider | What's free |
|---|---|
| Google Gemini | Free tier with a Google account, no card. |
| Groq | Free plan, no card, about 1,000 requests a day. |
| OpenRouter | Free account, no card, 50 requests a day on free models (the default model only uses free ones). |
| Mistral | Free "Experiment" plan, no card, needs a verified phone number. |
| Ollama | Runs on your own computer: free, private, no key. |

Paste the key, press **Test**, and write a few lines in **About you** (your experience and what you're looking for),
which the AI uses to judge fit. The key stays on your computer (macOS Keychain, or `user-data/secrets.json` readable
only by you); the page never gets it back and it's not in your data file or backups. "About you" and the pages being
analyzed are sent to the provider you pick, and some free tiers may use them to improve their models — the dialog
says which.

## Your data

Everything personal lives in **`user-data/`**, kept apart from the app code and ignored by git:

| File | What |
|---|---|
| `user-data/data.json` | Your database, created on your first edit. The server prints its path when it starts. |
| `user-data/data.backup.json` | The previous save. |
| `user-data/backups/` | Automatic backups. |
| `user-data/cvs/` | The CV files you attached to applications, one copy per distinct file. |
| `user-data/settings.json` · `profile.md` | AI provider and model; your "About you" text. |
| `user-data/secrets.json` | AI keys, only when the macOS Keychain isn't available (readable only by you). |

- **Move your data** to another machine: copy `user-data/`.
- **Share the app** with a friend: they clone the repo and start with an empty tracker.
- **Keep the data elsewhere** (e.g. a synced folder): `DATA_DIR=/path/to/folder npm start`.

## Backups

Three layers, so a bad edit or a mistaken delete is always recoverable:

1. **Every save** first copies the current file to `data.backup.json`, then writes the new version atomically
   (temp file + rename), so a crash mid-write can't corrupt your data.
2. **Automatic backups, driven by use rather than a timer.** Whenever the app talks to the server (opening it,
   saving), it checks, at most once a minute, whether the newest backup in `user-data/backups/` is 6 or more hours
   old. If it is, `data.json` is copied to `auto-<date>.json`. On a save the copy is made *before* writing, so the
   backup holds the last good version.
   - Automatic backups older than **7 days** are deleted.
   - **Nothing happens while you're not using the app**: after a weekend away there are no empty duplicate backups,
     and the first interaction afterwards makes a fresh one.
   - Any other file you put in `backups/` (like a `manual/` folder) is never touched.
3. **⤓ Back up now** in the top bar saves any pending edit, then makes a backup immediately.

To restore, stop the server, copy the backup you want over `user-data/data.json`, and start it again.

## Keys

`/` search · `B` bookmarks · `Esc` closes the popover, drawer or dialog, or leaves the company page.

## How it's built

- **No framework, no bundler.** The page is plain HTML and CSS plus native ES modules; the server uses only Node's
  standard library.
- **Small modules with one job each.** Pure logic in `public/js/model/` (no DOM, no I/O); one file per UI feature in
  `public/js/views/`, each registering its own event listeners, talking to the others through a tiny event bus.
  The server is split the same way (`storage`, `backups`, `routes`, and `lookup/` with an injectable fetcher).
- **Backward-compatible data.** `normalize()` upgrades older data on load, so the schema could change many times
  without ever breaking a saved file.
- **Tested with `npm test`** (Node's built-in test runner): the data model, storage, the API, backups (with an
  injected clock) and the lookup (against a fake network). UI changes were checked in headless Chromium.

### Built spec by spec, with AI

This app was built in conversation with Claude, one small spec at a time, while I used it for my own job search.
The history is meant to be read:

- **Many commit messages start with the spec** as I gave it, followed by what was built and what was learned.
- **[`AGENTS.md`](AGENTS.md)** is the project's shared memory for AI agents (`CLAUDE.md` just points to it). It is kept
  up to date: ground rules, architecture, data model, the decisions behind them, what failed and why, and a
  work log. Read it at any commit to see the project through the agent's eyes at that point.

```sh
git log --reverse --format='%n%h %s%n%b' | less
```

## License

[MIT](LICENSE)
