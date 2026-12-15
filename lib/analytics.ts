import type { PostHog as PostHogFull } from "posthog-js";

/** The calls this file makes. */
type PostHog = Pick<PostHogFull, "capture" | "register" | "get_session_replay_url">;
import { hackathons, projects, roles } from "@/components/data";

// Every custom PostHog event the site sends, in one place. Names are snake_case object_action.
// Each event also carries `summary`: a short sentence for the PostHog activity feed and session
// timelines, so the log reads at a glance. ANALYTICS.md documents these for pasting into PostHog.

export const EVENTS = {
  takeoff_completed: "The intro take-off played to the end and handed off to the page.",
  takeoff_skipped: "The intro take-off was skipped (Skip button, a deliberate scroll, or a navigation key).",
  takeoff_replayed: "The visitor clicked Replay take-off on the check-in board.",
  first_scroll: "The visitor's first scroll after the page appeared; after_s is how long they looked first.",
  section_viewed: "A section of the page sat in the middle of the screen for a second (once per section per visit).",
  scroll_depth_reached: "The visitor scrolled 25 / 50 / 75 / 100% of the way down the page (once each).",
  panel_opened: "A detail panel opened: an experience entry, a project, a hackathon, or the résumé.",
  panel_closed: "A detail panel closed; seconds_open is how long it was open.",
  resume_opened: "The résumé PDF was viewed or downloaded.",
  link_clicked: "An outbound link (GitHub, LinkedIn, Devpost, email, …) was clicked.",
  palette_changed: "The visitor switched between golden hour and day.",
  passport_page_turned: "The visitor opened, closed or paged through the About passport.",
  media_played: "A project video was played or unmuted.",
  tracked_link_opened: "The visitor arrived through a tagged link (e.g. /portfolio) that's used in one place only; via names it.",
  visit_summary: "The whole visit in one line, sent when the visitor leaves: time on the page, sections read, panels opened, links clicked, scroll depth.",
} as const;

export type EventName = keyof typeof EVENTS;
type Props = Record<string, string | number | boolean | null | undefined>;

// PostHog loads on its own after the page has started (app/posthog.tsx), so it never holds up the
// first render or the take-off. Anything tracked before then waits here, in order, and is sent
// with the time it happened once PostHog is ready. With tracking off (?notrack) it's dropped.
let ph: PostHog | null = null;
let off = false;
const queue: ((ph: PostHog) => void)[] = [];
const run = (f: (ph: PostHog) => void) => {
  if (typeof window === "undefined" || off) return;
  if (ph) f(ph);
  else if (queue.length < 200) queue.push(f);
};
/** Called once PostHog is ready: sends everything queued so far. */
export const attachPostHog = (instance: PostHog) => {
  ph = instance;
  for (const f of queue.splice(0)) f(instance);
};
/** Tracking is off in this browser (?notrack): drop the queue and ignore everything from now on. */
export const disableTracking = () => {
  off = true;
  queue.length = 0;
};

// ── Visit summary ───────────────────────────────────────────────────────
// What this visit has done so far, built up from the events above, so one `visit_summary` event
// can describe the whole visit when the visitor leaves (one notification instead of one per event).
const visit = { sections: [] as string[], panels: [] as string[], links: [] as string[], resume: null as "opened" | "downloaded" | null, scroll: 0, changes: 0 };
const addOnce = (list: string[], v: unknown) => {
  if (typeof v !== "string" || !v || list.includes(v)) return;
  list.push(v);
  visit.changes++;
};
const note = (event: EventName, props: Props) => {
  if (event === "section_viewed" && props.section !== "Check-in") addOnce(visit.sections, props.section);
  // Experience panels by company; the résumé is covered by resume_opened.
  else if (event === "panel_opened" && props.kind !== "resume") addOnce(visit.panels, props.kind === "experience" ? String(props.title).split(" · ")[0] : props.title);
  else if (event === "link_clicked") addOnce(visit.links, props.destination);
  else if (event === "resume_opened" && visit.resume !== "downloaded") {
    visit.resume = props.action === "download" ? "downloaded" : "opened";
    visit.changes++;
  } else if (event === "scroll_depth_reached" && Number(props.percent) > visit.scroll) {
    visit.scroll = Number(props.percent);
    visit.changes++;
  }
};

const duration = (s: number) => (s < 60 ? `${Math.round(s)}s` : `${Math.floor(s / 60)}m ${String(Math.round(s % 60)).padStart(2, "0")}s`);

