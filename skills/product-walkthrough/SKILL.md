---
name: product-walkthrough
description: Builds an interactive product walkthrough, a video-like tour of an app's real screens with a natural voice-over, zooms, captions, "your turn" moments, quizzes, and a designed written guide, all in one shareable page. Use this whenever someone wants a product video, tutorial, how-to, demo, onboarding or training for users, a product guide, a feature tour, or a screen recording with narration, even if they only say "make a video of how this works" or "I need a guide for our reviewers". Also use it to update a walkthrough made this way, such as re-recording the voice or replacing screens after the product changed.
---

# Product walkthrough

You make one page that teaches people to use a product. It plays like a video: pictures of the real app, a camera that zooms to what matters, a voice, and captions. When something needs selecting, it stops and the viewer does it. A written guide sits behind a button on the same page.

The player is already designed, built and tested in `assets/`. Your work is what makes a walkthrough good: knowing the product, choosing what to teach, and writing it well. Put your effort there, and leave the player's files alone unless the person asks for a look the theme can't give. The page takes on the product's own fonts and colours by itself.

Scripts live in this skill's `scripts/` folder. `$S` below stands for its full path. Work in a new folder in the person's project, for example `<product>-walkthrough/`.

```
walkthrough.json   what is shown and said     you write it   references/format.md
capture.json       how to reach each screen   you write it   references/capture.md
img/ boxes.json    pictures and where the controls are       made by capture.mjs
brand.json fonts/  the product's own look                    made by capture.mjs
audio/             the voice                                 made by voice.mjs
dist/              the finished page                         made by build.mjs
```

## 1. Agree on what it is for

Find out what you can't work out yourself, in one round of questions:
- **Who watches**, and what they should be able to do afterwards. Two roles that do different jobs are two paths, each with its own scenes. Three paths is the most the start screen holds.
- **Where the product runs**: a repository with sample data, a staging site, or production.
- **Where it will be shared.** This decides nothing yet, but tells you who will see the pictures.

Offer a recommendation with each question. If the request already answers them, go on.

## 2. Learn the real product

Open the app and do the tasks yourself. Where there is a repository, read the code for the parts you can't see: who may do what, what blocks a button, what can't be undone. Use the version people have today; a feature on an unmerged branch or in an old design file isn't in the product.

Wrong instructions do more harm than none, and they are the easiest mistake to make here. For every claim you write, know the screen or the code it came from. Copy control names exactly as they appear, including their capitals.

Only show sample data. Real customers, colleagues and accounts must not appear in pictures or text, because the page will be passed around. If the only running copy holds real data, stop and ask for one that doesn't.

If the app contradicts itself, for example a field marked required that isn't, teach what really happens, leave the doubtful part out of the video, and tell the person. It may be a bug they want to know about.

## 3. Write it

Read `references/format.md` and `references/capture.md`, then write `walkthrough.json`. Choose the picture and box names as you write; you give those same names to `capture.json` in step 4. The scripts check that the two match. Each path is one realistic job from start to finish, not a tour of the menus. For two or more roles, or anything that moves through stages, begin with the `map`: it gives people the shape of the process before the details.

What makes the scenes easy to follow:
- **One idea a scene, 20 words or fewer.** People hear it once. If you wrote "and then", make two scenes.
- **Say what it means, not only where it is.** "Remove takes it out of the report" beats "This is the Remove button".
- **Hand over often.** About every third scene the viewer selects the control or answers a question. Watching feels like learning; doing is learning.
- **Ask about judgement.** A good question is a choice people really face at work. Its wrong-answer line gives a hint, never a telling-off.
- **Warn before the point of no return**, in the scene before it.
- **Keep a path under about 4 minutes** (roughly 12 to 25 scenes).
- Plain words, "select" rather than "click", no exclamation marks. Use the same word for the same thing everywhere.

The guide is for looking things up later, so it covers more than the video: every option, permission, shortcut, and "why is this button off?". Lead with the task, and choose blocks that suit the content instead of long paragraphs. Leave the guide out only if the person doesn't want one.

Show the person the script before you record: the scenes as a short table for each path. Words are cheap to change now and slow to change later. If they asked you to go straight through, carry on and mention it at the end.

## 4. Take the pictures

Write `capture.json` (see `references/capture.md`) and run:

```bash
node "$S/capture.mjs" <folder>
```

It drives the app like a person, saves each screen, and measures the controls you name, so highlights land exactly and stay right when you capture again. That is why boxes have names instead of numbers estimated by eye. Then open `capture-sheet.jpg`, which shows every picture with its boxes drawn on: a loading spinner, an open tooltip, a half-empty page or a real name is much easier to fix now. It also prints the fonts and colours it found. Compare them with the app: if it picked a warning colour over the brand colour, or missed the heading font, correct that part with `theme` (see `references/format.md`).

If the app looks small or empty, use a smaller `viewport`, such as [1120, 700].

This script and `check.mjs` need Playwright. If they can't find it, point them to a project that has it: `--playwright <folder>`.

## 5. Record the voice

```bash
node "$S/voice.mjs" <folder>
```

The natural voice is free and runs on the person's computer, so nothing is sent anywhere. The first time, the script says it isn't set up. Tell the person it is a one-time download of about 520 MB and get their yes before running `setup-voice.mjs`. If they say no, use a built-in Mac voice (`--voice Samantha`), or build without a voice: the captions still work.

`af_heart` is a warm American voice and the default. Others: `af_bella`, `am_michael`, `bf_emma` (British). The voices speak English. Where one misreads a name, number or symbol, add a `say` line spelled the way it sounds; the caption stays as it was. If someone wants to read it themselves, give them `voice-script.md` and then run with `--lengths`.

## 6. Build and check

```bash
node "$S/build.mjs" <folder>
node "$S/check.mjs" <folder> --play
```

`check.mjs` goes through every scene at three window sizes, plays every line, answers every question and tries every way back to the main screen. With `--play` it also watches each path from start to end at 1.5x, which takes a few minutes for long paths, so run it in the background.

It can't judge whether the walkthrough is right or pretty. Open the sheets in `check/` and the guide pictures, and look: does it look like it belongs to the product? Is each highlight on the thing the caption talks about? Is a dialog's title cut off? Does the text cover the picture? Does the last line match what the product really does? Fix, rebuild, look again.

## 7. Hand it over

Open the page for the person from its start screen, and tell them what you checked and what you couldn't. To share it, follow `references/share.md`. Don't upload or widen who can see it without being asked.

## Updating one later

Change only what changed: edit the text, run `capture.mjs --only <names>` for the changed screens, then voice, build and check. Only lines whose words changed are recorded again. When the product has changed, go back to step 2 for the affected scenes, in the guide as well as the video.
