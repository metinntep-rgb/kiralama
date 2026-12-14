import test from "node:test";
import assert from "node:assert/strict";
import { addDays, getMonthGrid, toLocalIsoDate } from "../src/lib/calendar.ts";

test("toLocalIsoDate and addDays handle month and year boundaries", () => {
  assert.equal(toLocalIsoDate(new Date(2026, 11, 15)), "2026-12-15");
  assert.equal(addDays("2026-12-30", 3), "2027-01-02");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
});

test("getMonthGrid aligns Monday-first cells and correct day count", () => {
  // Dec 2026 starts on Tuesday (offset = 1), 31 days
  const grid = getMonthGrid(2026, 11);
  assert.equal(grid[0], null);
  assert.deepEqual(grid[1], { iso: "2026-12-01", day: 1 });
  assert.deepEqual(grid[grid.length - 1], { iso: "2026-12-31", day: 31 });
  assert.equal(grid.filter(Boolean).length, 31);
});
