# Analytics

The site sends events to PostHog (US cloud). This file lists every custom event, what it means and what it carries, so the PostHog event log is easy to read. The code lives in `lib/analytics.ts` (the event list and `track()`) and `app/posthog.tsx` (setup, links, panels, sections, scroll depth).

**Every custom event has a `summary` property**, a short sentence like *"Opened project: Explainable ECG Classification"* or *"Skipped the take-off with the Skip button at 2.3 s"*. To read it in the activity feed, add `summary` as a column: Activity → Configure columns → add `summary`. To read it in session replays, it shows in the event inspector.

To exclude your own visits, open the site once with `?notrack`. `?track` turns counting back on in that browser.

## Renamed on 2026-11-15

Older data stays under the old names in PostHog.

| Old name | New name |
| --- | --- |
| `resume opened` | `resume_opened` |
| `outbound link clicked` | `link_clicked` |
| `time_to_first_scroll` (`ms`) | `first_scroll` (`after_s`) |
| `takeoff_completed` (`ms`) | `takeoff_completed` (`duration_s`, plus more) |
| `takeoff_skipped` (`ms`) | `takeoff_skipped` (`at_s`, plus more) |

## Events

| Event | When it fires | Properties |
| --- | --- | --- |
| `takeoff_completed` | The intro take-off played to the end. | `duration_s` (real seconds), `pacing` (`standard` on page load, `immersive` on replay), `is_replay` |
| `takeoff_skipped` | The take-off was skipped. | `at_s`, `method` (`button` / `scroll` / `key`; phones can only use the button), `pacing`, `is_replay` |
| `takeoff_replayed` | Replay take-off was clicked. | none |
| `first_scroll` | The first scroll after the page appeared. | `after_s`: how long they looked before scrolling |
| `section_viewed` | A section sat in the middle of the screen for a second. Once per section per visit. | `section` (Check-in, Experience, Impact, Projects, Hackathons, About, Contact), `order` (1st, 2nd, … reached), `seconds_since_load` |
| `scroll_depth_reached` | 25 / 50 / 75 / 100% of the page reached. Once each per visit. | `percent` |
| `panel_opened` | A detail panel opened. | `kind` (`experience` / `project` / `hackathon` / `resume`), `slug`, `title` (company and role, or project name), `source` (`click` / `direct link` / `back/forward`) |
| `panel_closed` | A panel closed: × button, Esc, backdrop, or back button. | `kind`, `slug`, `title`, `seconds_open` |
| `resume_opened` | The résumé PDF was viewed or downloaded. | `action` (`view` / `download`), `from` (the button), `section`, `panel` |
| `link_clicked` | An outbound link was clicked. | `destination` (GitHub, LinkedIn, Devpost, Email, YouTube, or the site's domain), `label`, `url` (email addresses are never sent, only `mailto:`), `section`, `panel` (the open panel's title, if any) |
| `palette_changed` | The golden hour / day switch was used. | `to` (`golden` / `day`) |
| `passport_page_turned` | The About passport was opened, closed or paged by the visitor (not the automatic opening). | `page`, `page_name` (Identity, Interests, Moments, Cover), `direction` (`open` / `forward` / `back` / `close`) |
| `media_played` | A project video was played or unmuted. | `project` (the open panel), `video`, `action` (`play` / `unmute`) |
| `tracked_link_opened` | The visitor arrived through a tagged link (see below). | `via` (which link), `referrer` (if the browser passes one) |
| `visit_summary` | The visitor left: closed the tab, navigated away, hid the page on a phone, or left the tab hidden for 30 s on a computer. Sent again only if they come back and do something new (that one starts "Came back · "). | `summary` (e.g. "Left after 3m 58s: read Experience, Impact · opened Arctic Wolf · clicked GitHub · scrolled 100%"), `duration_s` (time the page was visible), `sections`, `panels`, `links`, `resume` (`opened` / `downloaded`), `max_scroll`, `repeat`, `recording_url` |

PostHog's own events are on as well:
- `$pageview` and `$pageleave`, including one per panel, since panels are `#routes`;
- `$autocapture` clicks. The Skip, Replay take-off and take-off Résumé buttons carry a readable `name` attribute.

PostHog loads separately, just after the page starts, so it isn't part of the first download. Events from before it's ready are queued and sent with their original times. Session recordings start about 1.5 s after the take-off has finished or been skipped, once the page has appeared, so replays begin at the check-in board. Heatmaps, dead-click events and web-vitals events are off.

### Sent with every event (super properties)

| Property | Values |
| --- | --- |
| `site` | `airport` (the main site) or `plain` (the old bento site at /plain) |
| `device_class` | `phone` (< 640 px), `tablet` (< 1024 px), `desktop` |
| `palette` | `golden` or `day`, updated when switched |
| `entry_section` | where the visit landed: `Check-in`, a section name, or a panel title for a direct link |
| `takeoff_seen` | `true` once the intro has finished or been skipped |
| `via` | set only for visitors who came through a tagged link, e.g. `portfolio`. It stays on every later visit from that browser, and those visitors also get a person profile (other visitors stay anonymous). |

## Tagged links

`vivekjudemanoj.com/portfolio` serves the normal site, at a path that's used in one place only. The address stays `/portfolio`; nothing redirects or changes. The page is marked `noindex` with its canonical set to `/`, so it never shows up in search. Each page load there sends `tracked_link_opened`, and `via: portfolio` is attached to every event from that browser from then on, including later visits to plain `/`. Every event on that page also has `/portfolio` in Current URL and Pathname.

