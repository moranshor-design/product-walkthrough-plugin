# walkthrough.json

```json
{
  "title": "Shelfmark walkthrough",
  "heading": "Learn Shelfmark by doing it",
  "intro": "Watch the app, then take over when the video stops. Best with sound on.",
  "note": "The people and books shown are sample data.",
  "cover": "list",
  "map": { },
  "shared": [ ],
  "paths": [ ],
  "guide": { }
}
```

`cover` is the picture on the start screen. Keep `heading` to about six words.

**The look comes from the product.** `capture.mjs` reads the app's fonts and colours and saves them in `brand.json` and `fonts/`, and the build uses them and adjusts each pair until it is readable. Leave `theme` out unless something needs correcting, then give only that part:

```json
"theme": { "accent": "#1f7a4d", "line": "#ffd27a", "font": "Karla, sans-serif", "headingFont": "Fraunces, serif" }
```

`accent`: buttons and highlights, dark enough for white text. `glow`: a light version of it, for text on the dark page. `dark`: a near-black version of the brand colour, the page background. `line`: a second light colour for progress. A font you name must be one the app loads, or one that viewers have installed.

## Paths

```json
{ "id": "member", "name": "Member", "label": "I’m a member", "line": "Ask for a book", "icon": "person",
  "end": { "title": "You’re ready to ask for a book", "text": "Request it, then watch its status.", "next": "See the librarian’s side", "image": "sent" },
  "scenes": [ ] }
```

`label` and `line` are the button on the start screen. `end.next` is the button to the next path, and `end.image` defaults to the last picture. With one path, `label` can be "Start the walkthrough".

## Scenes

`shared` scenes play first in every path. Every scene has `text`, plus one of these shapes:

```json
{ "chapter": "Request", "image": "list", "text": "Your requests are in this list. Request a new book.", "select": { "box": "new", "name": "Request a book" } }
{ "image": "sent", "ring": "row", "text": "Your request is at the top, marked New." }
{ "image": "sent", "text": "What does New mean?", "ask": { "options": ["It was bought", "No one has decided yet"], "right": 1, "yes": "Yes. A librarian decides next.", "no": "Not yet. Think about who decides." } }
{ "map": [0, 2], "text": "Every request goes through three stages." }
```

- `chapter` starts a new button at the top. The first scene of a path needs one. Use 3 to 6 chapters of one or two words, and don't give two chapters in a path the same name.
- `image` is a name in `img/`, without `.jpg`.
- `select` stops until the viewer selects that control. The next scene should show what happened, so capture the screen after it. `name` is the control's visible label.
- `ring` dims everything else. Use it when explaining, not when they need to act.
- `ask` has 2 to 4 options. Keep each under about 25 letters so they fit on one row. `right` counts from 0. Vary which position is right. Don't put `ring` around the answer.
- `box` and `ring` take a name from `boxes.json`, or `[left, top, width, height]` in percent.
- `focus` is the camera. Left out, it centres on the box and zooms in. Give a box name to fit that whole area, such as a dialog or panel (`"focus": "form"`), or `[x, y, zoom]` with the centre in percent and zoom from 1 to 2.6. Keep the same `focus` across scenes on one area so the camera rests. If the automatic zoom slices through a heading, name a box around the whole area and focus on that.
- `say` is what the voice reads when it differs from `text`. In `ask`, use `sayYes` and `sayNo`.

## Map

```json
{ "lanes": [
    { "label": "Member", "icon": "person", "stages": [ { "name": "New", "icon": "send" }, { "name": "Waiting", "icon": "clock" } ] },
    { "label": "Librarian", "icon": "review", "stages": [ { "name": "In review", "icon": "pencil", "hot": true }, { "name": "Decided", "icon": "check" } ] } ],
  "hotLabel": "Can be changed", "joinLabel": "Handover" }
```

One or two lanes of 2 to 4 stages, on one track. `hot` marks the stages that matter most, and `hotLabel` says why in 20 letters or fewer. In a scene, `"map": [first, last]` counts stages across both lanes from 0: the dot travels between them and the other lane fades. A usual start is three shared scenes: the whole track, then each lane.

Icons: `person people clipboard review search settings pencil check clock empty screen send inbox chart lock star play book home`.

## Guide

```json
{ "title": "Shelfmark guide", "intro": "Members ask for books. A librarian decides on each request.",
  "link": { "label": "Open Shelfmark", "url": "https://example.com" },
  "sections": [ { "title": "For members: ask for a book", "short": "For members", "blocks": [ ] } ] }
```

`short` is the name in the side menu. Aim for 5 to 9 sections. Each block is an object with one key:

| Block | Value | Good for |
| --- | --- | --- |
| `lead` | text | The first line of a section |
| `text`, `heading` | text | Everything between |
| `steps` | list of text | Doing something in order |
| `terms` | list of [name, meaning] | Options, fields, filters |
| `cards` | list of {title, key, text, extra} | Choosing between 2 to 4 things. `key` is a keyboard key |
| `table` | {head, rows} | Comparing, or "What you see / Why / What to do" |
| `tip`, `warning` | text | Useful to know / can't be undone |
| `image` | {name, alt, crop} | A screen, or with `crop` just one part of it. `crop` is a box name or [left, top, width, height] |
| `pins` | {name, alt, at, labels} | Naming parts of a screen. `at` is a list of box names, for the top left corner of each, or [x, y] in percent. Put pins on empty space, such as just right of a control, so they cover no words. `labels` is a list of [title, text] |
| `beside` | {blocks, image} | A dialog next to its steps. `image` takes {name, alt, crop}; crop to the dialog so it can be read |
| `map` | true | The stages, once |
| `watch` | {path, chapter, label} | Jumps to that part of the video |

In guide text, `**Name**` marks a control, `` `K` `` a keyboard key, and `[words](https://…)` a link. Every picture needs `alt` text that says what it shows, ending with a full stop.
