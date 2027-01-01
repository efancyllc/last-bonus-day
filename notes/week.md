# How one missing hour can move a coupon deadline back a week

A restaurant lets you use two coupons on separate visits, at least seven calendar days apart. You can go only on Mondays. Both coupons expire Monday, March 15, 2027, and the restaurant accepts them that day.

In Los Angeles, when do you need to go first?

| Offer opens | Comparing calendar dates | Requiring 168 hours between local midnights |
| --- | --- | --- |
| March 1 | March 8, then March 15 | March 1, then March 15 |
| March 8 | March 8, then March 15 | Only one visit fits |

The first row is easy to miss in a test. Both implementations fit two visits, respect the expiry date and return two Mondays. A test that checks only the number of visits passes. **Check the first date too.**

## Reproduce the missing hour

In a fresh Node 24 process, run this snippet.

```js
process.env.TZ = "America/Los_Angeles";
const a = new Date(2027, 2, 8);
const b = new Date(2027, 2, 15);
console.log(a.toISOString(), b.toISOString());
console.log((b - a) / 3_600_000);
```

```text
2027-03-08T08:00:00.000Z 2027-03-15T07:00:00.000Z
167
```

March is month 2 in this constructor. Both dates start at midnight in Los Angeles. On [March 14 the clocks move forward](https://www.timeanddate.com/time/change/usa/los-angeles?year=2027). Monday morning arrives an hour sooner than a duration check expects. Reject March 8 and the previous eligible date is a whole week earlier.

## A test that can catch both failures

[Run the experiment](week.mjs) from the root of this repository with Node 24. It has no dependencies.

```sh
node notes/week.mjs
```

For each possible expiry date in 2027, the customer can visit only on that weekday. Each run fixes the final visit on the expiry date and tries two opening dates, fourteen and seven days before expiry. Early January cases deliberately reach into December 2026.

The script constructs the expected pair directly from the local calendar. It calls [the planner](../src/days.mjs) for both opening dates and checks the exact pair and capacity. A second calculation deliberately applies the 168-hour cutoff. The following results use Node 24.15.0 and time zone data 2026a.

| Zone | Hours, min to max | Earlier starts in 365 long offers | False shortfalls in 365 short offers |
| --- | ---: | ---: | ---: |
| Los Angeles | 167–169 | 7 | 7 |
| Phoenix | 168 | 0 | 0 |
| Kathmandu | 168 | 0 | 0 |
| Lord Howe | 167.5–168.5 | 7 | 7 |
| Berlin | 167–169 | 7 | 7 |
| Auckland | 167–169 | 7 | 7 |

Why seven? For a clock advance between two midnights, seven consecutive expiry dates have a preceding week that crosses the change. In LA those dates are March 15–21. Even Lord Howe’s half-hour change is enough to reject the preceding visit. When clocks go back, the interval grows and still passes a minimum-hours check.

These are deliberately chosen schedules. They say nothing about how often real shoppers encounter this. The script checks that each constructed local time is midnight. An adjustment to 1 a.m., for example, would stop the run. The experiment does not cover skipped dates.

## Choose the unit before writing the check

For this date-only offer, the planner assigns each validated year, month and day an integer in its supported years, 2000–2099. For example, the two JavaScript dates above can be labeled like this.

```js
function dayNumber(d) {
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000;
}
console.log(dayNumber(b) - dayNumber(a)); // 7
```

UTC here supplies evenly spaced labels. The local getters retain the customer's calendar date. The planner works backward from the last eligible label and accepts the next one at least seven labels earlier.

A different contract can make the duration check correct. If the restaurant says “wait 168 hours after each redemption,” you need the actual redemption times. A date-only planner cannot settle that question. Ask which rule applies before promising the second visit.

[Try Last Bonus Day](https://efancyllc.github.io/last-bonus-day/) · [Source and limits](../README.md)

EFANCY LLC. Written and tested with OpenAI Codex using a fictional offer.