To add another tagged path, copy `app/portfolio/page.tsx` to `app/<path>/page.tsx`, add `"/<path>": "<name>"` to `TAGGED_PATHS` in `app/posthog.tsx`, and add `"/<path>"` next to `"/portfolio"` in the take-off check in `app/layout.tsx`. Use the path in one place only. Note where each one is used in PostHog (for example in the event description), not in the repo, since the repo is public.

**Set up once in PostHog:**

1. **Cohort:** tagged visitors (and only they) get a person profile with `first_via`, `via`, `first_via_visit` and `last_via_visit`. In People → Cohorts → New, use "Person property `first_via` equals `portfolio`" and name it after where the link is used. Each visitor is listed under People. Use the cohort in any insight, or filter on the event property `via` (`is set` / `is not set`) to include or exclude them.
   Or, without waiting for `via` to appear in PostHog's lists: filter on Pathname (or Current URL) contains `/portfolio`.
2. **Saved activity view:** Activity → filter on `via` is set → add the `summary` column → save it. That gives you a timeline of what they did. Their session replays are under Replay with the same filter.
3. **Notifications (optional):** two Discord messages per visit, one on arrival and one on leaving. See [Discord notifications](#discord-notifications).

## Discord notifications

Two destinations per tagged link, in Data pipelines → Destinations → New → Discord. Both use the same webhook. Put the link's label in the message text here in PostHog, not in the repo.

**Arrival:** filter on event `tracked_link_opened` and property `via` equals the link's name. Message:

```
🔥 <LABEL> VISIT: {event.properties.$geoip_city_name}, {event.properties.$geoip_subdivision_1_code} · via {event.properties.$referring_domain} · {event.properties.$pathname}
```

**Leaving:** filter on event `visit_summary` and property `via` equals the link's name. Message:

```
🛫 {event.properties.summary} · [▶ recording]({event.properties.recording_url})
```

For a leaving message about every visitor, not just tagged ones, add the leaving destination again without the `via` filter. Any older destination that sends every event should be switched off or narrowed to one of these.

The referrer is whatever the visitor's browser passes on. Pages that hide it show `$direct`. City and region come from PostHog's GeoIP lookup of the visitor's IP, so a VPN or office network shows that network's location.

## Paste into PostHog

To add these descriptions, go to Data management → Events, open an event and click Edit, then paste its description. Properties are under Data management → Properties.

**Events**

- `takeoff_completed`: Intro take-off played to the end. duration_s is real seconds; pacing is standard on load, immersive on replay.
- `takeoff_skipped`: Intro take-off skipped. method = button / scroll / key; at_s = when.
- `takeoff_replayed`: Replay take-off button clicked.
- `first_scroll`: First scroll after the page appeared; after_s = seconds spent looking first.
- `section_viewed`: Section reached (in mid-screen for 1 s). Once per section per visit; order = nth reached.
- `scroll_depth_reached`: Scrolled 25/50/75/100% of the page. Once each per visit.
- `panel_opened`: Detail panel opened (experience, project, hackathon or résumé). title = what it is; source = click / direct link / back/forward.
- `panel_closed`: Detail panel closed; seconds_open = time spent reading.
- `resume_opened`: Résumé PDF viewed or downloaded (action).
- `link_clicked`: Outbound link clicked; destination = GitHub / LinkedIn / Devpost / Email / …
- `palette_changed`: Golden hour / day switch used; to = new palette.
- `passport_page_turned`: About passport opened, closed or paged by the visitor.
- `media_played`: Project video played or unmuted.
- `visit_summary`: The whole visit in one line, sent on leaving. summary = what they did; recording_url = their replay.

**Properties**

- `summary`: One-line, human-readable description of the event.
- `pacing`: Take-off version: standard (page load, ~4 s) or immersive (replay, ~13 s).
- `is_replay`: True when the take-off was started from Replay take-off.
- `method`: How the take-off was skipped: button, scroll or key.
- `kind`: Panel type: experience, project, hackathon or resume.
- `title`: The panel's subject: company and role, or project name.
- `source`: How the panel was opened: click, direct link or back/forward.
- `seconds_open`: How long the panel was open.
- `section`: Page section: Check-in, Experience, Impact, Projects, Hackathons, About, Contact.
- `destination`: Where an outbound link goes.
- `device_class`: phone, tablet or desktop, by window width.
- `entry_section`: Where the visit landed.
- `takeoff_seen`: The intro has finished or been skipped this visit.
- `via`: Arrived through a tagged link (used in one place only); the value names the link.
- `duration_s`: (visit_summary) Seconds the page was visible during the visit.
- `max_scroll`: (visit_summary) Deepest scroll mark reached: 0, 25, 50, 75 or 100.
- `recording_url`: (visit_summary) Link to this visit's session replay.

Event description for `tracked_link_opened`: Arrived through a tagged link used in one place only; via names which link.

## Starter insights

1. **Visit funnel:** a Funnel insight with these steps: `takeoff_completed` or `takeoff_skipped` → `first_scroll` → `panel_opened` → `resume_opened` or `link_clicked`.
2. **How far people get:** a Trends insight on `section_viewed`, breakdown by `section`, shown as a bar chart.
3. **Skip rate:** a Trends insight on `takeoff_skipped` and `takeoff_completed`, breakdown by `device_class`, filtered to `is_replay = false`.
4. **What gets read:** a Trends insight on `panel_opened`, breakdown by `title`. Add `panel_closed` with the average of `seconds_open`, broken down by `title`, for reading time.
5. **Where people go next:** a Trends insight on `link_clicked`, breakdown by `destination`.
