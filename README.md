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

Use a clean committed checkout. Install Vite from the lockfile for build mode.
Supply local Playwright and Chromium locations via `PLAYWRIGHT_MODULE` and
`CHROMIUM_EXECUTABLE`, then run the observed acceptance checks:

```sh
baseline=bbdf6bf7d07bc53a5731786c34ffe621edf79ca7
node scripts/review-homepage.mjs "$baseline" /tmp/home-pages.json pages-source
node scripts/review-homepage.mjs "$baseline" /tmp/home-vite.json vite
```

Build mode uses the custom domain’s root as its base so Vite bundles resolve
from both `/` and `/legacy/`. It does not publish or test hosted Pages.
