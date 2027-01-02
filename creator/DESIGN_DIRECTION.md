# Design direction: the quiet fashion house

Checked 2 January 2027. This note records the luxury research, the three hero prototypes, and the system chosen for the OneTap Creator Profile app. Reference screenshots live in `creator/design-refs/`. They are study material only. No house logo, campaign photograph, or proprietary font is used in the product.

## What was actually seen

Live pages were opened in Chrome at 390×844 and 1440×900 on 2 January 2027.

| House | Result | What the first viewport showed |
| --- | --- | --- |
| The Row | Seen | White ground. Centred tracked wordmark. One portrait, almost full width on mobile, full-bleed on desktop. No hero button. Newsletter field is a hairline, submit is a flat charcoal bar. Body face `Basic Commercial`, 13px, ink `#1c1b1b`. Radius 0. |
| Khaite | Seen | Full-bleed colour field. Small serif wordmark in white. Italic caption and a one-word underline link (`Discover`). Nav is tiny and sits on the image. Body face `Fakt Pro`, 13px. |
| Toteme | Seen | Full-bleed fashion still on mobile; split pair of stills on desktop. White wordmark over the photograph. Caption plus underline `Explore`. Body face `Toteme Sans`, weight 300, 16px. |
| Bottega Veneta | Seen | Full-bleed campaign crop. Wordmark over the image. Small caps kicker, one sentence, two underline links. Footer uses hairline rules and underline text links, no filled buttons. |
| Loewe | Seen | Oversized wordmark over a film still. Search is an underline field. Mobile keeps a bottom icon bar. A cyan promo strip is the one loud note, and it is not a pattern to copy. |
| Mytheresa | Seen, partly covered | Desktop showed split campaign portraits. Mobile opened on a preferences sheet: hairline rows, tracked labels, one black bar button. That sheet is the useful reference. |
| SSENSE | Seen | White retail chrome, two-column product grid, small captions under each still. Useful for listing rhythm, less useful as a house homepage. |
| Thebe Magugu | Seen | Awwwards Honourable Mention, November 2026. Full-bleed campaign, centred serif title, short deck, underline `SHOP`. |
| Celine | Blocked twice | HTTP 403 Access Denied on the first study and again later the same day. Public notes describe black and white, one grotesque, uppercase tracking, photography first. |
| Jacquemus | Blocked twice | Maintenance page, then HTTP 403. |
| Loro Piana | Blocked twice | HTTP 403. |
| Aesop | Blocked twice | Cloudflare check. |
| Net-a-Porter | Blocked twice | Access Denied, as on the earlier study in `DESIGN_NAP.md`. |
| Cartier, Into the Wild | Unavailable | HTTP 503. |

Awwwards fashion listings that day were mostly studio and campaign sites, not the quiet houses Mitul named. Thebe Magugu is the luxury fashion winner that actually loaded.

## Patterns worth keeping

- **Photograph first.** The Row, Toteme, Bottega, Loewe, and Thebe Magugu open on one crop. Type comes after, or sits lightly on a campaign image. Creator uploads are not campaign images, so type does not sit on them.
- **Crop.** Portraits are tall, often near 3:4 or full viewport. Product grids use a consistent portrait. Nothing is a rounded card.
- **Whitespace.** The Row leaves a white band under the portrait before the next task. Toteme uses large empty fields around a single still.
- **Type.** Houses use a small grotesque for UI, 13–16px, and either a quiet wordmark or a high-contrast serif for the name. Tracking on labels is wide. Display sizes stay large and light, never bold.
- **Colour.** White or a photograph. Ink is near-black. Grey is for secondary lines. Colour comes from the clothes and the rooms, not from the chrome.
- **Buttons and links.** Primary actions on house sites are often underline text, not pills. Where a button exists, it is a flat rectangle, radius 0, no shadow. Hover is a quiet opacity or underline shift.
- **Nav.** One line. Wordmark centre or left. Actions are words or thin icons. Menus are full-screen or simple drawers, not floating cards.
- **Sheets and forms.** Khaite’s appointment sheet and Mytheresa’s preferences sheet are white, hairline, with one clear action. Fields are underlines or single rules.
- **Motion.** Not measurable from stills. The houses that loaded did not show bouncing UI. Image change is a cut or a slow dissolve.
- **Microcopy.** Short. “Explore”, “Discover”, “Shop”. No exclamation, no growth language.

## Three directions, judged at 390px

Comparison shots are committed in `creator/design-refs/directions/`.

### A. Quiet House

White page, tracked wordmark, one full-width photograph, Bodoni name underneath, underline actions.

Against The Row and Toteme this is the closest. The profile first viewport finally lets the portrait lead. The landing prototype failed one product test: the paste action sat below the fold because the photograph was too tall. That is a crop problem, not a reason to abandon the direction.

Impeccable checks: contrast is strong on white. The landing needs the action in the first viewport. No decorative cards. Type hierarchy is clear.

### B. Campaign Cover

Full-viewport photograph, white type and a form laid over the image.

