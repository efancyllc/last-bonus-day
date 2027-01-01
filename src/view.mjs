import { key, localDay, plan, calendar, weekday } from "./days.mjs";

const labels = {
  small: ["Restaurant bonuses", "餐厅优惠券"],
  head: ["How late can you start?", "最迟哪天得去吃？"],
  intro: [
    "Enter one offer's dates. Work back from the deadline to fit the visits you actually have time for.",
    "填入同一种优惠券的有效期，按你能去的时间，倒推出用完所有次数的最晚安排。",
  ],
  terms: ["Your window", "使用条件"],
  reset: ["Reset", "重置"],
  start: ["First valid day", "开始日期"],
  end: ["Last valid day", "截止日期"],
  rules: ["Days the offer works", "商家允许使用的日子"],
  mine: ["Days you can go", "你有空的日子"],
  num: ["Visits needed", "需要去几次"],
  gapLabel: ["Days apart (min.)", "至少间隔几天"],
  hint: [
    "Count separate visits after any per-table limit. Use 1 for consecutive days or 7 for at least a week apart.",
    "按每桌限用数量算出要去几次。填 1 可以连续两天去，填 7 表示至少间隔一周。",
  ],
  cap: ["Both dates included · up to 366 days", "包含首尾两天，最多 366 天"],
  privacy: [
    "Works offline. Nothing is saved when you close this page.",
    "可以离线使用。关闭页面后，本工具不保留记录。",
  ],
  legend: [
    "Outlined dates are the plan. Tap a date button to skip a holiday or a busy day. Tap again to bring it back.",
    "粗框日期是建议安排。点击日期按钮可排除节假日或忙碌的日子，再点一次恢复。",
  ],
  clear: ["Restore all", "恢复全部日期"],
  save: ["Save plan to calendar (.ics)", "下载日历文件 (.ics)"],
  single: ["Save one visit at a time", "按日期分别下载"],
  singleTip: [
    "If your calendar shows only the first visit, save each missing date below. Check for duplicates first. Prepared files still need to be imported.",
    "若日历只显示第一次，请先核对已有日程，再逐个下载缺少的日期。文件生成后还需导入。",
  ],
  calTip: [
    "Import once. All-day entries only, no alerts. Choose a calendar you trust and check the offer before going.",
    "日历文件只需导入一次。生成全天日程，不含提醒。请选好日历，出发前核对门店条款。",
  ],
  date: [
    "Choose two valid dates in 2000–2099.",
    "请填写两个有效日期，年份限 2000 至 2099。",
  ],
  length: ["Use a window of 366 days or fewer.", "有效期不能超过 366 天。"],
  order: [
    "The last date must be on or after the first.",
    "截止日期不能早于开始日期。",
  ],
  expired: [
    "The last day is in the past on this device.",
    "按设备时间，截止日期已过。",
  ],
  days: [
    "Select at least one weekday in each row.",
    "请在两行里各选至少一天。",
  ],
  overlap: [
    "The two sets of weekdays have no day in common.",
    "商家允许的日子与你有空的日子没有重合。",
  ],
  visits: [
    "Enter a whole number of visits from 1 to 12.",
    "次数须为 1 到 12 的整数。",
  ],
  gap: [
    "Set the minimum gap to 1–31 whole days.",
    "间隔须为 1 至 31 的整数天。",
  ],
};
let zh = false;
/** @param {string} en @param {string} cn */
const tr = (en, cn) => (zh ? cn : en);
/** @param {keyof typeof labels} name */
const label = (name) => labels[name][zh ? 1 : 0];
/** @param {string} id */
const el = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
/** @param {string} id */
const field = (id) => /** @type {HTMLInputElement} */ (el(id));
/** @param {string} id */
const button = (id) => /** @type {HTMLButtonElement} */ (el(id));
/** @param {string} id @param {string} text */
function show(id, text) {
  if (el(id).textContent !== text) el(id).textContent = text;
}
/** @param {number} n @param {Intl.DateTimeFormatOptions} opts */
function stamp(n, opts) {
  return new Intl.DateTimeFormat(tr("en-US", "zh-CN"), {
    ...opts,
    timeZone: "UTC",
  }).format(n * 86400000);
}
/** @param {number} n */
function monthId(n) {
  const d = new Date(n * 86400000);
  return d.getUTCFullYear() * 12 + d.getUTCMonth();
}
/** @param {number} i */
function monthStart(i) {
  return Date.UTC(Math.floor(i / 12), i % 12, 1) / 86400000;
}
const rules = new Set([0, 1, 2, 3, 4]);
const mine = new Set([4, 6]);
/** @type {Set<number>} */
const skipped = new Set();
let month = -1;
let observed = localDay(new Date());
/** @param {Set<number>} set @param {number} n */
function flip(set, n) {
  if (set.has(n)) set.delete(n);
  else set.add(n);
}
function translate() {
  document.documentElement.lang = tr("en", "zh-Hans");
  show("language", tr("简体中文", "English"));
  el("language").lang = tr("zh-Hans", "en");
  for (const node of document.querySelectorAll("[data-i]")) {
    node.textContent = label(
      /** @type {keyof typeof labels} */ (node.getAttribute("data-i")),
    );
  }
  el("output").setAttribute("aria-label", tr("Your plan", "日期安排"));
  el("prev").setAttribute("aria-label", tr("Previous month", "上个月"));
  el("next").setAttribute("aria-label", tr("Next month", "下个月"));
  for (const id of ["rules", "mine", "names"]) {
    const group = el(id);
    group.replaceChildren();
    for (let i = 0; i < 7; i++) {
      const short = stamp(i + 3, { weekday: "short" });
      if (id === "names") {
        const s = document.createElement("span");
        s.textContent = short;
        group.append(s);
        continue;
      }
      const set = id === "rules" ? rules : mine,
        b = document.createElement("button");
      b.type = "button";
      b.textContent = short;
      b.title = stamp(i + 3, { weekday: "long" });
      b.setAttribute("aria-pressed", String(set.has(i)));
      b.onclick = () => {
        flip(set, i);
        b.setAttribute("aria-pressed", String(set.has(i)));
        render();
      };
      group.append(b);
    }
  }
}
function options() {
  return {
    first: field("first").value,
    end: field("end").value,
    today: localDay(new Date()),
    desired: field("visits").valueAsNumber,
    gap: field("gap").valueAsNumber,
    allowed: rules,
    available: mine,
    blocked: skipped,
  };
}
/** @param {import('./days.mjs').Schedule} schedule */
function paint(schedule) {
  const { first, end, today, chosen, candidates } = schedule;
  const begin = Math.max(first, today),
    last = monthId(end),
    low = monthId(begin);
  if (month < low || month > last)
    month = chosen.length ? monthId(chosen[0]) : last;
  const name = stamp(monthStart(month), { month: "long", year: "numeric" });
  show("month", name);
  const box = el("grid");
  box.setAttribute("aria-label", name);
  button("prev").disabled = month <= low;
  button("next").disabled = month >= last;
  box.replaceChildren();
  for (let n = monthStart(month); n < monthStart(month + 1); n++) {
    const on = chosen.includes(n);
    const denied = skipped.has(n);
    const active =
      n >= begin && n <= end && rules.has(weekday(n)) && mine.has(weekday(n));
    const tile = document.createElement(active ? "button" : "span");
    tile.textContent = String(new Date(n * 86400000).getUTCDate());
    if (n === monthStart(month))
      tile.style.gridColumnStart = String(weekday(n) + 1);
    if (tile instanceof HTMLButtonElement) {
      tile.type = "button";
      tile.id = "day" + n;
      tile.setAttribute("aria-pressed", String(denied));
      tile.setAttribute(
        "aria-label",
        tr("Skip ", "排除") +
          stamp(n, { month: "long", day: "numeric", weekday: "long" }) +
          (on ? tr(", planned", "，计划中") : ""),
      );
      if (on) tile.className = "chosen";
      tile.onclick = () => {
        flip(skipped, n);
        render();
        document.getElementById(tile.id)?.focus({ preventScroll: true });
      };
    } else tile.setAttribute("aria-hidden", "true");
    box.append(tile);
  }
  const excluded = Array.from(skipped).filter(
    (n) =>
      n >= begin && n <= end && rules.has(weekday(n)) && mine.has(weekday(n)),
  ).length;
  const total = candidates.length;
  show(
    "skipCount",
    tr(
      total + " available · " + excluded + " skipped",
      "可选 " + total + " 天 · 排除 " + excluded + " 天",
    ),
  );
  if (skipped.size > excluded)
    el("skipCount").append(
      tr(
        " · " + (skipped.size - excluded) + " outside current choices",
        " · 另有 " + (skipped.size - excluded) + " 天不在当前范围",
      ),
    );
  button("clear").disabled = skipped.size === 0;
}
// Keep event identifiers consistent between the two export modes for this plan.
let displayed = "";
let exportId = "";
/** @type {Set<number>} */
const prepared = new Set();
/** @param {number} index */
function saveLabel(index) {
  return prepared.has(index)
    ? tr("Prepared · save again", "已生成 · 再下载")
    : tr("Save .ics", "下载 .ics");
}
/** @param {number[]} dates */
function offerFiles(dates) {
  displayed = dates.join(",");
  const group = el("files");
  const section = /** @type {HTMLDetailsElement} */ (el("split"));
  const focused = group.contains(document.activeElement);
  group.replaceChildren();
  section.hidden = dates.length < 2;
  if (section.hidden) {
    section.open = false;
    if (focused) el("reset").focus();
    return;
  }
  const captured = displayed;
  dates.forEach((n, i) => {
    const btn = document.createElement("button");
    const format = document.createElement("span");
    btn.type = "button";
    const date = stamp(n, {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    });
    format.textContent = saveLabel(i);
    btn.append(date, format);
    btn.onclick = () => {
      if (btn.isConnected && captured === displayed) savePlan(i);
    };
    group.append(btn);
  });
  if (focused) section.querySelector("summary")?.focus();
}
function render() {
  const o = options();
  observed = o.today;
  const p = plan(o);
  const ticket = /** @type {HTMLElement} */ (document.querySelector(".ticket"));
  show(
    "today",
    tr(
      "Defaults are an example. Counting from today, ",
      "默认值仅作示例。从设备当前日期 ",
    ) +
      key(o.today) +
      tr(
        ". Check local hours and any blackout dates.",
        " 起计算。请核对当地营业时间和不可用日期。",
      ),
  );
  const dates = typeof p === "string" || p.missing ? [] : p.chosen;
  if (displayed !== dates.join(",")) {
    exportId = "";
    prepared.clear();
  }
  offerFiles(dates);
  show("downloadStatus", "");
  ticket.className = "ticket";
  el("paper").hidden = typeof p === "string";
  el("list").replaceChildren();
  if (typeof p === "string") {
    ticket.classList.add("error");
    show("flag", tr("No plan", "暂时无法安排"));
    show("latest", tr("Check the dates & days", "请核对设置"));
    show("detail", label(p));
    el("grid").replaceChildren();
    return;
  }
  const miss = p.missing,
    fit = miss === 0;
  const first = p.chosen[0],
    last = p.chosen.at(-1);
  const fmt = /** @param {number} n */ (n) =>
    stamp(n, { weekday: "short", day: "numeric", month: "short" });
  if (fit && last !== undefined) {
    const early = p.end - last;
    show(
      "flag",
      p.desired === 1
        ? tr("Last chance", "最后机会")
        : tr("Start no later than", "最迟开始日期"),
    );
    show("latest", fmt(first));
    show(
      "detail",
      tr(
        "Last visit on " + key(last) + ". ",
        "最后一次安排在 " + key(last) + "。",
      ) +
        (early
          ? tr(
              early + (early === 1 ? " day" : " days") + " before expiry.",
              "比截止日早 " + early + " 天。",
            )
          : tr("That’s the expiry date.", "当天就是截止日。")),
    );
  } else {
    ticket.classList.add("short");
    show("flag", tr("Too few dates", "日期不足"));
    show(
      "latest",
      tr(
        p.capacity + " of " + p.desired + " fit",
        "只能安排 " + p.capacity + " / " + p.desired + " 次",
      ),
    );
    show(
      "detail",
      tr(
        "Short by " +
          miss +
          (miss === 1 ? " visit." : " visits.") +
          " Check skipped days and spacing.",
        "还差 " + miss + " 次。请核对排除的日期和间隔。",
      ),
    );
  }
  for (const n of p.chosen) {
    const chip = document.createElement("span");
    chip.textContent = stamp(n, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    el("list").append(chip);
  }
  el("list").hidden = !p.chosen.length;
  el("save").hidden = el("calendarTip").hidden = !fit;
  paint(p);
}
function reset() {
  const today = localDay(new Date());
  field("first").value = key(today);
  field("end").value = key(today + 35);
  field("visits").value = "2";
  field("gap").value = "7";
  skipped.clear();
  prepared.clear();
  exportId = "";
  el("split").removeAttribute("open");
  rules.clear();
  mine.clear();
  for (const n of [0, 1, 2, 3, 4]) rules.add(n);
  for (const n of [4, 6]) mine.add(n);
  month = -1;
  translate();
  render();
}
el("language").onclick = () => {
  zh = !zh;
  translate();
  render();
};
el("reset").onclick = reset;
el("clear").onclick = () => {
  skipped.clear();
  render();
};
el("prev").onclick = () => {
  month--;
  render();
  if (button("prev").disabled) button("next").focus({ preventScroll: true });
};
el("next").onclick = () => {
  month++;
  render();
  if (button("next").disabled) button("prev").focus({ preventScroll: true });
};
for (const id of ["first", "end", "gap", "visits"])
  field(id).oninput = () => {
    month = -1;
    render();
  };
el("save").onclick = () => savePlan();
/** @param {number} [visit] */
function savePlan(visit) {
  const o = options();
  if (o.today !== observed) {
    render();
    show(
      "downloadStatus",
      tr(
        "The date changed. Review the plan and try again.",
        "日期已变，请重新核对安排。",
      ),
    );
    return;
  }
  const p = plan(o);
  if (typeof p === "string" || p.missing || p.chosen.join(",") !== displayed) {
    render();
    show(
      "downloadStatus",
      tr(
        "Your plan changed. Review the new dates before saving.",
        "安排已变，请核对新日期后再下载。",
      ),
    );
    return;
  }
  try {
    exportId ||= Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) =>
      x.toString(16).padStart(2, "0"),
    ).join("");
    const data = calendar(p, zh, new Date(), exportId, visit);
    const date = visit === undefined ? "" : key(p.chosen[visit]);
    const url = URL.createObjectURL(
      new Blob([data], { type: "text/calendar;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = date
      ? "last-bonus-day-" + date + ".ics"
      : "last-bonus-day.ics";
    document.body.append(link);
    link.click();
    link.remove();
    if (visit !== undefined) {
      prepared.add(visit);
      const badge = el("files").children[visit]?.querySelector("span");
      if (badge) badge.textContent = saveLabel(visit);
    }
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    show(
      "downloadStatus",
      date
        ? tr(
            "File prepared for " + date + ". Import this date once.",
            date + " 的日历文件已生成。该日期只需导入一次。",
          )
        : tr(
            "Calendar file prepared. Check each date after importing.",
            "日历文件已生成，导入后请核对每一个日期。",
          ),
    );
  } catch {
    show(
      "downloadStatus",
      tr(
        "Unable to create a file here. Copy the dates above.",
        "未能生成文件，请手动记录上方日期。",
      ),
    );
  }
}
function refresh() {
  if (localDay(new Date()) !== observed) render();
}
window.addEventListener("focus", refresh);
document.addEventListener("visibilitychange", refresh);
setInterval(refresh, 30000);
reset();
el("workspace").hidden = false;
