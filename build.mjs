import { readFileSync, writeFileSync } from "node:fs";
const read = (f) =>
  readFileSync(new URL("src/" + f, import.meta.url), "utf8")
    .replaceAll("\r\n", "\n")
    .trim();
const license = readFileSync(new URL("LICENSE", import.meta.url), "utf8")
  .replaceAll("\r\n", "\n")
  .trim();
const engine = read("days.mjs").replace(/^export /gm, "");
const view = read("view.mjs").replace(
  /^import [^;]+?from "\.\/days\.mjs";?$/m,
  "",
);
const script = '"use strict";\n{\n' + engine + "\n" + view + "\n}";
const css = read("paper.css");
if (/<\/(style|script)|^import |^export /im.test(script + css))
  throw Error("unexpected source");
const out =
  read("layout.html")
    .replace(
      '<html lang="en">',
      () => '<html lang="en">\n<!--\n' + license + "\n-->",
    )
    .replace("/*SCRIPT*/", () => script)
    .replace("/*STYLE*/", () => css) + "\n";
const target = new URL("last-bonus-day.html", import.meta.url);
if (process.argv.includes("--check")) {
  if (readFileSync(target, "utf8") !== out)
    throw Error("rebuild last-bonus-day.html");
} else writeFileSync(target, out);