The profile looks like a fashion campaign for one second. It fails on real creator media. The landing overlay sat on a still with burned-in caption text, and the form lost contrast. Bottega and Khaite can do this because the house controls the photograph. A creator page cannot. Declined.

### C. Lookbook Index

Warm paper, two stills, boxed field, black bar button. This is the current app with slightly better pictures.

It reads as a retail catalogue, closer to SSENSE listing chrome than to The Row. At 390px the profile split crushes the name and the portrait. Declined.

## Chosen direction

**Quiet House**, with two corrections taken from the failed prototypes.

1. The profile opens on a full-bleed portrait, taller than a thumbnail and shorter than a campaign cover, so the name still enters the first mobile viewport. The name, the labelled facts, and the two actions sit on white underneath, as The Row places the next task under the picture. Share is a word, not a boxed control.
2. The landing keeps one photograph, cropped shorter, so the headline, the paste field, and `Build my page` remain in the first mobile viewport.

Campaign Cover donated the scale of the portrait. Lookbook Index donated the reminder that the paste action cannot hide.

This direction refuses the category default of a cream SaaS card, a rounded black pill, and a dashboard of metrics above the work.

## Critique after the first build

Checked again at 390px and 1440px against The Row, Khaite, and Toteme.

The first build still had boxed close controls, a password eye in a square, raw `self_reported` labels, rate cards clipped by a carousel, and a landing film that still showed the previous cream page. Those were the remaining tells.

Corrections kept in the second pass:

- Close, Show, and Hide are words, not boxed icons.
- Audience sources read as Self-reported or Public, with the date.
- Rates on a phone are a stacked price list. Enquire is an underline. Photo and reel rails stay carousels.
- The landing film is a recording of the current Mira Solenne page, labelled as an illustrative example.
- Section anchors clear the two-row mobile nav.

What still cannot match a house site: creator photographs are not campaign stills, the demo disclaimer stays, and a new page without a public lookup has empty fields until the creator types them.

## Critique after the second build

Checked again at 390px and 1440px.

The second build still had a boxed lookup chip, chevron and trash icons on the link and rate editors, a boxed mail mark on the confirmation sheet, kickers sitting above headings, numbered how-it-works steps, and a grey empty portrait. Those were the remaining tells.

Corrections kept in the third pass:

- Lookup platforms read as a source line, not a chip.
- Reorder and remove are the words Up, Down, and Remove.
- Confirmation copy stands without a boxed icon.
- Headings lead. Supporting labels sit under them, or were removed.
- How it works uses the step titles only.
- An empty portrait is a white field with the italic word Portrait and the action to add a photo.
- Onboarding Back and Skip are words, so Continue stays the one filled action.
- Hash links clear the two-row mobile nav, and the active nav item follows the section in view.

## Critique after the third build

Checked again at 390px and 1440px against The Row, Khaite, and Toteme.

Hash links were landing a section too low, because scroll padding and scroll margin were both applied. The active nav item then named the section above. Desktop lookbook still used boxed chevron buttons over the photographs.

Corrections kept in the fourth pass:

- Section anchors use one offset, sized to the sticky nav. The active item follows the section that is actually in view.
- Desktop rails move with the words Prev and Next. Mobile rails stay swipe-only, with the next frame still visible.
- Close on the share sheet is an underline word, matching the other utility actions.
- Onboarding keeps a 20px side margin. Add link is a word, so Continue stays the one filled action.

Celine, Jacquemus, Loro Piana, Aesop, and Net-a-Porter were opened again on 2 January 2027 and still returned 403 or a maintenance page. The board stays with the houses that loaded.

What still cannot match a house site: the demo photographs are creator stills, not campaign crops, and a new page keeps empty fields until the creator fills them.

## Critique after the fourth build

Checked again at 390px and 1440px against The Row, Khaite, and Toteme.

The fourth build still used chevron icons on the lightbox, platform glyphs beside link names, a boxed check on selected showcase stills, browser disclosure triangles on the enquiry and FAQ rows, and shimmer bars while a page opened. Those were the remaining tells.

Corrections kept in the fifth pass:

- Lightbox movement is the words Prev and Next, under the photograph.
- Profile links are underline words. The editor no longer shows a platform glyph.
- A selected showcase still keeps a hairline and the word Selected.
- More details and FAQ rows open as words, with no triangle.
- Lookup and dashboard loading are a single quiet line.
- The media kit keeps the illustrative-example label on Mira Solenne.

## Critique after the fifth build

Checked again at 390px and 1440px against The Row, Khaite, and Toteme.

The fifth build still left a full-height blank field when a page had no portrait, boxed Enquire buttons on the desktop rate list, and the browser select arrow on enquiry and link fields. Those were the remaining tells.

Corrections kept in the sixth pass:

- A public page with no portrait opens on the name. The empty field appears only while editing, and it is a short invitation rather than a missing campaign crop.
- Enquire on the desktop rate list is the same underline word as on a phone.
- Select fields keep the hairline underline and a small ink mark in place of the browser arrow.

Celine, Jacquemus, Loro Piana, Aesop, and Net-a-Porter were opened again and still returned 403, a maintenance page, or a protocol error.

