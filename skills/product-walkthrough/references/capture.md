# capture.json

```json
{
  "url": "http://localhost:5173",
  "hide": [".mock-data-badge"],
  "shots": [
    { "name": "list", "do": [ { "wait": "text=Book requests" } ], "boxes": { "new": "role=button[name='Request a book']" } },
    { "name": "form", "do": [ { "click": "role=button[name='Request a book']" }, { "fill": ["#title", "River Maps"] } ], "boxes": { "send": "text=Send request", "form": "dialog" } },
    { "name": "sent", "do": [ { "click": "text=Send request" } ], "boxes": { "row": "tr:nth-child(2)" } }
  ]
}
```

Shots run in order in the same window, so each one continues from the last, as the viewer will see it. Add `"fresh": true` to start again from `url` in a clean window, or `"url": "…"` to start again somewhere else, for example `"url": "#librarian"` for the second role.

**Steps:** `goto` (address or path), `click`, `hover`, `fill` [where, text], `choose` [dropdown, value], `press` (a key), `scroll` (to an element, or a number of pixels), `wait` (for an element), `pause` (milliseconds). "Where" is any Playwright selector; the first match is used. Prefer names people see (`role=button[name='Send']`, `text=Send`), which survive redesigns better than class names.

**Boxes** are measured at the moment of the picture and saved in percent. A box is a selector, `{ "text": "selector" }` for only the words inside it (a paragraph is often as wide as the page), or a list of these joined into one area. Name every control you will ask people to select, every area you will highlight, and every dialog you will zoom to. A box must be on screen: scroll to it first.

**Other settings:** `viewport` (16:10, default [1440, 900]), `scale` (sharpness, default 1.5), `quality` (default 85), `hide` (things to blank out), and in a shot `settle` (extra milliseconds before the picture).

**Signing in:** set `"signIn"` to a selector that only exists after signing in. A window opens and waits up to 5 minutes for the person to sign in themselves. Never put a password in this file.

**Fonts:** the font files the app loads are copied into the finished page. That is fine for a page about the product by the people who make it. If it will be public and the font is a paid one, tell the person to check that its license covers this, or set another font in `theme`. Without font files, the page falls back to a font the viewer has.

**Changing data:** the steps really happen in the app. On anything shared, such as staging, ask before running steps that save, send or delete. Local sample data is best, and resets for each run.

**Playwright** is looked for in the working folder and in a global install. If another project has it, add `--playwright <that project's folder>`. It uses the installed Chrome.

If a step fails, the script stops and saves `capture-problem.png` with what the page showed. When it works, `capture-sheet.jpg` shows every picture with its boxes. `--only list,sent` replaces just those pictures, though every step still runs so the app reaches the right state.

Can't run the app at all? Pictures from elsewhere work too: save 16:10 JPGs in `img/`, and give boxes as numbers in `walkthrough.json`. Then check every highlight by eye.
