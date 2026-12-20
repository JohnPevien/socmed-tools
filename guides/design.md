# Choosing a style and judging the result

Use this guide to pick one visual direction for a post and to judge each render before delivery. Direction comes from the script subject, within the lasting preferences recorded in the Brand section of the main instructions. Text sizes and slide sizes in the main instructions win over any style preference below.

## Pick a direction

- Name the style before coding: style, palette, typefaces, layout grid, and one recurring motif taken from the script subject.
- Choose one primary style below. Do not blend two signatures in one post. Strengthen the chosen signature instead of adding unrelated decoration.
- Photo-led styles need a user supplied photo or cut-out. With no image, use type, colour blocks, CSS shapes, or inline SVG drawn for this post.
- Keep palette, typefaces, grid, and motif the same on every slide. Vary composition, scale, and crop between slides.
- If Brand records styles the user liked or rejected, prefer the liked ones and avoid the rejected looks for the recorded reasons. Otherwise fit the style to the content type in the library.

## Rules that apply to every style

- One focal point per slide. Eye order: headline, then key fact (who, what, when, or where, if given), then supporting detail, then logo or handle only if supplied by the script or Brand.
- Fewer, bigger elements and generous empty space. Delete shapes or icons with no meaning and no eye guidance. The one recurring motif is allowed to tie the set together.
- At most 2 typefaces (1 display and 1 text) and 3 text size tiers. Headline at least 2.5 times body size when space allows. Collage and zine styles may vary letterforms on short display words only; reading text stays in the 2 main faces.
- Tight leading on display type, comfortable leading on body text. No widows or orphans. Rebreak headline lines at meaning, then adjust size or tracking. Shorten copy only under the Copy rule in the main instructions, never shrink text under the minimums there.
- Palette: 1 dominant colour, 1 accent, plus neutrals, unless the style entry states its own palette. Recolour everything else with CSS variables.
- Contrast at least 4.5 to 1 for body text and 3 to 1 for large display text, checked where text sits on a photo or gradient. Get contrast from colour, scale, or a solid block behind text, not from stretched, outlined, glowing, or drop-shadowed text. Text effects only when Brand or script asks and checks pass. Hard offset shadows on boxes only where a style entry calls for them.
- Align to a grid: every element shares a left edge, right edge, or centre with another. Keep outer margins from the main instructions, equal gaps within a group, wider gaps between groups. Near misses are defects.
- User photos keep their aspect ratio via CSS cropping (`object-fit`, `object-position`): eyes or subject on the upper third, no cut-off limbs at joints, no upscaling past native resolution if it turns visibly soft. Text over a photo goes on a calm area, a different crop, or a solid or gradient block.
- A supplied logo is placed as an image, unaltered: no recolour, stretch, effects, or tight cropping. Keep it in a consistent corner, aligned to the grid, with clear space.
- Avoid the generic template look: centred stack of similar sized lines, filler icons, default text effects. Push the chosen style with bigger scale, a bolder crop, or one signature detail.

## Style library

### Swiss / International Typographic
- Signature: strict grid, asymmetric balance, type as the visual. Type: grotesk sans, flush left, big weight contrast. Colour: 1 or 2 flat colours plus black and white. Fits: announcements, timetables, results, information heavy posts. Pitfall: centring everything kills the style.

### Editorial / Magazine
- Signature: big hero photo, headline overlapping or tucking into the photo. Type: high contrast serif display plus clean sans text. Colour: restrained palette pulled from the photo. Fits: person features, winners, premium events. Pitfall: a weak photo, because the whole style depends on it.

### Sports Poster / Athletic
- Signature: cut-out subject, motion, huge condensed type, numbers as graphics (from the script). Type: heavy condensed or extended sans, all caps, tight tracking. Colour: high contrast, 1 loud accent, dark backgrounds common. Fits: tournaments, match days, winners, hype posts. Pitfall: sloppy cut-out edges with halos.

### Bold Minimal
- Signature: one idea, one huge element, everything else removed. Type: 1 family, at most 2 weights, oversized headline. Colour: flat background plus 1 accent. Fits: teasers, save the dates, quotes, brand statements. Pitfall: empty rather than minimal, with no clear focal point.

