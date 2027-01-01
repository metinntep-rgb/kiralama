import type { SeoTopicItem } from "../types.ts";

function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

/**
 * Assigns spaced `scheduledDate` values within `horizonDays` to unscheduled
 * `pool` topics, preserving all existing `queued` dates.
 */
export function autoScheduleTopics(
  topics: SeoTopicItem[],
  frequencyDays: number,
  todayIso?: string,
  horizonDays = 30
): { topics: SeoTopicItem[]; scheduledCount: number } {
  const step = Math.max(1, Math.min(14, Math.round(frequencyDays || 3)));
  const today = todayIso || new Date().toISOString().slice(0, 10);
  const horizonEnd = addDaysIso(today, Math.max(step, horizonDays));

  const existingQueuedDates = topics
    .filter((t) => t.status === "queued" && t.scheduledDate && t.scheduledDate >= today)
    .map((t) => t.scheduledDate as string)
    .sort();

  let cursor =
    existingQueuedDates.length > 0
      ? addDaysIso(existingQueuedDates[existingQueuedDates.length - 1], step)
      : addDaysIso(today, 1);

  const takenDates = new Set(existingQueuedDates);
  let scheduledCount = 0;

  const updated = topics.map((topic) => {
    if (topic.status !== "pool" || topic.scheduledDate) {
      return topic;
    }

    while (takenDates.has(cursor) && cursor <= horizonEnd) {
      cursor = addDaysIso(cursor, step);
    }

    if (cursor > horizonEnd) {
      return topic;
    }

    const assignedDate = cursor;
    takenDates.add(assignedDate);
    cursor = addDaysIso(cursor, step);
    scheduledCount += 1;

    return {
      ...topic,
      status: "queued" as const,
      scheduledDate: assignedDate,
    };
  });

  return { topics: updated, scheduledCount };
}
