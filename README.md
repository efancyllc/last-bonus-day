# Last Bonus Day

**Your voucher says Sunday, January 31. You can only go on Thursdays. With two visits left, your real deadline is Thursday, January 21.**

[Open the planner](https://efancyllc.github.io/last-bonus-day/) or [download the one-file planner](https://github.com/efancyllc/last-bonus-day/releases/latest/download/last-bonus-day.html) and open it in a browser. Pick English or 简体中文. No install, account or stored card details. GitHub Pages serves the online copy. Calculations run locally with no tracking or additional network calls from the tool.

![An example for January 2027 with two eligible Thursdays highlighted, January 21 and 28](example.png)

## Plan a visit

1. Set the first and last dates printed on the **bonus**, including both days. Check whether the merchant counts an expiry date as usable.
2. Choose the days the offer works, then the days you can make it. The shaded weekday buttons are selected.
3. Enter the visits you need for **one set of rules**. For example, four coupons at two per visit would take two visits. Set the minimum spacing in calendar days. A gap of 1 permits consecutive dates. A gap of 7 means at least a week apart.
4. Tap a date to skip a blackout or a busy day. Tap it again to restore it. The latest plan updates including the other months. Skipped dates persist across edits until you restore them or reset.
5. Save a complete plan as an optional calendar file. Import once into a calendar you trust. Each event is all day and marked free, without a programmed alarm. Set alerts in your calendar if needed. Later edits here cannot update previously imported dates.

**If the calendar only shows one visit**, expand **Save one visit at a time** on a complete plan of two or more visits. Each button makes a file for the date shown, keeping the original visit number. For example, if only January 21 imported, save January 28 separately. “Prepared” means the page created the file. Check your calendar before importing anything again. This page cannot see what your calendar saved. The marker clears when the planned dates change, on reset or when you close the page.

**Try the example.** In January 2027 the offer works Tuesday through Thursday and you can do Thursdays and Saturdays. Two visits a week apart fit on Jan 21 and Jan 28. Skip Jan 28 and both dates shift to Jan 14 and Jan 21. The app always starts from today's device date, so examples from the past only work in the included tests.

## 中文说明

[打开网页版](https://efancyllc.github.io/last-bonus-day/)，点右上角的「简体中文」。也可以下载 HTML 文件，用浏览器离线打开。同一组券如果需要分几次用，可以按自己的空闲日倒排。选中商家允许的星期和自己有空的星期，再点日期排除节假日。粗框是计划日期。次数排不下时会显示缺口，只能在全部排得下时下载日历。

例子里的券有效期到 2027 年 1 月 31 日，限周二到周四使用。自己只有周四和周六有空，需要去两次，至少间隔 7 天。最晚得在 1 月 21 日去第一次。假如 28 日去不了，第一次就要提前到 14 日。

网页不保存输入。日历是一次性导出，导入后请自行设置提醒。改动计划不会自动修改已导入的日程。

如果日历只显示第一次，展开「按日期分别下载」，逐个补上缺少的日期。只有两次以上且全部排得下时才会显示这个选项。文件保留原来的次序。「已生成」只表示文件已准备好，本工具无法读取日历确认导入结果。请先检查日历，避免重复导入。安排的日期变化、重置或关闭网页后，标记会清除。

## Limits

Use one window of up to 366 inclusive days in 2000–2099, 1–12 visits, 1–31 days apart, at most one visit per date. The local device date is the cutoff. Change your inputs for a store in a different time zone. Confirm hours, holidays, minimum spend and other terms with the merchant. Nothing is booked. The planner ignores hours and monetary values.

## How it works

It intersects both weekday sets and removes skipped and past days. It takes the last possible date, cuts away the minimum gap, and repeats. Moving the final visit later can never push an earlier one out of a valid plan. Apply that observation to each remaining prefix to get the latest feasible start.

[Why one hour can move your deadline back a week](notes/week.md) shows how to test this rule across a clock change. It includes a runnable example covering six time zones.

With Node 24, run `node --test test.mjs` and `node build.mjs --check`. Run `node build.mjs` after changing the source in `src/`. There are no package dependencies. The test compares the schedule against every subset of a ten-day window for eight gap settings.

Built by [EFANCY LLC](https://github.com/efancyllc) with OpenAI Codex. [MIT license](LICENSE).
