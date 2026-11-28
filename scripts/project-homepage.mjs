import { readFileSync, writeFileSync } from "node:fs";

const model = JSON.parse(readFileSync("model/homepage.json", "utf8"));
if (model.version !== "portfolio-home/v3" || typeof model.summaryIntro !== "string" ||
    !model.summaryIntro.trim() || model.summaryIntro !== model.summaryIntro.trim() ||
    /[\r\n]/.test(model.summaryIntro) || Object.keys(model).length !== 6) {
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
const singleLine = (value) => typeof value === "string" && value.trim() === value && !!value && !/[\r\n]/.test(value);
if (!singleLine(model.tagline)) throw new Error("Invalid homepage tagline");
if (!Array.isArray(model.work) || model.work.length !== 3 || new Set(model.work.map((item) => item?.id)).size !== 3 ||
    model.work.some((item) => !item || Object.keys(item).length !== 5 ||
      !["development", "platform", "appsec"].includes(item.id) ||
      ![item.tab, item.heading, item.intro].every(singleLine) ||
      !Array.isArray(item.items) || item.items.length !== 2 || !item.items.every(singleLine))) {
  throw new Error("Invalid homepage work buffers");
}
const html = readFileSync("index.html", "utf8");
const escape = (text) => text.replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
function project(input, block, content, indent) {
  const start = `<!-- foundry:${block}:start -->`;
  const end = `<!-- foundry:${block}:end -->`;
  if (input.split(start).length !== 2 || input.split(end).length !== 2 ||
      input.indexOf(start) >= input.indexOf(end)) throw new Error("Invalid marker pair: " + block);
  return input.slice(0, input.indexOf(start) + start.length) + "\n" +
    content.map((line) => indent + line).join("\n") + "\n" + indent + input.slice(input.indexOf(end));
}
const tagline = ['<p class="hero-tagline">' + escape(model.tagline) + '</p>'];
const summary = ['<p class="summary-text" id="summary-intro">' + escape(model.summaryIntro) + '</p>'];
const links = [
  '<a id="profile-blog" href="' + model.blogLink.href + '">' + escape(model.blogLink.label) + '</a>',
  ...(model.projectsLink ? ['<a href="' + model.projectsLink.href + '">' + escape(model.projectsLink.label) + '</a>'] : []),
];
const work = model.work.flatMap(({ id, tab, heading, intro, items }) => [
  `<article class="workspace-pane work-buffer" id="work-${id}" data-tab="${escape(tab)}">`,
  `  <p class="buffer-path" aria-hidden="true"><span>❯</span> ${id}.md</p>`,
  `  <h3>${escape(heading)}</h3>`,
  `  <p class="buffer-intro">${escape(intro)}</p>`,
  '  <ul>',
  ...items.map((item) => `    <li>${escape(item)}</li>`),
  '  </ul>',
  '</article>',
]);
const expected = [
  ["tagline", tagline, "        "],
  ["summary-intro", summary, "        "],
  ["work", work, "          "],
  ["profile-links", links, "      "],
].reduce((out, [name, lines, indent]) => project(out, name, lines, indent), html);
if (process.argv[2] === "--write") writeFileSync("index.html", expected);
else if (process.argv[2] !== "--check") throw new Error("Use --write or --check");
else if (expected !== html) throw new Error("Homepage projection is stale; run the projector with --write");
