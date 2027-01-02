# Design notes: luxury retail editorial language

Checked 1 January 2027. This note records the design language studied for the creator-profile restyle. It does not reproduce any retailer logo, wordmark, font file, photograph, or copy. The app stays branded OneTap Atelier.

## What was actually seen

The requested URL, `https://www.net-a-porter.com/en-in/`, returned HTTP 403 Access Denied from this environment. Screenshots at 1440px and 390px, including a headed desktop attempt, show only the denial page. A recheck on 1 January 2027 at both sizes still showed Access Denied. A later check the same day, with WebFetch and curl, still returned HTTP 403. The same block hit later requests to `en-gb` and `en-us`. A later Wayback capture of the same URL also shows the retailer’s Access Denied page, so the archive does not supply a usable homepage screenshot either.

One earlier mobile load of `https://www.net-a-porter.com/en-gb/` succeeded at about 390px before later requests were blocked. Cookie and sale overlays covered most of that page, so the live mobile view is partial. Desktop layout, product-grid hover, and story modules were not seen live.

Public sources used only to fill the gaps the live view could not show:

- Official App Store screenshots for the iOS app, version 2026.12.0, captured from the public listing. These show the app chrome, a New In product row, an editorial story card, and a PORTER cover-story layout. They are reference only. None of those images or words are used in the app.
- Search-index text of the current homepage: a cover story, “New In”, named edits, and “Top Stories on PORTER”. This is structure, not a screenshot.
- Search-index text of a product listing: designer name, product name, price, and small badges such as BESTSELLER under the image.
- A YNAP design-system case study from 2022–2023: the women’s site is minimal and uses a black header. The men’s sister site uses a light header and a heavy rule.
- An older homepage description: magazine stories on one side, product collections on the other, and a “Read & shop” line under a deck.

A third-party “design system” page that described a black canvas, gold accent, and Josefin Sans was discarded. It does not match the live mobile header, the App Store screens, or the black-header description.

## Tokens taken from the live mobile view

These were visible, or read from computed styles, on the one successful mobile load.

| Token | Observation | Mark |
| --- | --- | --- |
| Header | Sticky, near-black bar. Centred uppercase wordmark with wide tracking. Menu and saved-item icons on the left; search and bag on the right. | Seen |
| Promo bar | Thin bar above the header, small text, one underlined link. | Seen |
| UI type | `AkkuratPro, sans-serif`. Body about 14px. | Computed |
| Labels | About 12px, uppercase, grey near `rgb(101, 101, 101)`, letter-spacing about 1.8px. | Computed |
| Titles | About 14px, bold, near-black `rgb(17, 17, 17)`. | Computed |
| Display | Sale overlay and a lower “Live” heading used a high-contrast serif. | Seen, partly covered |
| Buttons | Near-black fill `#111`, white text, about 48px tall, roughly 2px radius. Secondary action was a white fill or a thin outline. | Seen / computed |
| Palette | Black, white, and grey in the chrome. Red appeared only on the sale overlay. No gold accent was visible. | Seen |
| Product image | Mobile carousel images measured about 327×327, a square crop, with the next card peeking in. | Measured |
| Page length | Homepage about 6750px tall at 390px. Order: carousel, product modules, then a live-shoppers block. | Seen through the overlay |

## Tokens taken from official App Store screens

These are the retailer’s own published app screens, not a live desktop capture of `en-in`.

| Token | Observation | Mark |
| --- | --- | --- |
| Palette | White page, near-black header and primary button, black text, grey secondary text. Photography carries the colour. | Seen |
| Header | Black bar. Centred wordmark in small tracked capitals. Pill tabs above the wordmark on the app: Home, Designers, Shop & Search, Wish List, Account. Search and bag icons at the right. | Seen |
| Hero | Full-bleed photograph. White serif headline over the image, with a short underlined text link under it, such as a shop line. | Seen |
| Story module | Large photograph, then a centred serif title, a short grey deck, and an underlined text link. No card shadow. | Seen |
| Product row | Three products across. Image on a pale ground. Designer name in small bold capitals under the image. Next item peeks at the edge. | Seen |
| Section head | Small tracked kicker, such as an item count, then a serif title, then a centred grey sentence. | Seen |
| Buttons | Full-width near-black rectangle, white sentence-case label, almost square corners. | Seen |
| Rules | Thin dividers between list rows. Category rows are plain text with a chevron. | Seen |
| Editorial | PORTER pages use a large serif masthead, a cover photograph, a small kicker, a serif headline, and a short deck. | Seen |
| Motion | Not observable in still screenshots. | Not observed |

## Tokens inferred where neither live desktop nor the app screens measured them

| Token | Inference | Mark |
| --- | --- | --- |
| Desktop header | Black bar, wordmark, category navigation. | Public description |
| Grid | Generous white space, tight caption type, product cards in a regular column grid on listing pages. | Public listing text and app screens |
| Hover | Older product-view notes say the default image is the product alone, and hover shows it on a model. Not seen live here. | Older public description |
| Motion | Restrained. No autoplay spectacle was described in the sources used. | Not observed live |

## How this app uses the language

- Black header, white page, black text, grey secondary text. No retailer name, logo, or wordmark.
- UI and navigation in Schibsted Grotesk, a freely licensed grotesque. It is not the retailer’s font.
- Headlines in Bodoni Moda, already licensed in this repo, used as a high-contrast editorial display.
- Small uppercase labels with wide tracking.
- Portrait image cards, small captions under the image, thin rules, black buttons, little motion.
- Horizontal scroll rows stay, because the brief requires them. They follow the product-row idea: images with the next card peeking in, captions under the image.
- Story sections use a small kicker, a serif headline, a short deck, and a text link.
- OneTap Atelier remains the name in the header and the demo disclaimer.

## What was not copied

No retailer images, campaign lines, product names, sale codes, or font files are in the app. Creator photographs are the public stills already collected for these demos. Reel covers with on-image captions or wall lettering are cropped to a 3:4 frame. The beauty-counter still is cropped below the store sign; the original frame is shot from behind, so the face is not in the source. The H&M still is cropped from landscape to portrait so the card no longer leaves a white gap. The Sephora stage still is cropped larger from the source so the performer stays visible without the overlay script.
