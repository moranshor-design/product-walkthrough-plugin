# Product walkthrough

Created by **Moran Shor**

Turns a product into one interactive page: a video-like tour of its real screens with a voice-over, moments where the viewer takes over, quizzes, and a designed written guide. It takes on the product's own fonts and colours.

| Pick your role | Watch how it works |
| --- | --- |
| ![The start screen, with buttons for members and librarians and a link to the guide.](docs/start.jpg) | ![A scene that shows the four stages of a book request, with the caption below.](docs/stages.jpg) |
| **Take over and try it** | **Look things up in the guide** |
| ![The video has stopped and asks the viewer to select Approve, which is outlined.](docs/your-turn.jpg) | ![The written guide, open on the steps for deciding on a request.](docs/guide.jpg) |

Shelfmark is a made-up library app, and all the people and books are sample data. The fonts and colours come from the app.

## Install

In a terminal:

```bash
claude plugin marketplace add moranshor-design/product-walkthrough-plugin
claude plugin install product-walkthrough@moran-plugins
```

Then start a new Claude session. To get a newer version later, run `claude plugin marketplace update moran-plugins`, then `claude plugin update product-walkthrough@moran-plugins`.

## Use

Ask Claude, for example:
- "Make a walkthrough of our settings page for new admins"
- "I need a training video for reviewers, the app is in this repo"
- "The review screen changed. Update the walkthrough"

## Good to know

**Needs:** Node 20 or later, Google Chrome, Playwright, and ffmpeg for the voice. Claude tells you if something is missing and asks before installing it.

**The voice** runs on your computer and nothing is sent anywhere. The natural voice is a one-time download of about 520 MB, and Claude asks first. It speaks English.

**Credits:** the voice is [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0), run with [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx) (MIT). Neither is included in this plugin.