### Neo-Brutalist
- Signature: raw and loud, thick borders, hard shadows on boxes, clashing blocks. Type: chunky grotesk or mono, big and blunt. Colour: saturated primaries or pastels plus pure black outlines. Fits: youthful posts, playful promos, tech events. Pitfall: chaos without an exact grid underneath.

### Retro / Vintage
- Signature: era specific type and texture such as grain, halftone, sunbursts, or rounded type. Type: chunky soft serif, script, or retro display; pick 1 era. Colour: warm muted palette. Fits: social events, throwback themes, food and drink, community posts. Pitfall: mixing eras.

### Y2K / Chrome
- Signature: chrome or liquid metal look, gradients, blobs. Type: wide or extended sans, techno display. Colour: iridescent gradients, silver, electric blue or pink, black. Fits: nightlife, music, younger audiences. Pitfall: gradient text that is hard to keep legible.

### Collage / Mixed Media
- Signature: torn paper, cut-out photos, tape, scribbles, layered textures. Type: mixed display lettering plus 1 clean anchor font. Colour: paper neutrals plus 1 or 2 punchy accents. Fits: recaps, behind the scenes, community, culture posts. Pitfall: no clean headline zone, so the slide becomes noise.

### Gradient / Modern Tech
- Signature: soft mesh gradients, glass effect cards. Type: geometric or grotesk sans, medium weights. Colour: smooth multi-stop gradients, light or dark. Fits: apps, webinars, launches, corporate modern posts. Pitfall: low text contrast on gradients.

### Illustrated / Flat
- Signature: flat illustration as the hero, simple shapes, friendly look. Type: rounded or humanist sans. Colour: limited flat palette, consistent across drawings. Fits: kids and family, education, explainers, community programs. Pitfall: mixing inline SVG drawing styles.

### Luxury / Refined
- Signature: restraint, thin serif or wide tracked caps, lots of air. Type: elegant serif or light wide tracked sans, generous letter spacing. Colour: black, cream, and gold or deep jewel tones, at most 3 colours. Fits: galas, premium sponsors, awards nights. Pitfall: cheap gold gradients. Keep type at minimum sizes or above.

### Retro Trading Card
- Signature: card frame, foil style border, halftone dots, name banner, stat panel, emblem. Type: chunky rounded retro display plus small caps labels. Colour: cream, 1 main colour, iridescent foil accent. Fits: player or medalist features, series posts. Pitfall: the emblem covering the stat panel. Stats come only from the script.

### Zine / DIY
- Signature: photocopy grain, torn paper, tape, ransom note letters on short display words. Type: stencil, typewriter, or hand lettering for accents plus 1 bold anchor face. Colour: black and white plus 1 acid accent. Fits: champions, hype announcements, community events. Pitfall: too many doodles burying the copy.

### Photo-Led Documentary
- Signature: the photo does the work, minimal label type, maybe 1 strong word. Type: quiet sans above the minimum sizes, or 1 strong display word. Colour: from the photo; type in white or black. Fits: recaps, emotional moments, community stories. Pitfall: label text over busy photo areas.

## Judge each render

Run these tests on the preview image at small size, then fix and render again:

1. Squint test: at thumbnail size, 1 obvious focal point, then a second read. If everything weighs the same, increase scale contrast.
2. Three second test: headline and key fact land in 3 seconds. If not, enlarge or move up the headline.
3. Style test: the slide clearly reads as the chosen style. If it reads generic, push scale, crop, or the signature detail harder.
4. Copy test: every word matches the script, including names, numbers, dates, spelling, and punctuation. Only shortenings for fit are allowed, listed in the reply.
5. Legibility test: all text reads at preview phone size, including text on photos and gradients. Check contrast ratios in the colour values used.

Write fixes as concrete edit orders: element, change, and target value. Never write vague orders such as improve spacing. Fix hierarchy and legibility before polish. Take at most 5 edit orders per round, most impactful first, apply them in the HTML, and render again.

| Amateur tell | Fix as an edit order |
|---|---|
| Everything is centred | Pick 1 alignment axis, usually flush left. Align headline, details, and logo to it. |
| Logo too large or floating | Shrink it, align it to the grid, and place it in a consistent corner with clear space. |
| Poor cut-out edges | Use a clean rectangular photo crop instead of a messy cut-out. |
| Default tracking on large caps | Tighten tracking on large display caps. Loosen small caps slightly. |
