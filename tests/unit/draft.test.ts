import { describe, expect, it } from "vitest";
import {
  emptyDraft,
  freshTimes,
  nextFullHour,
} from "@/app/[locale]/(app)/create/draft";

describe("create draft times", () => {
  it("starts at the next full hour and runs 24 hours", () => {
    const d = emptyDraft(new Date(2026, 10, 18, 14, 33));
    expect(d.starts).toBe("2026-11-18T15:00");
    expect(d.ends).toBe("2026-11-19T15:00");
  });

  it("moves on a full hour too (14:00 -> 15:00)", () => {
    expect(nextFullHour(new Date(2026, 10, 18, 14, 0)).getHours()).toBe(15);
  });

  it("rolls over midnight", () => {
    expect(emptyDraft(new Date(2026, 10, 18, 23, 40)).starts).toBe(
      "2026-11-19T00:00",
    );
  });

  it("refreshes a saved draft whose start has passed", () => {
    const now = new Date(2026, 10, 18, 14, 33);
    const old = {
      ...emptyDraft(now),
      name: "Elif & Can",
      starts: "2026-10-23T19:00",
      ends: "2026-10-24T19:00",
    };
    const d = freshTimes(old, now);
    expect(d.name).toBe("Elif & Can");
    expect(d.starts).toBe("2026-11-18T15:00");
  });

  it("keeps a saved draft that is still in the future", () => {
    const now = new Date(2026, 10, 18, 14, 33);
    const later = {
      ...emptyDraft(now),
      starts: "2026-12-05T18:00",
      ends: "2026-12-06T02:00",
    };
    expect(freshTimes(later, now)).toEqual(later);
  });
});
