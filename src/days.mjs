// UTC day numbers are labels for calendar dates. No elapsed local hours.
const DAY = 86400000;
/** @param {number} n */
export function key(n) {
  return new Date(n * DAY).toISOString().slice(0, 10);
}
/** @param {string} s */
export function numberOf(s) {
  if (!/^20\d\d-\d\d-\d\d$/.test(s)) return NaN;
  const n = Date.parse(s + "T00:00:00Z") / DAY;
  return Number.isInteger(n) && key(n) === s ? n : NaN;
}
/** @param {Date} instant */
export function localDay(instant) {
  return (
    Date.UTC(instant.getFullYear(), instant.getMonth(), instant.getDate()) / DAY
  );
}
/** @param {number} day */
export function weekday(day) {
  return (day + 4) % 7;
}

/**
 * At each step use the latest remaining date. Substituting it for the
 * last date of any valid plan never disqualifies an earlier visit.
 * Repeating this on the remaining prefix maximizes each date from the end.
 * @param {number[]} days unique candidates in ascending order
 * @param {number} gap minimum number of calendar days between dates
 */
export function backward(days, gap) {
  if (!Number.isInteger(gap) || gap < 1 || gap > 31) throw RangeError("gap");
  const out = [];
  let limit = Infinity;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i] <= limit) {
      out.push(days[i]);
      limit = days[i] - gap;
    }
  }
  return out.reverse();
}

/**
 * @typedef {{first:string, end:string, today:number, desired:number, gap:number,
 * allowed:Set<number>, available:Set<number>, blocked:Set<number>}} Options
 * @typedef {{first:number, end:number, today:number, candidates:number[],
 * capacity:number, missing:number, chosen:number[], desired:number, gap:number}} Schedule
 * @param {Options} options
 * @returns {Schedule | 'date' | 'order' | 'length' | 'visits' | 'gap' | 'expired' | 'days' | 'overlap'}
 */
export function plan(options) {
  const { today, desired, gap, allowed, available, blocked } = options;
  const first = numberOf(options.first),
    end = numberOf(options.end);
  if (![first, end, today].every(Number.isInteger)) return "date";
  if (end < first) return "order";
  if (end - first >= 366) return "length";
  if (!Number.isInteger(desired) || desired < 1 || desired > 12)
    return "visits";
  if (!Number.isInteger(gap) || gap < 1 || gap > 31) return "gap";
  if (end < today) return "expired";
  if (!allowed.size || !available.size) return "days";
  if (![0, 1, 2, 3, 4, 5, 6].some((d) => allowed.has(d) && available.has(d)))
    return "overlap";
  const candidates = [];
  for (let n = Math.max(first, today); n <= end; n++) {
    if (allowed.has(weekday(n)) && available.has(weekday(n)) && !blocked.has(n))
      candidates.push(n);
  }
  const dates = backward(candidates, gap);
  return {
    first,
    end,
    today,
    candidates,
    capacity: dates.length,
    missing: Math.max(0, desired - dates.length),
    chosen: dates.slice(-desired),
    desired,
    gap,
  };
}

/** @param {Schedule} result @param {boolean} zh @param {Date} now @param {string} id
 * @param {number} [visit] Zero-based visit in the complete schedule. */
export function calendar(result, zh, now, id, visit) {
  if (
    (visit !== undefined &&
      (!Number.isInteger(visit) ||
        visit < 0 ||
        visit >= result.chosen.length)) ||
    result.missing ||
    !result.chosen.length ||
    result.chosen.length !== result.desired ||
    result.chosen[0] < localDay(now) ||
    !/^[A-Fa-f0-9]{32}$/.test(id)
  )
    throw Error("incomplete");
  const out = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "CALSCALE:GREGORIAN",
    "PRODID:-//EFANCY//Last Bonus Day//EN",
  ];
  const created = now.toISOString().split(".")[0].replace(/[-:]/g, "") + "Z";
  for (const [i, n] of result.chosen.entries()) {
    if (visit !== undefined && visit !== i) continue;
    const title = zh ? "使用餐厅优惠券" : "Use restaurant bonus";
    out.push(
      "BEGIN:VEVENT",
      "UID:" + id + "-" + i + "@last-bonus-day.invalid",
      "DTSTAMP:" + created,
      "DTSTART;VALUE=DATE:" + key(n).replaceAll("-", ""),
      "DTEND;VALUE=DATE:" + key(n + 1).replaceAll("-", ""),
      "SUMMARY:" + title + " (" + (i + 1) + "/" + result.desired + ")",
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    );
  }
  return [...out, "END:VCALENDAR", ""].join("\r\n");
}