/** "Left after 3m 58s: read Experience, Impact · opened Arctic Wolf · clicked GitHub · scrolled 100%" */
export const visitSummary = (seconds: number) => {
  const parts: string[] = [];
  if (visit.sections.length) parts.push(`read ${visit.sections.join(", ")}`);
  if (visit.panels.length) parts.push(`opened ${visit.panels.join(", ")}`);
  if (visit.resume) parts.push(`${visit.resume} the résumé`);
  if (visit.links.length) parts.push(`clicked ${visit.links.join(", ")}`);
  if (visit.scroll) parts.push(`scrolled ${visit.scroll}%`);
  return `Left after ${duration(seconds)}: ${parts.length ? parts.join(" · ") : "stayed at the top of the page"}`;
};

let sentAtChange = -1;
let summariesSent = 0;
/**
 * Sends `visit_summary` (seconds = time the page was visible). Sent straight away by beacon, so
 * it survives the tab closing. Sent again only if the visitor came back and did something new;
 * that one starts "Came back · ".
 */
export const sendVisitSummary = (seconds: number) => {
  if (typeof window === "undefined" || off || !ph || visit.changes === sentAtChange) return;
  sentAtChange = visit.changes;
  const repeat = summariesSent++ > 0;
  const summary = `${repeat ? "Came back · " : ""}${visitSummary(seconds)}`;
  const props = {
    summary,
    duration_s: Math.round(seconds),
    sections: visit.sections.join(", ") || null,
    panels: visit.panels.join(", ") || null,
    links: visit.links.join(", ") || null,
    resume: visit.resume,
    max_scroll: visit.scroll,
    repeat,
    recording_url: ph.get_session_replay_url() || null,
  };
  ph.capture("visit_summary", props, { send_instantly: true, transport: "sendBeacon" });
  if (process.env.NODE_ENV !== "production") ((window as unknown as { __events?: unknown[] }).__events ??= []).push({ event: "visit_summary", ...props });
};

/** Sends a named event with a readable summary. No-op when tracking is off (?notrack). */
export const track = (event: EventName, summary: string, props: Props = {}) => {
  if (typeof window === "undefined" || off) return;
  const at = new Date();
  note(event, props);
  run((p) => p.capture(event, { summary, ...props }, { timestamp: at }));
  // Dev-only test hook: a record of what was sent.
  if (process.env.NODE_ENV !== "production") ((window as unknown as { __events?: unknown[] }).__events ??= []).push({ event, summary, ...props });
};

/** Sets properties sent with every later event (PostHog super properties). */
export const setContext = (props: Props) => run((p) => p.register(props));

/** Readable names for the page's sections, by element id. */
export const SECTION_NAMES: Record<string, string> = {
  top: "Check-in",
  experience: "Experience",
  ops: "Impact",
  projects: "Projects",
  hackathons: "Hackathons",
  about: "About",
  contact: "Contact",
};

/** The section an element sits in, by name ("Check-in" above the first section). */
export const sectionOf = (el: Element | null) => {
  const s = el?.closest("section[id]");
  return s ? SECTION_NAMES[s.id] ?? s.id : el?.closest('[role="dialog"]') ? "Panel" : "Check-in";
};

/** What a hash route opens, in words: { kind, slug, title }; null for plain section anchors. */
export const panelOf = (route: string) => {
  const [top, slug] = route.split("/");
  if (top === "resume") return { kind: "resume", slug: "resume", title: "Résumé" };
  if (!slug) return null;
  if (top === "experience") {
    const r = roles.find((x) => x.slug === slug);
    return { kind: "experience", slug, title: r ? `${r.company} · ${r.shortTitle ?? r.title}` : slug };
  }
  if (top === "projects") return { kind: "project", slug, title: projects.find((x) => x.slug === slug)?.title ?? (slug === "allocator" ? "AWS Dedicated Host Allocator" : slug) };
  if (top === "hackathons") return { kind: "hackathon", slug, title: hackathons.find((x) => x.slug === slug)?.title ?? slug };
  return null;
};

/** Where an outbound link goes, as a name. */
export const destinationOf = (url: string) => {
  if (url.startsWith("mailto:")) return "Email";
  const host = (() => {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return "";
    }
  })();
  const known: [RegExp, string][] = [
    [/github\.com$/, "GitHub"],
    [/gitlab\.com$/, "GitLab"],
    [/linkedin\.com$/, "LinkedIn"],
    [/devpost\.com$/, "Devpost"],
    [/youtube\.com$|youtu\.be$/, "YouTube"],
  ];
  return known.find(([re]) => re.test(host))?.[1] ?? (host || "Other");
};

export const deviceClass = () => (window.innerWidth < 640 ? "phone" : window.innerWidth < 1024 ? "tablet" : "desktop");
