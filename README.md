# linkedin_reminders

A browser extension (Chrome/Edge, Manifest V3) that helps you follow up on LinkedIn
connections without doing any automated clicking, connecting, or messaging on your
behalf. Everything it does is either read-only scraping of pages you already have
open, or a manual action you take yourself.

## What it does

1. **Reminds you to message people once they accept.** When you send an invite,
   the extension notices it on your "Sent invitations" page. Once that person
   shows up in your Connections list, they move into the popup's **To message**
   tab and the toolbar badge counts them, with an optional desktop notification.
2. **Surfaces people worth connecting with.** On "My Network" / "People you may
   know", it tags anyone whose name or headline matches your keywords and lists
   them in the popup's **Suggestions** tab. You still click Connect yourself.
3. **Filters your existing connections.** On your Connections page it injects a
   small panel with a "Scan connections" button and two checkboxes — *show only
   matches* and *hide already contacted* — so you can find people you haven't
   reached out to yet, even ones you connected with before installing this.

Only the built-in example keyword is `aixbio` — edit the list (comma- or
newline-separated) from the extension's **Settings** page to match whatever you
actually care about (a company, a field, a job title, etc.). Matching is a
case-insensitive substring check against each person's name + headline.

## How "contacted" is tracked

- Automatically, if you visit your LinkedIn **Messaging** inbox: anyone with an
  existing conversation thread is marked as messaged.
- Manually, via the "Mark contacted" button that appears next to matches on the
  Connections page, or in the popup's To message list.

Nothing is sent automatically — the extension never clicks Connect, never opens
a message compose window for you, and never sends anything on your behalf.

## Install (unpacked, for development/personal use)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Open the extension's Settings (gear icon in the popup, or the "Details" →
   "Extension options" link) and set your keywords.
5. Browse LinkedIn normally — visit **Sent invitations**, **Connections**, **My
   Network**, and **Messaging** to let it build up data. Click the extension
   icon any time to see who's waiting for a message or worth connecting with.

## Where data lives

Everything is stored locally via `chrome.storage.local` on your machine — there's
no backend, no network calls, no account. Uninstalling the extension deletes the
data. You can also wipe tracked people (keeping your settings) from the Settings
page's "Clear all tracked people" button.

## Limitations

- LinkedIn's page markup isn't public and changes over time; the scraping logic
  in `lib/dom.js` uses profile links (`/in/...`) as the stable anchor and falls
  back to loose class-name matches for name/headline, but a LinkedIn redesign
  may require updating those selectors.
- The Messaging-inbox "already contacted" detection only works when LinkedIn
  renders a direct profile link in the conversation list; if it doesn't, use the
  manual "Mark contacted" button instead.
- This only sees what renders in your browser while you're logged in and
  browsing normally — it doesn't fetch anything in the background, and it won't
  discover connections/messages you never scroll to.

## Project structure

```
manifest.json          Extension manifest (Manifest V3)
background.js          Service worker: badge count + reminder notifications
lib/                    Shared helpers (settings/keyword matching, storage, DOM scraping)
content/                Per-page content scripts (sent invites, connections, messaging, PYMK)
popup/                  Toolbar popup UI (To message / Suggestions)
options/                Settings page (keywords, reminder interval, notifications)
icons/                  Toolbar/notification icons
```
