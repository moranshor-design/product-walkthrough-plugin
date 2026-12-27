# Sharing the page

`dist/index.html` is one file with everything inside. It opens with a double-click, so it can always be sent as is. Before sharing, look once more for real names and data in the pictures, and ask who should be able to see it.

## An internal or team site

If the person's company has its own place for pages, ask how pages get there and who can see them by default.

- Upload `dist/index.html` where one file is expected, or the `dist/site/` folder where a folder is. Check whether a zip is really unpacked before relying on it.
- Start with the most private setting. Let the person decide on opening it to more people, and leave any confirmation the site asks for to them.
- Open the final address and try it there: the voice, one "your turn", the guide, and the way back. Some sites block sound or embedded files.
- Tell them if the site removes pages after a while.

Never ask for a password or an access token.

## A claude.ai artifact

Publish the files in `dist/site/` with their folders (`index.html`, `img/…`, `audio/…`). It starts private to the person, who shares it from the page. To update it, send only the files that changed.

## Anywhere else

`dist/site/` works on any static web host. The product's fonts are included. Only when none were captured does the page load a font from Google Fonts.
