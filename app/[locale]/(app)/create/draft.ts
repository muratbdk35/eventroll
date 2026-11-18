import type { EVENT_TYPES } from "@/lib/events/schemas";

/**
 * Everything the host fills in before having an account. Kept in this browser
 * only (localStorage) until sign-in, then saved as a real event and cleared.
 * Times are `datetime-local` values in the host's own time zone.
 */
export type Draft = {
  name: string;
  type: (typeof EVENT_TYPES)[number];
  starts: string;
  ends: string;
  requireName: boolean;
  pinOn: boolean;
  pin: string;
  perPhoneOn: boolean;
  perPhone: string;
};

const KEY = "eventroll:draft";

export function localInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** The next full hour from `now` (14:20 -> 15:00, 14:00 -> 15:00). */
export function nextFullHour(now = new Date()): Date {
  const d = new Date(now);
  d.setMinutes(0, 0, 0);
  d.setHours(d.getHours() + 1);
  return d;
}

/**
 * Default: from the next full hour for 24 hours, the longest an event may
 * run. Guests upload only within the event (#77), and many send their photos
 * the next day, so the default leaves them that time.
 */
export function emptyDraft(now = new Date()): Draft {
  const start = nextFullHour(now);
  const end = new Date(start.getTime() + 24 * 3_600_000);
  return {
    name: "",
    type: "wedding",
    starts: localInput(start),
    ends: localInput(end),
    requireName: false,
    pinOn: false,
    pin: "",
    perPhoneOn: false,
    perPhone: "50",
  };
}

/**
 * A saved draft whose start has already passed (a tab left open, a visit
 * weeks later) gets fresh default times instead of a date in the past.
 */
export function freshTimes(d: Draft, now = new Date()): Draft {
  const start = new Date(d.starts);
  if (!Number.isNaN(start.getTime()) && start >= now) return d;
  const fresh = emptyDraft(now);
  return { ...d, starts: fresh.starts, ends: fresh.ends };
}

export function loadDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw
      ? freshTimes({ ...emptyDraft(), ...(JSON.parse(raw) as Partial<Draft>) })
      : null;
  } catch {
    return null;
  }
}

export function saveDraft(d: Draft) {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch {
    // Private mode or full storage: the flow still works within this page.
  }
}

export function clearDraft() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}

/** Problems that block "continue", shared by the form and the save step. */
export function draftProblems(d: Draft) {
  return {
    name: !d.name.trim(),
    range: !(
      new Date(d.ends) > new Date(d.starts) &&
      new Date(d.ends).getTime() - new Date(d.starts).getTime() <=
        24 * 3_600_000
    ),
    pin: d.pinOn && !/^\d{4,8}$/.test(d.pin),
  };
}

export function draftOk(d: Draft) {
  return !Object.values(draftProblems(d)).some(Boolean);
}

/** Server action payload for `createEventFromDraft`. */
export function draftPayload(d: Draft) {
  const iso = (v: string) => new Date(v).toISOString();
  return [
    {
      name: d.name.trim(),
      type: d.type,
      startsAt: iso(d.starts),
      endsAt: iso(d.ends),
      eventDate: d.starts.slice(0, 10),
    },
    {
      requireName: d.requireName,
      pin: d.pinOn ? d.pin : undefined,
      maxUploadsPerDevice:
        d.perPhoneOn && d.perPhone ? Number(d.perPhone) : null,
    },
  ] as const;
}
