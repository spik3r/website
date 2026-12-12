# Kai Tait portfolio

The site is static and can be served from the root of GitHub Pages with no build
step. The home page is at `/`; the original design is archived at `/legacy/`
with its own files and visible links back. The archived copy is not regenerated.

## Work on the homepage

The opening summary, projects link and blog link are owned by
`model/homepage.json`. Edit that model rather than the marked block in
`index.html`, then run:

```sh
node scripts/project-homepage.mjs --write
node scripts/project-homepage.mjs --check
```

The home page offers Studio, Tokyo Night and San Marino under **Palette**.
The native radio group works with Tab and arrow keys without JavaScript.
It resets to Studio on reload and older browsers retain the Studio fallback.
Tokyo Night is inspired by the [Tokyo Night palette](https://github.com/folke/tokyonight.nvim).
San Marino is inspired by Kai’s workspace colours. Neither uses remote fonts,
stylesheets or scripts. The preserved legacy design retains its original font
and icon links.

## Preview both output modes

Start from a clean, committed checkout with the baseline below in Git history.

**Both modes** use Node.js, the Playwright JavaScript package and a compatible
local Chromium. Replace these example paths with the module entry point and
browser executable. Stop if either check fails:

```sh
export PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs
export CHROMIUM_EXECUTABLE=/absolute/path/to/chromium
node --input-type=module -e '
  const { chromium } = await import(process.env.PLAYWRIGHT_MODULE)
  console.log(chromium.name())
'
"$CHROMIUM_EXECUTABLE" --version
```

**Vite only:** use Corepack to install Vite from `yarn.lock`. Skip this step
for `pages-source`, which previews the committed files without a build.

```sh
corepack yarn@1.22.22 install --frozen-lockfile
```

Create a fresh directory outside the checkout each time. Run either or both
checks and record each exit status separately:

```sh
baseline=bbdf6bf7d07bc53a5731786c34ffe621edf79ca7
out=$(mktemp -d /tmp/home-review.XXXXXXXX)
echo "${out:?could not create output directory}"
node scripts/review-homepage.mjs "$baseline" "${out:?}/pages-source.json" pages-source
node scripts/review-homepage.mjs "$baseline" "${out:?}/vite.json" vite
```

A setup failure can leave no file or only `not-run` scenarios. Neither is a
browser result. Check the new JSON for the expected `observationRevision`
and each scenario’s status.

Build mode uses the custom domain’s root as its base so Vite bundles resolve
from both `/` and `/legacy/`. It does not publish or test hosted Pages.
