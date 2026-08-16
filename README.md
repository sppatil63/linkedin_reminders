# AIxBio LinkedIn Reminders

A personal Chrome (Manifest V3) extension that helps you follow up with
LinkedIn connections in the "AI x Bio" space:

- **Reminds you to send a first message** to people once they accept a
  connection request you sent them.
- **Surfaces AIxBio people to connect with** from LinkedIn's "People You May
  Know" suggestions and profiles you browse.
- **Filters your existing connections** down to AIxBio people you haven't
  reached out to yet.

## Design principle: read-only, no automation

LinkedIn's Terms of Service prohibit automated scraping and automating
actions on the platform. This extension is built to stay clearly on the safe
side of that line:

- It **never** clicks Connect, Accept, or Send on your behalf, and never
  sends messages for you. All it does is read the page you're already
  looking at and remind/organize.
- It only reads pages while you're actively viewing them (content scripts),
  it does **not** poll LinkedIn in the background or make authenticated
  requests to LinkedIn's servers from the background service worker.
- All data (who you've invited, who's a suggested AIxBio contact, who you
  still owe a message) is stored locally in `chrome.storage.local` — nothing
  is sent to a third-party server.

Because it relies on LinkedIn's page markup, and that markup changes over
time, scanning is intentionally resilient (it reads whole card text rather
than depending on exact CSS class names) but may occasionally need updates
in `lib/scrape.js` if LinkedIn overhauls a page.

## How it works

| Page you visit | What happens |
|---|---|
| `linkedin.com/mynetwork/invitation-manager/sent/` | Records everyone you've sent a pending invite to. |
| `linkedin.com/mynetwork/invite-connect/connections/` | Scans your current connections. Anyone who was "pending" and now shows up here gets flipped to **accepted — needs a message**. Every connection matching your AIxBio keywords gets tagged so it can be filtered later. |
| `linkedin.com/mynetwork/` (People You May Know) | Any suggested person matching your AIxBio keywords is added to the **Suggestions** list. |
| `linkedin.com/in/<profile>` | If you're looking at someone who accepted your invite but you haven't messaged, a small on-page reminder banner appears. Matching profiles you browse are also added to Suggestions. |

The toolbar popup has four tabs:

- **To Message** — accepted invites you haven't messaged yet (the core reminder).
- **Untapped** — all AIxBio-tagged connections (however you connected) that you haven't reached out to. This answers "which of my existing connections in this space have I not messaged?"
- **Suggestions** — AIxBio people worth connecting with, found via LinkedIn's own suggestions or profiles you visited.
- **Pending** — invites you've sent that are still awaiting a response.

Each entry has actions like **Mark as messaged**, **Snooze 3 days**, and
**Ignore**, all of which just update local storage.

A badge on the toolbar icon shows how many people are waiting for a first
message, and a browser notification nudges you periodically (configurable
in Settings, default every 24h) if that count is above zero.

## Configuring "AIxBio"

Open the extension's **Settings** (gear icon in the popup, or right-click
the icon → Options) to edit the keyword list used to tag people as AIxBio.
The default list includes terms like `computational biology`,
`bioinformatics`, `machine learning`, `drug discovery`, `genomics`,
`synthetic biology`, etc. — edit it to match how people in your space
actually describe themselves (company names, lab names, more specific
subfields, etc.).

## Installing (unpacked, for personal use)

1. Open `chrome://extensions` (or `edge://extensions` in Edge).
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select this repository's folder.
4. Pin the extension so the toolbar icon and badge are visible.
5. Browse to your LinkedIn Connections page, Sent Invitations page, and My
   Network page once each so the extension can build its initial picture of
   your network.

No build step is required — it's plain HTML/CSS/JS.

## File structure

```
manifest.json                  Extension manifest (MV3)
lib/keywords.js                Default AIxBio keyword list + matcher
lib/storage.js                 chrome.storage.local helpers, status model
lib/scrape.js                  Resilient card scraping + SPA-navigation watcher
background/service-worker.js   Badge count + periodic reminder notifications
content-scripts/
  sent-invitations.js          Tracks invites you've sent
  network-connections.js       Detects acceptances, tags AIxBio connections
  suggestions.js                Tags AIxBio "People You May Know" suggestions
  profile.js                   On-profile reminder banner + tagging
  inject.css                   Styling for the on-page reminder banner
popup/                         Toolbar popup UI (the four tabs)
options/                       Settings page (keywords, notification cadence)
icons/                         Toolbar/notification icons
```

## Data model

Every tracked person is stored under a key derived from their LinkedIn
profile slug (`/in/<slug>/`), with fields including:

- `relation`: `pending_sent` | `connection` | `suggested`
- `status`: `pending_sent` → `accepted_unmessaged` → `messaged`, or
  `connection_new`, `suggested`, `ignored`
- `tags`: e.g. `['aixbio']`
- `inviteSentAt`, `acceptedAt`, `messagedAt`, `snoozedUntil`

Status transitions only ever move forward (a re-scan can't accidentally
turn a "messaged" contact back into a pending reminder).

## Limitations

- Relies on LinkedIn's current DOM structure; if LinkedIn redesigns a page,
  the corresponding content script may need selector updates.
- Acceptance detection requires you to actually visit your Connections page
  periodically — there's no background polling, by design (see above).
- This is a personal productivity tool, not a mass-outreach or automation
  tool. Please respect LinkedIn's Terms of Service.
