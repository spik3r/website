import { readFileSync, writeFileSync } from "node:fs";

const model = JSON.parse(readFileSync("model/homepage.json", "utf8"));
if (model.version !== "portfolio-home/v1" || typeof model.summaryIntro !== "string" ||
    !model.summaryIntro.trim() || model.summaryIntro !== model.summaryIntro.trim() ||
    /[\r\n]/.test(model.summaryIntro) || Object.keys(model).length !== 4) {
  throw new Error("Invalid homepage summary model");
}
if (model.projectsLink !== null &&
    (typeof model.projectsLink?.label !== "string" || !model.projectsLink.label.trim() ||
     !/^https:\/\/github\.com\/[a-zA-Z0-9-]+$/.test(model.projectsLink.href))) {
  throw new Error("Invalid homepage projects link");
}
if (typeof model.blogLink?.label !== "string" || !model.blogLink.label.trim() ||
    !/^https:\/\/(?:spik3r\.github\.io|blog\.kaitait\.com)\/(?:[A-Za-z0-9._~/-]*\/)?$/.test(model.blogLink.href)) {
  throw new Error("Invalid homepage blog link");
}
const html = readFileSync("index.html", "utf8");
const start = "<!-- foundry:summary-intro:start -->";
const end = "<!-- foundry:summary-intro:end -->";
if (html.split(start).length !== 2 || html.split(end).length !== 2 ||
    html.indexOf(start) >= html.indexOf(end)) throw new Error("Exactly one ordered marker pair is required");
const escape = (text) => text.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const expected = html.slice(0, html.indexOf(start) + start.length) +
  '\n        <p class="summary-text" id="summary-intro">' + escape(model.summaryIntro) + '</p>\n        ' +
  (model.projectsLink ? '<p class="summary-text"><a class="summary-projects" href="' +
    model.projectsLink.href + '">' + escape(model.projectsLink.label) + "</a></p>\n        " : "") +
  '<p class="summary-text"><a class="summary-projects" id="summary-blog" href="' + model.blogLink.href +
  '">' + escape(model.blogLink.label) + "</a></p>\n        " + html.slice(html.indexOf(end));
if (process.argv[2] === "--write") writeFileSync("index.html", expected);
else if (process.argv[2] !== "--check") throw new Error("Use --write or --check");
else if (expected !== html) throw new Error("Homepage projection is stale; run the projector with --write");