## Critique after the sixth build

Checked again at 390px and 1440px against The Row, Khaite, and Toteme.

The sixth build still let landing headings slide under the sticky wordmark, left the browser calendar mark on the enquiry deadline, and set the landing callout titles in the same weight as body copy. Those were the remaining tells.

Corrections kept in the seventh pass:

- Landing pages keep a 72px scroll offset, so a heading clears the sticky header.
- The deadline field stays a date field. The calendar mark is gone; the whole rule still opens the picker.
- Landing callout titles use Bodoni, so the list reads as a contents page rather than a feature grid.
- Desktop rate prices use the same Bodoni figures as the phone list.

## Critique after the seventh build

Checked again at 390px and 1440px against The Row, Khaite, and Toteme.

The seventh build still showed the browser resize grip on the enquiry message, set the footer legal line in a grey that fails contrast on the ink ground, and let Privacy, Terms, and Report break across the line. The share sheet also led with a large QR block. Those were the remaining tells.

Corrections kept in the eighth pass:

- Message fields keep the hairline and drop the resize grip.
- Footer notes use a light grey that clears 4.5:1 on ink. Privacy, Terms, and Report sit on their own line as underline words.
- The footer monogram is smaller, so the links stay the close of the page.
- The share sheet keeps the QR, smaller, with the line Scan to open this page.
- A public page no longer keeps the owner dock clearance, so the ink footer meets the end of the scroll.
- Edit footer keeps ink type on its white chip, so the label stays readable on the dark footer.

## Design system

### Colour

| Token | Value | Use |
| --- | --- | --- |
| `--paper` | `#ffffff` | Page ground |
| `--ink` | `#141414` | Text, rules, primary fill |
| `--mute` | `#5c5854` | Secondary copy, 4.5:1 on paper |
| `--line` | `#e6e6e6` | Hairline |
| `--wash` | `#f4f4f4` | Image placeholder, sheet ground |
| `--inverse` | `#ffffff` | Text on ink |

No accent colour. No gold. Photography carries colour.

### Type

Free faces already in the repo, both open licence:

- Display: **Bodoni Moda**, 400 and 400 italic. Names and section titles.
- Text: **Schibsted Grotesk**, 400 and 500. UI, forms, captions.

| Role | Size | Line | Tracking |
| --- | --- | --- | --- |
| Display | `clamp(44px, 12vw, 92px)` | 0.92 | -0.02em |
| Title | `clamp(28px, 4vw, 44px)` | 1.05 | -0.015em |
| Body | 15px | 1.6 | 0 |
| Label | 11px | 1.3 | 0.18em, uppercase |
| Wordmark | 11px | 1 | 0.26em, uppercase |

Body measure stays under 40 characters on the profile intro, and under 68 on landing prose.

### Space, line, radius

8px base. Steps: 8, 16, 24, 32, 48, 64, 96.

Radius is 0 everywhere. Borders are 1px `--line` or 1px `--ink`. No shadow. No glass.

### Buttons and links

- **Text action:** uppercase label, 11px, tracking 0.16em, underline offset 4px. Minimum height 44px.
- **Ink button:** full-width or content-width rectangle, ink fill, white label, 48px tall. Hover: `#2a2a2a`. Press: opacity 0.72. Focus: 1px ink outline, offset 3px. Disabled: 40% opacity. Loading: label changes, control stays the same size.
- **Line button:** transparent, 1px ink border, same height.
- **Utility action:** a word (`Close`, `Show`, `Up`, `Remove`), 44px tap target, no box.

### Images

- Profile portrait: full-bleed, `object-fit: cover`, crop biased to the face.
- Reels: 9:16. Lookbook: 3:4. Both square-cornered.
- Rails keep a peek of the next frame.
- Load: wash placeholder, then image fade 400ms. Hover or press: scale 1.03 inside the crop, 700ms.
- Lightbox: black ground, swipe between frames, close is the word Close.

### Motion

| Token | Value |
| --- | --- |
| `--ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |
| `--fast` | 180ms |
| `--base` | 420ms |
| `--slow` | 700ms |

One authored moment: the portrait settles from a slight crop as the page opens. Sheets rise 420ms. Toasts fade. `prefers-reduced-motion: reduce` removes transform and keeps opacity changes under 1ms where possible, and never hides content.

### Sheets and fields

Bottom sheet on mobile: white, 1px top rule, 36×2px handle, title in Bodoni, close is the word Close. Desktop: centred panel, same language, max 520px.

Fields: no box. Label above in the label style. Input is 48px tall with a 1px ink underline. Error text sits under the field in ink, not red theatre. Placeholder uses `--mute`.

### Product rules that the look cannot drop

Stats keep their source and date. Mira Solenne stays labelled as an illustrative example. The enquiry form stays non-editable. A profile may show up to 10 links. Demo numbers are never presented as real.

## Anti-references

- Cream ground plus terracotta accent.
- Rounded cards, soft shadows, pill chips as the main chrome.
- Type burned onto uncontrolled creator photographs.
- Sale banners, countdown colour, and marketplace density.
