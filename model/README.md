# Portfolio homepage model and independent review

The model owns only the opening copy, projects link and blog link in the existing Summary.
The projector updates that marked block without changing the site layout.

```sh
node scripts/project-homepage.mjs --write
node scripts/project-homepage.mjs --check
```

For browser acceptance, start with a clean checkout and the site's locked
dependencies installed. Supply Playwright (either in local resolution or as an
absolute module entry point via `PLAYWRIGHT_MODULE`), and install its Chromium
or provide `CHROMIUM_EXECUTABLE`.

```sh
node scripts/review-homepage.mjs <baseline-model-commit-sha> /tmp/portfolio-review.json
(cd /path/to/clanker-foundry/modeling/lifecycle &&
  go run ./cmd/foundryreview /tmp/portfolio-review.json > /tmp/portfolio-review.html)
```

Repeat with a final `pages-source` argument and a different output path to
serve exact Git-tracked homepage files (matching the current Pages source
behaviour) instead of the Vite build. The previous source used a bare CSS
path that failed the locked Vite build; the candidate uses a relative path.

The runner serves the built homepage on loopback, blocks external requests, and
compares desktop/mobile observations with literals in the independently authored
BDD suite. It checks the links' visible presence and destinations, including Enter activation for the Blog link, not
GitHub availability. No login, DNS check, production traffic or deployment is
part of this test. Evidence identifies the exact commit and model and suite bytes.

Negative control: in a disposable checkout add
`.summary-projects { display: none !important; }` to the stylesheet, commit
locally, and rerun. The projection check succeeds and desktop copy still
matches, but the mobile scenario diverges. Do not publish the fault commit.
