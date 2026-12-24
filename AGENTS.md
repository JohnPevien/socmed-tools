# Social post generator

The user gives you a post script, pasted or as a file. You turn it into finished images: one image for a single post, several for a carousel. Work straight through to the finished images; the user reviews those.

When the user gives a YouTube link instead, follow `guides/youtube.md`: it turns the video into written posts and a short video script.

The React app in `src/` is separate. Touch it only when asked about the app. It is a public static site, so its tools run entirely in the browser: no server, database, account or API key. Anything that needs a local program or an API key belongs in `scripts/`, run by each user on their own machine with their own key.

## Steps

1. **Find the brand.** It is the folder in `brands/` the user names, or `personal` when they name none. Read its `brand.md`. `<post>` below means `brands/<brand>/posts/<slug>`.
2. **Split the script into slides.** Slide markers or a slide count in the script win. Otherwise one idea is a single image, and several ideas are a carousel: a hook, one idea per slide, then a close. Read `guides/social.md` before splitting when the script names a platform, asks for a carousel, or must fit a platform limit. Done when every line of the script has a slide.
3. **Choose a visual direction** that comes from this script's subject: palette, typeface, layout, and one recurring motif. Follow the brand first. Read `guides/design.md` before choosing, to pick the style and know the checks you will run on the render. Vary the layout between slides while keeping them one set.
4. **Write `<post>/index.html`**, following the rules below.
5. **Render:** `node scripts/render.mjs <post>/index.html`. If `playwright-core` is missing, run `pnpm install` first. If your sandbox blocks Chrome or the network, ask to run it outside the sandbox.
6. **Look at `<post>/out/preview.jpg`** with your image viewer. It shows every slide at about phone size. Fix and render again until the command exits 0 and, on every slide, the text is easy to read at that size, nothing collides, and the main point is the first thing you see.
7. **Reply** with the image paths and any wording you changed.

## Copy

The script is the copy. Use its words, and shorten only what will not fit. Facts, numbers, quotes, handles and calls to action come only from the script, the user, or `brand.md`.

## HTML

- One file per post with its CSS inline. Each image is an element with class `slide`, with a fixed pixel width and height, `overflow: hidden` and `position: relative`.
- 1080x1350 unless the user names a format: square 1080x1080, story or TikTok 1080x1920 with text kept out of the top and bottom 250px. All slides in a carousel share one size.
- Keep text at least 80px from the edges. Headlines 90px or larger, body text 40px or larger.
- Load fonts from Google Fonts. Draw visuals with CSS and inline SVG, or use images from the user (saved next to `index.html`) or from the brand's `assets/`.

## Brands

Each `brands/<brand>/` holds `brand.md`, `assets/` (logo, photos), `posts/`, and sometimes `references/` (designs to learn from, and `rejected/` ones to avoid). Use one brand's material only in that brand's posts. Create a missing brand folder when the user names a new brand.

`brands/` is private and ignored by git, because this repository is public. Keep brand details, scripts and posts inside it.

When the user gives a lasting preference (colours, fonts, logo, handle, tone), record it in `brand.md`. When they react to finished images, add a line to its Taste log: date, post slug, what they picked or rejected, and the reason in their words.
