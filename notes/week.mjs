// Run as a standalone Node 24 process. Uses only synthetic dates.
import assert from "node:assert/strict";
import { key, localDay, plan } from "../src/days.mjs";
const zones = [
  "America/Los_Angeles",
  "America/Phoenix",
  "Asia/Kathmandu",
  "Australia/Lord_Howe",
  "Europe/Berlin",
  "Pacific/Auckland",
];

/** Read civil dates directly so the expected result doesn't call the planner.
 * @param {Date} d */
function dateLabel(d) {
  assert.deepEqual(
    [d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds()],
    [0, 0, 0, 0],
    "expected a local midnight in this experiment",
  );
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");
}

/** @param {string} zone */
function sweep(zone) {
  process.env.TZ = zone;
  const shifts = [];
  let late = 0,
    shortfalls = 0;
  let minHours = Infinity,
    maxHours = 0;
  for (let i = 1; i <= 365; i++) {
    // Three successive occurrences of one weekday, inclusive.
    const [a, b, c] = [i - 14, i - 7, i].map((day) => new Date(2027, 0, day));
    const days = new Set([c.getDay()]);
    const hours = (c.getTime() - b.getTime()) / 3600000;
    minHours = Math.min(minHours, hours);
    maxHours = Math.max(maxHours, hours);
    if (hours > 168) late++;
    // Negative control: impose a duration on date-only terms.
    const eligible = (/** @type {Date} */ d) =>
      c.getTime() - d.getTime() >= 168 * 3600000;
    const earlier = [b, a].find(eligible);
    assert.ok(earlier);
    if (earlier !== b) shifts.push(dateLabel(c));
    const shorterOffer = [b].find(eligible);
    if (!shorterOffer) shortfalls++;
    assert.equal(earlier === a, !shorterOffer);
    for (const first of [a, b]) {
      const p = plan({
        first: dateLabel(first),
        end: dateLabel(c),
        today: localDay(first),
        desired: 2,
        gap: 7,
        allowed: days,
        available: days,
        blocked: new Set(),
      });
      assert.ok(typeof p !== "string");
      assert.equal(p.missing, 0);
      assert.equal(p.capacity, first === a ? 3 : 2);
      assert.deepEqual(p.chosen.map(key), [dateLabel(b), dateLabel(c)]);
    }
    if (zone === "America/Los_Angeles" && dateLabel(c) === "2027-03-15") {
      assert.equal(hours, 167);
      assert.equal(dateLabel(earlier), "2027-03-01");
      assert.equal(dateLabel(b), "2027-03-08");
      console.log(
        "LA example",
        b.toISOString(),
        c.toISOString(),
        hours,
        "hours",
      );
    }
  }
  const change = zone !== "America/Phoenix" && zone !== "Asia/Kathmandu";
  // Regression expectations for these six zone histories in 2027 only.
  const delta = change ? (zone === "Australia/Lord_Howe" ? 0.5 : 1) : 0;
  assert.deepEqual([minHours, maxHours], [168 - delta, 168 + delta]);
  assert.equal(shifts.length, change ? 7 : 0);
  assert.equal(shortfalls, shifts.length);
  assert.equal(late, shifts.length);
  return {
    zone,
    minHours,
    maxHours,
    earlierStart: shifts.length,
    shortfalls,
    endingDates: shifts.length ? shifts[0] + " to " + shifts.at(-1) : "none",
  };
}

const original = process.env.TZ;
try {
  console.log(process.version, "tz", process.versions.tz);
  console.table(zones.map(sweep));
} finally {
  if (original === undefined) delete process.env.TZ;
  else process.env.TZ = original;
}
