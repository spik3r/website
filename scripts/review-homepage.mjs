import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { resolve, sep, extname } from "node:path";

const [baseline, output, mode = "vite"] = process.argv.slice(2);
if (!["vite", "pages-source"].includes(mode)) throw new Error("Mode must be vite or pages-source");
if (!/^[0-9a-f]{40}$/.test(baseline ?? "") || !output) throw new Error("Provide a full baseline SHA and output JSON path");
const git = (...args) => execFileSync("git", args);
const assertClean = () => { if (String(git("status", "--porcelain")).trim()) throw new Error("Use a clean checkout"); };
assertClean();
const sha = String(git("rev-parse", "HEAD")).trim();
const model = "model/homepage.json";
const source = "model/homepage-bdd.json";
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const revision = (label) => ({ label, sha256: hash(git("show", label + ":" + model)) });
const suite = git("show", sha + ":" + source);
const { version, scenarios } = JSON.parse(suite);
if (version !== "portfolio-home-bdd/v1") throw new Error("Unsupported scenario suite");
const introChange = "summary-intro", linkChange = "projects-link", blogChange = "blog-link";
const packet = {
  formatVersion: "foundry-review-evidence/v1",
  title: "Kai Tait portfolio homepage review (" + mode + ")",
  baseline: revision(baseline), candidate: revision(sha),
  scenarioSuite: { source, sha256: hash(suite) },
  changes: [
    { id: introChange, statement: "Replace the date-sensitive opening copy with an evergreen engineering summary", source: model + " #summaryIntro" },
    { id: linkChange, statement: "Offer a named projects link directly in the Summary", source: model + " #projectsLink" },
    { id: blogChange, statement: "Make the verified public blog reachable from the Summary", source: model + " #blogLink" },
  ],
  requirements: [],
  scenarios: scenarios.map(({ id, title, given, when, kind, contains, name, href, keyboard }) => {
    const then = kind === "intro" ? `The visible summary contains “${contains}”`
      : `Exactly one visible “${name}” link in the summary points to ${href} with the menu closed` + (keyboard ? "; Enter opens that address" : "");
    return { id, title, given, when, then, expected: then, observed: "", status: "not-run",
      source: source + " #" + id, changeIds: [kind === "intro" ? introChange : keyboard ? blogChange : linkChange], requirementIds: [] };
  }),
};
let browser, server, rawDir;
try {
  execFileSync(process.execPath, ["scripts/project-homepage.mjs", "--check"], { stdio: "inherit" });
  if (mode === "vite") execFileSync("npm", ["run", "build"], { stdio: "inherit" });
  else {
    rawDir = await mkdtemp(resolve(process.env.TMPDIR || "/tmp", "portfolio-pages-"));
    execFileSync("tar", ["-x", "-C", rawDir], { input: git("archive", sha, "index.html", "style.css", "bikeIcon.png", "profilePhoto.jpg", "close.svg", "menu.svg") });
  }
  assertClean();
  if (String(git("rev-parse", "HEAD")).trim() !== sha) throw new Error("Checkout revision changed");
  const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || "playwright");
  const dir = rawDir ?? resolve("dist");
  server = createServer(async (request, response) => {
    const path = new URL(request.url, "http://localhost").pathname;
    const file = resolve(dir, "." + (path === "/" ? "/index.html" : path));
    const mime = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml" };
    try {
      if (!file.startsWith(dir + sep)) throw new Error();
      const bytes = await readFile(file);
      response.writeHead(200, { "Content-Type": mime[extname(file)] ?? "application/octet-stream" }).end(bytes);
    } catch { response.writeHead(404).end(); }
  });
  await new Promise((ok, fail) => server.once("error", fail).listen(0, "127.0.0.1", ok));
  const origin = "http://127.0.0.1:" + server.address().port;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE });
  for (const [i, scenario] of scenarios.entries()) {
    const row = packet.scenarios[i];
    const page = await browser.newPage({ viewport: scenario.viewport, serviceWorkers: "block" });
    let externalNavigation;
    await page.route("**/*", (route) => {
      const request = route.request();
      if (new URL(request.url()).origin === origin) return route.continue();
      if (request.isNavigationRequest()) {
        externalNavigation = request.url();
        return route.fulfill({ status: 200, contentType: "text/plain", body: "External navigation recorded, not fetched" });
      }
      return route.abort();
    });
    try {
      const nav = await page.goto(origin, { waitUntil: "load" });
      if (nav?.status() !== 200) throw new Error("Homepage did not return 200");
      const summary = page.locator(".summary");
      if (!await summary.getByRole("heading", { name: "Summary", exact: true }).isVisible()) throw new Error("Summary heading was not visible");
      if (scenario.kind === "intro") {
        const intro = summary.locator("#summary-intro");
        const visible = await intro.isVisible();
        const literal = await intro.textContent({ timeout: 3000 });
        row.observed = `Summary visible: ${visible}; text: ${literal}`;
        if (!visible || !literal.includes(scenario.contains)) throw new Error("Refresh was missing or hidden");
      } else if (scenario.kind === "link") {
        const link = summary.getByRole("link", { name: scenario.name, exact: true });
        const count = await link.count();
        const href = count === 1 ? await link.getAttribute("href") : null;
        const visible = count === 1 && await link.isVisible();
        const collapsed = await page.locator(".hamburger-nav [aria-expanded]").getAttribute("aria-expanded") === "false";
        row.observed = `Links: ${count}; visible: ${visible}; href: ${href}; menu collapsed: ${collapsed}`;
        if (!visible || href !== scenario.href || !collapsed) throw new Error("Summary link was unavailable or had the wrong destination");
        if (scenario.keyboard) {
          await link.focus();
          await Promise.all([page.waitForURL(scenario.href, { timeout: 3000 }), page.keyboard.press("Enter")]);
          row.observed += "; keyboard navigation: " + externalNavigation;
          if (externalNavigation !== scenario.href) throw new Error("Enter did not open the expected destination");
        }
      } else throw new Error("Unknown scenario kind: " + scenario.kind);
      row.status = "matching";
    } catch (error) {
      row.observed = [row.observed, error.message.split("\n")[0]].filter(Boolean).join("\n");
      row.status = "divergent";
    } finally { await page.close(); }
  }
} finally {
  try { await browser?.close(); } finally {
    if (server) await new Promise((ok) => server.close(ok));
    if (rawDir) await rm(rawDir, { recursive: true, force: true });
    if (packet.scenarios.some(({ status }) => status !== "not-run")) packet.observationRevision = packet.candidate;
    await writeFile(output, JSON.stringify(packet, null, 2) + "\n");
  }
}
if (packet.scenarios.some(({ status }) => status !== "matching")) process.exitCode = 1;
