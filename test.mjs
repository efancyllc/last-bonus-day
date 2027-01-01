import test from "node:test";
import assert from "node:assert/strict";
import {
  backward,
  calendar,
  numberOf,
  key,
  plan,
  weekday,
  localDay,
} from "./src/days.mjs";

const all = new Set([0, 1, 2, 3, 4, 5, 6]);
const example = {
  first: "2027-01-01",
  end: "2027-01-31",
  today: numberOf("2026-12-31"),
  desired: 2,
  gap: 7,
  allowed: new Set([2, 3, 4]),
  available: new Set([4, 6]),
  blocked: new Set(),
};
const pick = (p = {}) => plan({ ...example, ...p });
test("last printed day vs last practical start", () => {
  const r = pick();
  assert.equal(r.capacity, 4);
  assert.equal(r.missing, 0);
  assert.equal(pick({ desired: 6 }).missing, 2);
  assert.deepEqual(r.chosen.map(key), ["2027-01-21", "2027-01-28"]);
  const skip = pick({ blocked: new Set([numberOf("2027-01-28")]) });
  assert.deepEqual(skip.chosen.map(key), ["2027-01-14", "2027-01-21"]);
  assert.equal(pick({ today: numberOf("2027-01-22") }).capacity, 1);
  assert.equal(pick({ today: numberOf("2027-01-29") }).capacity, 0);
  assert.equal(pick({ today: numberOf("2027-02-01") }), "expired");
  assert.equal(pick({ available: new Set([0, 6]) }), "overlap");
  assert.equal(pick({ allowed: new Set() }), "days");
  assert.equal(pick({ desired: 1, gap: 1 }).chosen.map(key)[0], "2027-01-28");
});
test("bounds, inclusive edges and leap years", () => {
  for (const t of [
    "2026-02-29",
    "2027-01-00",
    "2027-04-31",
    "2027-010-1",
    "2027-01-01T00:00:00Z",
    "2100-01-01",
    "",
  ])
    assert.equal(pick({ first: t }), "date");
  for (const desired of [0, 1.01, 13, NaN, Infinity])
    assert.equal(pick({ desired }), "visits");
  for (const gap of [0, 1.01, 32, NaN, Infinity])
    assert.equal(pick({ gap }), "gap");
  assert.equal(pick({ end: "2026-12-31" }), "order");
  const y = {
    first: "2028-01-01",
    end: "2028-12-31",
    allowed: all,
    available: all,
    gap: 1,
  };
  assert.equal(pick(y).capacity, 366);
  assert.equal(pick({ ...y, end: "2029-01-01" }), "length");
  assert.equal(weekday(numberOf("2028-02-29")), 2);
  assert.equal(
    pick({ ...y, first: y.end, today: numberOf(y.end) }).capacity,
    1,
  );
  assert.equal(
    pick({ ...y, first: y.end, blocked: new Set([numberOf(y.end)]) }).capacity,
    0,
  );
});
test("device date and calendar day difference", () => {
  for (const [m, d] of [
    [2, 14],
    [10, 7],
    [11, 31],
    [0, 1],
  ])
    for (const h of [0, 12, 23]) {
      assert.equal(
        key(localDay(new Date(2027, m, d, h))),
        key(Date.UTC(2027, m, d) / 86400000),
      );
    }
  const spring = pick({
    first: "2027-03-13",
    end: "2027-03-15",
    available: all,
    allowed: all,
    gap: 2,
  });
  assert.deepEqual(spring.chosen.map(key), ["2027-03-13", "2027-03-15"]);
});
test("every subset of ten days vs exhaustive independent valid schedules", () => {
  // Enumerate assignments of absent, available or used to each day.
  for (const gap of [1, 2, 3, 4, 5, 7, 10, 31]) {
    for (let mask = 0; mask < 1024; mask++) {
      const selected = (x) =>
        Array.from({ length: 10 }, (_, n) => n).filter((n) => x & (1 << n));
      const answer = backward(selected(mask), gap);
      let cap = 0;
      for (let set = mask; set > 0; set = (set - 1) & mask) {
        const days = selected(set);
        if (days.some((v, i) => i && v - days[i - 1] < gap)) continue;
        cap = Math.max(cap, days.length);
        const tail = answer.slice(-days.length);
        assert.ok(days.every((v, i) => tail[i] >= v));
      }
      assert.equal(answer.length, cap);
      assert.ok(
        answer.every(
          (v, i) => mask & (1 << v) && (!i || v - answer[i - 1] >= gap),
        ),
      );
    }
  }
});
test("calendar is complete, date only, CRLF, two unique identifiers and short lines", () => {
  const time = new Date("2026-12-31T14:04:05.321Z"),
    id = "2".repeat(32);
  for (const zh of [true, false]) {
    const raw = calendar(pick(), zh, time, id);
    const rows = raw.split("\r\n");
    assert.equal(rows.at(-1), "");
    assert.ok(
      rows.every((s) => Buffer.byteLength(s) <= 75 && !/[\r\n]/.test(s)),
    );
    assert.equal(
      rows.filter((s) => s === "DTSTAMP:20261231T140405Z").length,
      2,
    );
    assert.equal(new Set(rows.filter((s) => s.startsWith("UID:"))).size, 2);
    assert.ok(rows.includes("DTSTART;VALUE=DATE:20270121"));
    assert.ok(rows.includes("DTSTART;VALUE=DATE:20270128"));
    assert.ok(rows.includes("DTEND;VALUE=DATE:20270129"));
    assert.equal(raw.includes("使用餐厅优惠券"), zh);
  }
  assert.throws(() =>
    calendar(pick(), false, new Date("2027-01-23T12:00:00Z"), id),
  );
  assert.throws(() => calendar(pick({ desired: 5 }), false, time, id));
  assert.throws(() => calendar(pick(), false, time, id + "\n"));
});
test("a single visit preserves its date, event number, length and UID", () => {
  const id = "a".repeat(32);
  const now = new Date("2026-12-31T16:00:00Z");
  for (const zh of [false, true]) {
    for (const result of [
      pick(),
      pick({ first: "2028-02-22", end: "2028-02-29", available: all }),
      pick({
        first: "2027-12-20",
        end: "2027-12-31",
        desired: 12,
        gap: 1,
        available: all,
        allowed: all,
      }),
    ]) {
      const blocks = (raw) => raw.match(/BEGIN:VEVENT[\s\S]*?END:VEVENT/g);
      const together = blocks(calendar(result, zh, now, id));
      assert.equal(together.length, result.desired);
      result.chosen.forEach((day, i) => {
        const raw = calendar(result, zh, now, id, i);
        assert.deepEqual(blocks(raw), [together[i]]);
        assert.ok(
          raw.includes("DTSTART;VALUE=DATE:" + key(day).replaceAll("-", "")),
        );
        assert.ok(
          raw.includes("DTEND;VALUE=DATE:" + key(day + 1).replaceAll("-", "")),
        );
        assert.ok(raw.includes("(" + (i + 1) + "/" + result.desired + ")"));
        assert.ok(raw.endsWith("END:VCALENDAR\r\n"));
      });
    }
  }
  const single = pick({ desired: 1 });
  assert.equal(
    calendar(single, true, now, id),
    calendar(single, true, now, id, 0),
  );
  for (const i of [-1, 2, 0.5, NaN, null, false, "1", []])
    assert.throws(() => calendar(pick(), false, now, id, i));
  assert.throws(() => calendar(pick({ desired: 5 }), false, now, id, 1));
  assert.throws(() =>
    calendar(pick(), false, new Date("2027-01-25T16:00:00Z"), id, 1),
  );
});
