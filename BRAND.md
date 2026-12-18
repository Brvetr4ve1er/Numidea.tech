# Numidea Labs — Themes

The site ships **Arcanum** (arcane-blue + brass, Cinzel display) as its identity,
and one alternative, **Daylight** (warm paper and ink). The owner cut the other
four (Noir, Mono, Alt-neon, Engineering) on 2026-11-08. Both are token themes on
one contract; neither is a separate stylesheet.

---

## How themes work here

Both are **token swaps**: `assets/themes.css` holds one
`:root[data-theme="name"]` block per theme, each setting exactly the same **43
contract tokens**, and every rule in `assets/styles.css` that reads
`var(--token)` reskins for free. `styles.css` may not contain a `[data-theme]`
selector. `scripts/themes-check.mjs` (part of `npm run check`) enforces that, the
token contract, the WCAG contrast pairs, and that every list of theme names
agrees with `THEMES` in `scripts/site.mjs`. Details under "Theme contract" below.

| Theme | Character |
| --- | --- |
| **arcanum** *(default, dark)* | Arcane blue and brass, engraved Cinzel display |
| **daylight** *(light)* | Warm paper, ink, ochre and deep teal, Cinzel display |

### First visit and the toggle (2026-11-08)

- **First visit.** Every page that paints a theme (the home's three languages,
  the price guide's three, `scene/`, the 404, the legal template) resolves it in
  its head script, before first paint: the stored choice if it is `arcanum` or
  `daylight`; otherwise **Daylight when the OS asks for a light scheme
  (`prefers-color-scheme: light`), Arcanum when it does not**. That default is
  *not* written to `localStorage`: the visitor made no choice, so the OS
  preference keeps working until they press the toggle.
- **A retired name.** A stored `noir`, `mono`, `altneon` or `engineering`
  (the key is `numidea-theme`, shared by all pages) maps to Arcanum and is
  rewritten. Any other unknown value is ignored like an empty one.
- **The toggle.** The six-option menu is gone. One real `<button>` (`.theme-btn`)
  switches between the two, in the header on desktop and again in the phone menu
  (below 960px the header's is hidden to make room for the language switch).
  44px, a drawn sun or moon as inline SVG (`aria-hidden`; the icon is the theme
  it switches *to*: a sun on Arcanum, a moon on Daylight), the page's focus ring,
  and an `aria-label` and tooltip that name that theme, in the page's language
  ("Passer en Daylight (clair)", "Switch to Daylight (light)", "التبديل إلى
  النهاري (فاتح)"). In the phone menu the label is also its visible text. It
  stores the choice, updates the browser's bar colour, and a language switch
  keeps it. In right-to-left the button sits where the layout puts it (logical
  properties); the sun is symmetric and the crescent is a drawing, not an arrow,
  so neither is mirrored.
- **Gates.** `themes-check` (the contract, the two toggles, the first-visit rule
  in every head script), `keys` (the toggle by keyboard and pointer, persistence,
  a language switch, and the first-visit table on every page), `audit`, `sweep`
  and `vbugs` (both themes). Their browsers open with a dark OS scheme unless a
  run says otherwise (`scripts/lib/serve.mjs`), so an unthemed run is Arcanum.

### History (removed features): Engineering as an alternate stylesheet

*Removed in the 2026-10 cleanup; kept as a lesson.* Engineering is
now a token theme like the other five; what follows describes the file it used
to be.

**Engineering** was different: a *complete design system*, not a palette —
cool near-black, Geist + Geist Mono, monospace as texture, a deploy terminal and
build indices. It could not be expressed as token values, so it shipped as an
**alternate stylesheet**:

```
assets/theme-engineering.css      loaded with media="not all"
app.js                            flipped media to "all" for data-theme="engineering"
index.html <head>                 the pre-paint resolver did the same, so the
                                  theme never flashed the base skin first
```

Because both sheets stayed in the document, `theme-engineering.css` opened with a
**reset block** that neutralised everything the base sheet painted and that
system did not use — the brass dividers, the full-bleed band tints, the
gradient-clipped headings, the fanned hero deck, the arcane texture layers. It
loaded second, so matching specificity was enough; there was no `!important` in
the file.

A computed-style audit walked every visible element in the Engineering theme and
failed on any base-palette colour still being painted. It reported zero.

## The ambient layer — one metaphor, the atlas

**The page's decoration is the atlas and nothing else** (2026-11-07, the
critique's S4). The engraved plates and their captions (below, "The atlas")
are the one ornament; the construction grid and the theme's wash behind the
page are the sheet they are printed on. Everything else that was layered in
went: the hero's two blurred glow blobs (the hero's clip cut them into a hard
slab above the plate, and seams 14px in from a phone's edges), the drifting
floaters, the scanlines over the proof (`.pl-scan`, a CRT effect at 18% over
a client's site), the three parallax texture fields (plan, contour, stars),
the preview's and the lantern's glows, the lighthouse's sweeping beam, the
kicker's ◆ node, and the scroll-progress bar. Twenty-odd `aria-hidden`
layers became eight, and 28 `@keyframes` five. A new layer needs a reason
the plates cannot give; "atmosphere" is not one. styles.css keeps one rule
that hides whatever markup of those layers is left until the home page drops
it; delete that rule with the last of them.

What remains of the motion is tuned for calm rather than spectacle. All of
the decoration is `aria-hidden`, sits at `z-index:0` beneath the content,
and `prefers-reduced-motion` holds it still.

**Parallax rides the `translate` property, never `transform`.** This is
load-bearing. `translate`, `rotate` and `transform` are independent CSS
properties, so one element can be parallaxed *and* run a reveal transform, a
hover scale and a spin animation at once without any of them clobbering the
others. Add depth by putting `data-parallax="<k>"` on an element — negative
moves against the scroll, positive with it, roughly −0.2…+0.2. `app.js` writes
one inline `translate` per element (pointer and scroll offsets summed) — never
inherited custom properties; see "Performance" below.

Two rules that were each learned by watching the page misbehave:

- **Layout positions are cached, never re-read while scrolling.** A rect read
  back already contains the translate just applied, so measuring per-scroll
  makes each frame feed on the last and the element creeps away from where it
  belongs. Worse, a *rotating* element's bounding box grows and shrinks as it
  spins — the hero ring's box swings ~20px per revolution — which pumps that
  wobble straight into its own parallax target. Caching makes the target a
  pure function of scroll position. Re-cache on resize, on load, and on
  `numidea:relayout` (dispatched by `applyTheme`, because a theme's type
  tokens change line lengths). It was first added because the old Engineering
  sheet revealed a `display:none` hero terminal, cached at zero everywhere
  else; that terminal went in the 2026-10 cleanup.
- **The easing is time-based, not per-frame.** A fixed per-frame lerp settles
  twice as fast on a 120Hz display as on a 60Hz one, and "unhurried" cannot be
  a property of the user's monitor.

**Aurora** — *removed in the anti-slop sweep (below); kept as a lesson.* Three
slow colour fields fixed behind the whole page, inked from palette tokens via
`color-mix`, never from literals, so they reskinned with every theme. Light
palettes got lower opacity or they turned muddy. (The old
Engineering sheet re-inked them to a single cold instrument glow; that sheet
was removed in the 2026-10 cleanup.)

**Floaters** — *removed on 2026-11-07 (one metaphor, above); kept as a
lesson.* Hand-drawn SVG geometry in the hero's negative space. Decoration
drifting behind a button reads as a rendering fault, not atmosphere, and
each carried a ~40px motion envelope that every clearance had to be sized
for.

**Reveal** — batched on the next animation frame and staggered 70ms apart
(capped at 210ms) so a row assembles as a wave. It rises 12px and starts 8% of
a screen *below* the fold, so content arrives already under way rather than
entering blank (see "Scroll comfort" below). The flush is scheduled on rAF,
*not* a resettable timeout: a fast scroll fires the observer faster than any
debounce window, so a re-armed timer can be starved indefinitely and strand
cards invisible. It is an animation (`reveal`, once, on `.in`), not a
transition: as a transition it owned every card's transition list, so a
revealed card's hover snapped on in 0 ms or waited out its row's stagger.

**One curve, two speeds.** `--t-hover` (.18 s) for whatever answers the
pointer or a press, `--t-enter` (.3 s) for whatever arrives, both on
`--ease-out`; no bare `ease`, no spring. Every `:hover` sits inside
`@media (hover:hover)`, since a phone keeps `:hover` on the last thing
tapped, and nothing that is not a link or a control answers the pointer (the
service and tier cards' lit edges and the 1.14x glyph pulse went). The
hero's entrance rises without fading and is over by .6 s.

## History (removed features): the Engineering hero

*Removed in the 2026-10 cleanup; kept as a lesson.* The hero
terminal no longer exists; the plate is the same in every theme.

Both media lived in the **right column**, terminal above plate, with the copy
centred against them across both rows. The plate used to span `1/-1` into a
full-width second row, where its 16:9 image alone is ~630px — that one line
made the hero 1957px tall, a full screen of dead space between the fold and
the title block. Stacked, the plate is the same ~550px it is in every other
theme and the hero is ~1200px.

Parallax is retired on both once the grid collapses to one column. Stacked,
they drift toward each other — the terminal carries the default 64px envelope,
the plate is capped at 26 — and closed a 32px gap into a 42px overlap. Two
columns gave that motion somewhere to happen; one column does not. Same rule as
the floaters: **clearance is sized for the motion envelope, never the static
position.**

## History (removed features): Engineering-only markup

*Removed in the 2026-10 cleanup; kept as a lesson.* None of these
elements is in `index.html` any more.

Three elements lived in `index.html` for that theme and were hidden by the base
sheet (`.term, .logo .brick { display:none }`):

- `.term` — the hero deploy terminal, showing this repository's real GitHub
  Pages run: checkout, configure-pages, upload-artifact, deploy, 18s, live.
- `.logo .brick` — the accent monogram square.
- `data-idx="0n/07"` on each project card — the build index badge.

## The logo

The wordmark is **one drawn inline SVG lockup**: "Numidea Labs" in Cinzel 700,
set as paths from the served Cinzel subset with the font's own kerning and
the Arcanum tracking, "idea" in the accent. `scripts/lib/wordmark.mjs` holds
the drawing (`WORDMARK`, and `WORDMARK_REF`, which draws the same paths by
reference where a page already carries one, so the outlines ship once) and
every page writes it: the home's navbar and footer, the guide, the language
pages, the project sheets' hud, the breadcrumbs of the hub and WorkspaceHQ and
the 404's header. "idea" takes each page's own accent through the token the
drawing reads (the teal text on the home, burgundy on the hub, cabinet gold on
WorkspaceHQ). The tokens `--font-logo`, `--logo-weight` and `--logo-tracking`
are gone from `themes.css` with the per-theme `.logo` rule: the themes no
longer set the name in three faces, and `scene/`, the hub and WorkspaceHQ no
longer type their own.

```html
<a class="logo" href="#top" aria-label="Numidea Labs"><svg class="wm" viewBox="0 0 7699 734">…</svg></a>
```

The link carries the name as its `aria-label`; `.logo .wm` in the stylesheets
sets the size. Nothing here is a placeholder any more: if the owner delivers
artwork, replace the drawing in `wordmark.mjs` (rebuilt from the font only
if the face changes) and nothing else. The Engineering `.brick` monogram
that used to sit before "Num" was removed in the 2026-10 cleanup.

**The Studio family has its own mark, on purpose.** The Studio (`/hub/`), the
world, la fabrique and their sheets use the Studio's wordmark (`.st-wm`:
"NUMIDEA LABS" in Archivo 900, "LABS" in the red text token, the kana after
it), not the Cinzel lockup: the night-shift poster's face, in the Studio's
type. Since 2026-11-24 (L-15) the Librairie uses the same `.st-wm` in every
mast (shelf, atlases, toolbox) and in its footers, linking to the site root
(`../../`), so "Numidea Labs, le site" is true; the mast keeps a separate
"Le Studio" link. At 390 the mast stays one 64 px row.

## History (removed features): adding another full design system

*Removed in the 2026-10 cleanup; kept as a lesson.* There are no
alternate sheets now; a new theme is a token block (see "Theme contract").

The pattern was: a self-contained sheet, a reset block at the top, one entry in
`THEMES` in `app.js`, one `<link media="not all">`, one line in the pre-paint
resolver, and a button in the theme menu.

## Framing: the sweep

Every `grid-template-columns` in `styles.css` (and, at the time, the
since-removed Engineering sheet) uses `minmax(0,<n>fr)`. A bare
`fr` track carries `min-width:auto` and inflates to its longest unbreakable
word instead of shrinking — 59 grids carried that fault. `repeat(auto-fill,
minmax(180px,1fr))` is correct as written and must be left alone: the `1fr`
there is already inside a `minmax`.

**The 12-column desktop grid needs an explicit default span.** At ≥1100 both
`main.wrap>section` and `.footer` become 12-column grids, but the default-span
rule read `main.wrap>section>*` — so no footer child had a span, and each one
landed in a single 1/12 track: 72px wide holding 191px of content, at every
width above 1100. Any element given `display:grid` by that block must also
appear in the default-span selector.

**Crops need an anchor.** A 16:10 screenshot cropped into a narrow portrait box
shows a meaningless slice of its middle — at 820px the Bordj Steel card read
"R L'AVENIR, ENSE". `object-position:top left` keeps the part that identifies a
site: its logo, nav and headline.

**An audit that ignores clipping ancestors reports mostly noise.** The first
sweep returned 12 faults; 9 were decoration correctly clipped by `.hero`,
`.preview` or an `overflow:hidden` parent, or elements with `display:contents`
whose rect is always zero. Any overflow assertion must walk the ancestor chain
for a clipping context and skip `display:contents` before it reports anything.

## The icon set

Eleven hand-authored SVGs, one per service. No icon library and no raster
assets — the same rule the floaters follow. The system:

```
viewBox="0 0 24 24"   stroke 1.5, currentColor, fill:none
straight runs, true circles, 45° diagonals — no freehand curves
every mark inside the 24x24 frame (asserted, not assumed)
```

They draw themselves via `stroke-dashoffset` on reveal, so each shape must be a
stroked path — a filled shape will not animate. `.glyph svg{overflow:visible}`
means a path outside the viewBox will still paint rather than clip, which hides
the mistake; the check asserts `getBBox()` sits inside 0–24 in both axes.

Each is specific to what it labels: a registration mark for L'Aperçu, a viewport
for web, three plates in register for identity, a two-into-one route for
pipelines, a scope with an off-centre reading for market intelligence, steps and
a vector for growth, a drilled tag for commerce, a ruled artboard for design,
axes and a series for data, a hub-and-four graph for knowledge systems, a pinned
die for AI tooling.

## Enclosure

Every child sits inside its container's **padding** box, verified at nine widths
from 320 to 1600. The one flagged exception was a 60px decorative glyph
reaching 6px past `.art` on the work cards of sites not yet live (removed with
those cards on 2026-10-26); `.thumb`'s `overflow:hidden` clipped it, so it was
enclosed in what actually paints. Any enclosure assertion must resolve the
nearest clipping ancestor before it reports; the check that does not will
report decoration that the design already frames.

## Fonts are self-hosted

`assets/fonts/` holds the woff2 binaries; `assets/fonts.css` holds the
`@font-face` rules. Nothing on the critical path touches a third-party host —
that is what "0 dépendance" has to mean if the title block is going to print it.

Trimmed to the subsets this site actually sets type in — **latin, latin-ext,
arabic**. Cyrillic, cyrillic-ext and vietnamese were dropped: 24 faces nothing
here is typeset in. `unicode-range` is preserved, so loading is usage-driven —
a French reader of the default theme fetches 4 files from it (Geist, Geist
Mono, Cinzel, Cinzel Decorative), and the Arabic binaries are fetched only
when a page actually renders Arabic glyphs: `ar/` takes all six. (Until
2026-10-31 the ع of the language switch, typed and marked `lang="ar"`,
brought a fifth file, 42 KB of Plex Arabic, to every French and English
visit; it is drawn now, see "The ع is drawn". The French page still fetches
that one file through the ع in `contact.vReply`, until the copy change
writes "AR" there; the English page fetches none.) 19 files, 392 KB on disk;
no visitor pays that.

**One file per family and subset, one rule per weight range.** Geist, Geist
Mono and Syne are variable fonts (their `fvar` tables say so; Cinzel, Cinzel
Decorative and IBM Plex Sans Arabic are static, one file per weight): the API
answers every weight with the same file, and it had been saved once per
weight, as byte-identical copies. The browser caches by URL, so each copy was
downloaded again: 81,928 B of repeats on every first home visit, in all three
languages. Since 2026-10-26 there is one file per family and subset
(`geist-latin.woff2`, `geist-mono-latin-ext.woff2` and so on); since
2026-10-31 there is also one `@font-face` rule per file, whose `font-weight`
is the range the site sets (`400 700`; Syne `700 800` in `fonts-hub.css`),
`unicode-range`, `font-display` and fallbacks unchanged. Until then each
weight had its own rule pointing at the same file: the browser matched them
one by one and the sheet carried four copies of one declaration (site-wide
rule count 2,262 → 2,250). The metric-matched "Geist Fallback" rules stay
one per weight, because each is calibrated to that weight's advances.

Regenerate by fetching the CSS2 API with a modern User-Agent (an old UA gets
you TTF instead of woff2), keeping only those three subsets, downloading each
distinct url() once, named by family and subset (by weight too only where the
weights are different files, as Cinzel and Plex Arabic are), and rewriting
every rule that uses it to `fonts/`. Fonts are OFL-1.1; the license ships in
`assets/fonts/OFL.txt` and must stay there.

**Every screenshot taken in a sandbox that blocks fonts.googleapis.com was
lying.** The arcanum h1 is Cinzel, but with the webfont blocked it painted in
the Georgia fallback, and the h1 box measures 256px against Cinzel's 320px.
Judging type or vertical rhythm from a run where the faces never loaded means
judging a different design. Check `document.fonts.check()` before trusting a
screenshot of type.

## The font swap must not move the page

The main sheet is `font-display:swap`. The boot script preloads the files
that set most of a visitor's first screen, each once: in French and English,
Geist (one file for every weight: 400 body, 600 headline, and the heading in
every theme but Arcanum), Geist Mono (the call-to-action's 700 included) and,
in Arcanum, Cinzel; in Arabic, Plex Arabic 400 and 600, Plex Arabic 600
latin, Geist Mono and Geist. The rest of the first screen is not preloaded:
Arcanum's Cinzel Decorative swash (and, until 2026-10-31, the ع button's
Plex for Latin visitors; the glyph is drawn now). Those rely on their
metric-matched fallback faces, which the fallback-type runs check in French
and English.

**Why not `optional`.** It would never move the page, but Chromium never shows
an optional face first requested after the page has rendered, however fast it
arrives, and this page asks for faces long after load: the theme menu
requests Cinzel when someone picks Arcanum, and the language switch requests
Plex Arabic. Measured on 2026-10-25, a face requested 1.5 s after load and
delivered within milliseconds stayed in its fallback for the rest of the
visit. Until
that day this file said the faces were `optional`, but the `@font-face` rules
had always said `swap`. The claim was never true, and the live audit caught
the shift it hid. `hub/` has no such switches, so `fonts-hub.css` is `optional`.

**Fallback faces.** Each is `size-adjust` plus ascent, descent and
line-gap overrides, calibrated against an **unadjusted twin** of the same
`local()` list. Calibrating against a generic stack instead is wrong:
`system-ui` and `local("Arial")` resolve to different files, which put Geist
12% out and left the hero lede a line short. Three rules came from the
2026-10-25 failure (fonts.css has the numbers):
- **A bold heading needs a bold fallback.** A 700 heading drawn from a regular face
  gets synthetic bold, which keeps the regular advances. Geist is ~7% wider at
  700 than at 400, so Alt-neon's French hero wrapped to 4 lines in the
  fallback and 5 in Geist: a 0.02 layout shift on the live site.
  Geist and Cinzel now have a face for every weight the site sets. Geist Mono
  needs only one (its advances are the same at every weight). Plex Arabic has
  one 400 face, uncalibrated, because Linux has no Arabic Arial to measure
  against.
- **Each `local()` list starts with one metric family.** That family is
  Arial / Liberation Sans / Arimo, Times New Roman / Liberation Serif / Tinos,
  or Courier New / Liberation Mono / Cousine. The Cinzel list started with
  Georgia, but its size had been measured on a machine without Georgia
  (against Liberation Serif), so on Windows and macOS it came out too wide.
  The Geist lists end with Helvetica Neue and DejaVu Sans, unmatched last
  resorts.
- **Geist 700 and Cinzel use the hero title's own ratio.** Geist 700's other
  copy (headings and nav in Noir and Alt-neon, prices elsewhere) would have
  made Noir's hero a line too tall. Geist 500 and 600 also carry heroes
  (Mono's, Daylight's and Engineering's) and pass on their copy ratio.
- **Android ships none of these faces.** There no fallback resolves, and the
  stacks fall through to the system fonts unadjusted. Calibrating for it
  needs a device; RELEASE.md lists it with the phone-speed work.

**`ch` is a font metric, so it is not a layout unit.** `1ch` is the advance of
"0", and Geist's "0" is 19.21% wider than the fallback's while its average glyph
is only 1.92% wider — a 17pp spread one `size-adjust` scalar cannot satisfy. All
34 `max-width:Nch` are now `em`, computed from the intended face's own "0", so
the measure is identical once the face loads and independent of which face
resolves. Do not reintroduce `ch` for layout width.

Know the limit: a single `size-adjust` cannot make *every* string wrap
identically, because it matches one number against a whole width
distribution. The first screen is what matters (a shift below it is not
seen), and `npm run audit` proves it. Its fallback-type runs load each
theme in French and English twice, once with every webfont file refused and
once with the faces, at seven widths from 360 to 1600. Every text block in
the first screen must be equally tall in both loads. Arabic is left out:
Linux has no Arabic in Liberation Sans, so there the measurement would say
nothing about a visitor's Arial. **After editing the hero copy or its sizes,
run `AUDIT_ONLY='^fallback type' npm run audit`.**

**A local audit cannot see a font swap.** Served from the checkout, the faces
arrive before the first paint, so its CLS stays 0 whatever the fallbacks
do. The fallback-type runs exist for that. `AUDIT_BASE=<live site>` shows the
real swap.

**The browser gates lay text out without hinting.** `scripts/lib/serve.mjs`
launches Chromium with `--font-render-hinting=none`, the way phones and Macs
lay text out. Without that switch, the binary decides where a line wraps.
Playwright's default headless shell, the one CI gets, rounds glyph advances
to whole pixels, while the full build does not. Arcanum's French hero at
360px ends a line 0.6px inside its box in one and wraps it in the other, so
the fallback-type runs passed locally and failed on CI's binary.

**Measure CLS with the layout-shift API, not by diffing two page loads.** A load
whose faces missed their deadline (hub's `optional` faces) legitimately differs
from one whose faces made it, and a geometric diff reports that as a failure.

## The language is resolved before first paint

**Since 2026-10-31 each language is its own page** (see "The language pages
(/en/, /ar/)" below): `index.html` is French, `en/` and `ar/` are written from
it with their dictionary, each with its own `lang`, `dir`, head and share
card, so no page ever paints in one language and switches to another. What
the head script still does before paint is route: on `/`, a shared `?lang=`
link, else a stored `numidea-lang` of `en` or `ar`, goes to that language's
page with `location.replace` before the stylesheets load (the `?lang=`
dropped, an ad's `?ref=`, `utm_*` and the `#hash` kept). `en/` and `ar/`
carry no such block (`build-lang.mjs` leaves the `LANG:fr-only` markers'
contents out of them) and no page holds its body hidden any more.

*History, kept for the lesson.* The markup was baked in French and the one
page served three languages. For a visitor whose saved language was EN or AR
the deferred `applyLang()` rewrote 194 nodes and flipped `dir` *after* the
page had painted — measured at CLS 0.63, the largest shift on the site. From
2026-08 to 2026-10-31 the bootstrap therefore set `lang` and `dir` early and,
when the baked language was not the one about to be shown, set
`data-i18n-pending` with an inline `<head>` style holding the body hidden
until app.js had done the swap, released by `DOMContentLoaded` as a backstop
(verified with app.js blocked: the page revealed, degraded to French, rather
than staying blank; with JS off the bootstrap never ran). It cost an EN or AR
visitor roughly 100–200 ms of first paint and the three dictionaries inside
app.js (28.7 KB gzipped) on every visit, which the audit of 2026-10-31 put at
the top of the phone's cost. Two of its rules still hold for any guard style
of this kind: it must stay inline in `<head>` (moved to an external sheet it
applies after the paint it exists to suppress), and its release must be
failsafe (bound to an event that fires if the script ran at all, not to a
timer).

## History (removed features): the alternate sheet must be parser-inserted

*Removed in the 2026-10 cleanup; kept as a lesson.* No theme loads
a stylesheet now, and `styles.css` holds no `html[data-theme="engineering"]`
rule; the `document.write` lesson still applies to any script-chosen sheet.

Engineering shipped as a whole alternate stylesheet. Loaded the usual way — a
`<link media="not all">` flipped by script — it is **not render-blocking**, so
the page painted in base styles and restyled when it applied: `.wrap` jumped
1190px to 1200px, CLS 0.0768 in about half of loads.

Three things do NOT make a script-chosen stylesheet render-blocking, all tested
by delaying the sheet 900ms and checking whether first-paint waited:

- removing `media="not all"` — necessary, nowhere near sufficient
- assigning `href` from a head script — this is what makes it *dynamic*, and a
  dynamic stylesheet never blocks
- adding `blocking="render"` — applies to parser-inserted elements only

What works is `document.write` of the `<link>` from the head bootstrap. It runs
while the head is still parsing, so the **parser** inserts it and rendering
waits. That is the legitimate use of `document.write`; the thing to avoid is
calling it after load. Only the theme actually in use is written, so the other
five neither download nor wait on 46KB — which they previously downloaded and
never used, because `media="not all"` still fetches.

**Layout-critical tokens belong in the render-blocking sheet.** `--max` and
`--gutter` for Engineering then lived in `styles.css` under
`html[data-theme="engineering"]`, because `data-theme` is set before first paint
and that sheet always blocks. Colour and component styling can arrive whenever.

A theme switch made by clicking is user-initiated, so its restyle is excluded
from CLS by `hadRecentInput` — appending the link dynamically is fine there. Only
the boot path needs to block.

## Stress test

What the page does past normal conditions, measured rather than assumed. The
harness pushed it through 280–3440px viewports, Slow/Fast 3G with CPU 4–6×,
resource failures, keyboard-only use, axe across all six themes × three
languages, 190 rapid interactions, forced-colours, reduced-motion and print.

**Never fade the LCP element in.** The hero plate — the largest thing above the
fold — rose from `opacity:0` with the rest of the entrance choreography. Its
image was downloaded, `opacity:1` and visible at 3.6s on Slow 3G, but the
browser did not credit it as painted until 7.5s; with the fade removed, 3.7s.
The headline, lede and plate now rise with `transform` only (`hero-rise-solid`)
and are never transparent. The smaller elements keep the fade.

**Auto-rotation is an LCP hazard.** Every deck turn before the visitor's first
interaction re-elected LCP onto the new slide — a 3.6s LCP reported as 10.8s
because the deck turned at 10.8s. Rotation now waits for any interaction
(`held.idle`); LCP is finalised at that moment, so a rotation after it is free.
A visitor who has not moved sees the first, high-priority slide.

**`filter:blur` on a fixed full-viewport layer with animating children is
re-rasterised every frame.** The aurora cost 83ms/frame *at rest* under CPU 4×
— 12fps with nothing happening — and 17ms with it gone. The softness now lives
in the gradient stops; the fields animate on the compositor. Engineering's own
`blur(90px)` override went with it. Every theme: 0% dropped frames, resting or
scrolling.

**A hidden-until-JS reveal must be gated on JS having run, not on JS being
enabled.** `.reveal{opacity:0}` was unconditional and the only thing that
un-hid it lived in `app.js`; with that file blocked — a 404, a content
blocker, a corporate proxy — 27/27 sections stayed invisible. `<noscript>`
covers JS being *disabled*, not JS failing to load. Now `html.js-ready`, set
by app.js as its first act, is the only thing that hides anything; if the page
has already painted when the script lands, on-screen content is revealed in the
same style pass that arms the gate, so nothing blinks off.

**Preload only what paints above the fold.** Five font preloads (125KB) ahead
of `styles.css` held first paint to 4.2s on a 400kbps link. Four now (96KB):
body, mono, the display serif, and Geist 600 — the headline weight in the themes
that do not use Cinzel. Dropping 600 too measured CLS 0.02 on daylight and mono:
the face landed ~170ms after layout and the hero reflowed. The preloads stay
*ahead* of the stylesheets; moving them behind produced the same shift.
(Geist 400 and 600 later turned out to be one variable file saved twice; it
is now one file, preloaded once, so the 600 weight is still there before
first paint.)

**A harness that scrolls a `scroll-behavior:smooth` document lies.** Each
`scrollTo` restarts a smooth animation, so a tight loop never actually passes
anything, and a final `scrollTo(0,0)` cancels the last one — "26 of 27 sections
never revealed" was the harness, verified by instrumenting rAF and scrollY. Set
`scrollBehavior='auto'` before programmatic scrolling.

**`--faint` was decoration by name and text by use.** Title-block labels,
indices and the sheet footer set type in it at 2.3–3.3:1. Raised per theme to
≥5:1 against every panel colour, with `--crimson-text`/`--teal-text` tokens for
accents used as text (crimson on noir was 1.9:1). Engineering's `--fg-3` and its
white-on-orange buttons likewise. Nothing on the page is set below 11px.

**Measure contrast on a settled page.** The reveal fade is 0.9s plus stagger;
axe run at 0.7s reads text mid-fade and reports the blended colour. Three
themes "failed" that way on tokens that pass.

**Engineering's `.step` grid needed explicit placement.** Three auto-placed
children in a `36px 1fr` grid put the heading in the marker column — 36px wide
holding 105px of text, wrapping one letter per line. The framing audit had only
ever run on the default theme.

**`transition:all` animates the focus ring.** Nine interactive rules used it, so
on keyboard focus the 2px outline grew from 0 over 200–300ms — instant is the
requirement, and a probe at the instant of focus saw no ring at all. Those rules
now list their transition properties; outline is not among them.

Also: `<main tabindex="-1">` so the skip link actually moves focus; the page
behind the portfolio dialog was `inert` while it was open (that dialog, the
project explorer, was removed in the 2026-10 cleanup); a print stylesheet
(ink-safe palette, decoration off, gradient type as solid ink); the validator's
15 findings cleared. Slow 3G FCP 4.2s→3.6s, LCP 10.1s→3.8s; Fast 3G LCP
3.0s→1.4s; 190 rapid theme/language/modal/resize interactions: +0.0MB heap,
+0 listeners.

## Second full audit — what it still found

**`transition:all` and the focus ring.** Nine interactive rules animated the
outline in from 0 over 200–300ms. A `transition-property` list now excludes it —
placed at the *end* of each sheet, because any later `transition` shorthand
resets the property list back to `all` (the first attempt, placed early, changed
nothing). The old Engineering sheet restated it for the same reason.

**A token name that means two things.** Project cards set an inline RGB triplet
for `rgb(var(--…))` fills; the old Engineering sheet (removed in the 2026-10
cleanup) used the same name, `--accent`, as a whole colour, including in its
`:focus-visible` outline. Inside a card that outline
became `2px solid 95,214,134` — invalid — and the project links had no focus
ring at all. The card triplet is now `--brand`. A custom property is a global
name; two sheets may not use one for two types.

**Preloads are language-aware and script-written.** The preload scanner requests
static `<link rel=preload>` before any script runs, so document order cannot put
an Arabic visitor's faces ahead of the Latin ones. All four are now written by
an early inline script from the saved language. Latin text on an Arabic page is
the logo and the project names, set in Geist 600 — leave that out and the logo
widens 6px when it lands (CLS 0.03 at 1024px).

**Chrome scores a shift for a box that existed and moved, visible or not.** The
language hold as `visibility:hidden` and as `opacity:0` both measured the same
CLS through the text swap. `display:none` gives the page no box to have moved:
it lays out once, in the right language.

## The other three pages

`index.html` is not the site. An error scan across all four pages found the
render-blocking third-party font link — the one whose removal from `index.html`
took first paint from 13s to 0.3s when the host is unreachable — still present
on `404.html`, `hub/` and `scene/`. Every family `404.html` and `scene/` asked
for was already in `assets/fonts/`, so both now use the local sheet. `hub/` uses
Syne and Space Mono, which are not self-hosted, so its link stays third-party
but is loaded `media="print"` + `onload` and can no longer hold the page.
(Both were self-hosted soon after, see "The hub's faces are self-hosted too";
Space Mono left the site with the hub's rebuild on 2026-10-28.)

Also found there: `scene/` had an `<h1>` and a link that only JavaScript ever
filled, so with JS off the page carried 64 characters and a screen reader had
nothing to announce (both are seeded from the first card now, then rewritten at
runtime); `404.html` had no heading and no landmark at all; and `hub/` and
`scene/` declared no favicon, so every visit logged a 404 for `/favicon.ico`.

**Whatever is verified for the main page is not thereby verified for the
others.** Run the checks against all four.

## The anti-slop sweep

The generic layer came off all four pages. What stays is the drafting identity —
the construction grid, the title block, dimension lines, the real client
screenshots, the hand-drawn icon set. What went was the vocabulary any generated
page arrives with:

- **Gradient-filled text.** Five uses, including the primary headline. Not only
  the loudest "generated" tell in the set — `--grad-text`'s own stops measure
  **2.7:1 on noir and 3.1:1 on daylight**, under the 4.5 floor, on the largest
  text on the page. **axe reported zero contrast violations the whole time**:
  gradient-filled text computes as `color:transparent`, so the rule skips the
  node. A clean axe run does not mean the type is legible.
- **Perpetual motion.** 31 infinite animations across the four pages — drifting
  colour fields, bobbing geometry, spinning icons, pulsing dots, blinking
  carets, a sweeping "glitch" bar. Now **zero**: nothing on any page animates
  forever. Two of them were also layout bugs: the hub's identity scramble
  reflowed its own `<h1>` every frame (**CLS 1.16**), and the glitchbar animated
  `top`, a layout property.
- **The aurora**, three colour fields under every page, and the neon bloom on
  buttons and chrome (a 32–40px glow became a hairline ring).

**Flattening a gradient changes what the text sits on.** Dropping
`--grad-blood` from the primary button left near-white on arcanum's gold at
**1.67:1** — the gradient's dark end had been carrying the label. Each palette
now states its own `--on-crimson`, because there is no single answer: ice on
noir's red is 5.73:1 and 2.68:1 on arcanum's gold.

**Regex is the wrong tool for CSS.** Two sweeps here damaged the stylesheet —
`[^}]*\}` stops at the first inner brace of an `@keyframes` block, which left
nine orphaned closing braces the first time and a fragment that silently killed
the next rule the second (`.frame-cap` lost `position:absolute` and climbed to
the top of the portrait). Remove rules by matching braces, and check the balance
before believing the result.

**Reserve the axis that actually varies.** The hub's cycling heading was fixed
by `min-width:20ch` — wrong axis. It blew the box to 1247px and left the shift,
because what varied was the *wrap count*. Two lines of its own line-height was
the fix.

## Every page needs its own preloads

`index.html` had them; `404.html` and `scene/` had none at all, so every face
arrived after first paint and the swap resized the centred content — 404's
`<main>` jumped 420px to 474px. Each page now preloads exactly the faces it
paints in, and the paths are relative to the page (`../assets/fonts/` from
`scene/`, which one missing `../` turned into a 404 the run caught).

**Content that JavaScript fills must be seeded in the markup.** Scene's title
block shipped five empty label spans and grew 102px to 141px when the script
filled them; its callout link used `[hidden]{display:none}`, so on the one sheet
with no live URL the box left the flow and moved the callout ~40px every time
that sheet came round. Labels are seeded now and the hidden link keeps its box
(`visibility:hidden`) — `[hidden]` still keeps it out of the a11y tree and the
tab order.

**Reserve for the longest case, on the axis that varies.** Scene's callout
needed three: the copy (43–86px across sheets), the project name (one sheet
wraps to two lines), and the link. Reserving one and re-measuring found the
next.

**A sweep is only as wide as the files it reads.** The anti-slop pass covered
`assets/styles.css` and missed the `<style>` block inline in `404.html` — which
still held the last gradient-filled string on the site and a `34ch` width, both
of which the pass existed to remove. `hub/` kept four `ch` widths for the same
reason. Grep every stylesheet *and* every inline block.

## 404 keeps the shared sheets

`404.html` loads the site's three stylesheets (`fonts.css`, `themes.css`,
`styles.css`), about 224 KB raw before gzip and before staging strips the
comments, for a page of one heading, one line in three languages and a link.
The audit of 2026-10-31 asked whether it should carry a trimmed sheet of its
own; the answer is no, for three reasons that outweigh the bytes:

- a visitor who lands on it has almost always come from a page that already
  cached the three files (a mistyped or stale link within the site), and
  goes to the home page next, which needs them anyway;
- the theme contract (`themes-check.mjs`) and the audit's three-sheet
  assertion (the 404 two folders down must load its three sheets from the
  site root) read the themes from those same files, so the 404's palette
  cannot drift from the site's;
- a fourth sheet would be a second copy of the rules to keep in step, by
  hand, for the page nobody designs for.

What it does not keep: a font it does not paint in. Its inline Arabic line
and the sr-only Arabic span still fetch two Plex Arabic files on a French
visit (about 88 KB), listed by the audit's Arabic-font check for the next
change to judge (IMPROVEMENTS F25).

## The ع is drawn

The language switch's Arabic glyph is an isolated ʿayn (ع) drawn as one
stroked path (`scripts/lib/ayn.mjs`; the same markup in `index.html` three
times, the scene hud and the legal template), `aria-hidden`, sized by the
stylesheets' `.lang .ayn` rule (`.95em` on the text's baseline; the `width`
and `height` attributes are the no-stylesheet size). The control keeps its
`aria-label` «العربية (ع)» and carries no `lang="ar"` any more.

Typed and marked, the one letter cost 42 KB: `styles.css`'s `[lang="ar"]`
rule set the Arabic face on it, so every French and English visit fetched
`ibm-plex-sans-arabic-400-arabic.woff2` for a 12px glyph. Verified on
2026-10-31: `en/` requests no Plex Arabic file; `ar/` requests all six; the
French page still requests the one file through `contact.vReply`'s
`<span lang="ar">ع</span>` (with that span as "AR" it requests none, proven
by routing page and dictionary), which the copy change replaces. The audit
lists, report-only until then, every page in another language that fetched
an Arabic file; the gates pass flips the list into a failure once the French
page is clean. One nuance: with `lang="ar"` gone, the label «العربية (ع)» is
read by the page language's voice; a translated label through
`data-i18n-aria` is the copy pass's option.

## The hub's faces are self-hosted too

Since the character bible (56f29c1, 2026-11-05) the hub sets five faces, all
self-hosted: Archivo, Permanent Marker and Yuji Syuku (NL Brush, since 2026-12-04; Noto Sans JP before) from its own subsets
in `hub/fonts/` (`@font-face` at the top of `hub/style.css`, `font-display:swap`,
licences beside the files; see "hub/" below), and Geist and Geist Mono from
`assets/fonts-hub.css`, the main site's own files, so a visitor who comes
from the studio has them cached. The page preloads Archivo, Permanent Marker
and Geist latin. **No page on this site makes a third-party request.**

What follows is the sheet's history. `assets/fonts-hub.css` loads
render-blocking, like any first-party sheet. It first held Syne and Space Mono. Since the hub's rebuild of 2026-10-28 it
sets Syne (700, 800) for display, Geist (400, 500) for text and Geist Mono for
labels; Geist and Geist Mono are the main site's own files, so a visitor who
comes from the founder card has them cached. Space Mono's four files left the
repository the same day (F16, 64,884 bytes): nothing loaded them any more.
Trimmed to latin and latin-ext (hub sets no Greek, Cyrillic or Vietnamese),
every face `font-display:optional`. Each family is one variable file per
subset, so the six files are 133 kB, and since 2026-10-31 one rule per file
with a weight range (Syne `700 800`, Geist `400 700`, Geist Mono one rule)
instead of one per weight. The page preloads the two latin files only. It
used to preload latin-ext as well, 16 KB for one glyph: "Kūro" was in the
copy, and without the file the ū came from the fallback in the middle of the
word. Since 2026-10-31 the page writes the name as `Ku&#x304;ro` (u + U+0304,
which the latin subset carries; HTML comments keep "Kūro"), so no latin-ext
request is made at all, measured.

(The two lessons below come from the hub before its rebuild of 2026-10-28;
the character bible's cover still sizes "Yasser." from its own column, at
22cqw, 6216ec9.)

**A fallback font hides how wide the real one is.** Every size on hub had been
tuned against the metrics of whatever the system substituted for Syne. The real
face runs roughly twice as wide, so both display headings overflowed the moment
it loaded: the identity wanted 1465px in a 739px column and was clipped behind
the portrait, and the section heading put 223px of horizontal scroll on the page.
Nothing was wrong with the CSS — it had simply never been measured against the
font it names.

**Viewport units cannot size a column that does not track the viewport.** The
identity column is *narrower* at 1280 (585px, two-up with the portrait) than at
768 (707px), so no `vw` clamp fits both. Both headings size from their own column
with `cqw` (`container-type:inline-size` on the parent), which is exact at every
width and needs no breakpoints. It also matters that these identities are
unbreakable tokens — `VOIDSPLUNKER.std`, `EVERY&nbsp;WORLD.` — with nowhere to
wrap, so the type must fit or it overflows.

## The background

A construction grid, not a pattern. 64px hairlines masked to fade out by ~76%
of the viewport height, so the sheet is established at the top and gone behind
body copy. It replaced a honeycomb tile and a soft-light film grain: noise over
a page that is otherwise precise reads as a rendering fault rather than texture.
The atmosphere behind it is two radial gradients (a brass crown, a deep floor),
down from four that overlapped into a single haze, and the aurora sat at .18
(it was later removed in the anti-slop sweep).

## CSS traps this codebase has actually hit

Each of these shipped at least once and was found by measuring, not by looking.
Check for them before trusting a visual pass.

- **A grid item with auto inline margins collapses to zero if all its children
  are absolutely positioned.** Auto margins suppress grid's default `stretch`,
  so the item falls back to fit-content width — and absolute children
  contribute nothing to that. `.hero-deck` had `max-width:440px;margin:0 auto`
  under 960px and rendered 0×0 on every phone, while its caption pill, still
  absolutely positioned, landed on top of the hero buttons. Use an explicit
  `width:min(100%,<max>)` with `margin-inline:auto` instead.
- **A zero-size box passes every overlap test.** The bug above survived an
  automated sibling-overlap scan because a 0×0 rect intersects nothing. Any
  layout assertion needs a companion "is this element actually non-zero" check.
- **HTML `width`/`height` attributes beat `aspect-ratio`** unless `height:auto`
  is also set. Cost us 363×800 hero images twice, in two different rebuilds.
- **A later `padding` shorthand silently clobbers an earlier `padding-inline`.**
  Use `padding-block` when the inline padding is doing full-bleed work.
- **Reading an element's rect while animating it feeds your own offset back
  into the next measurement.** See the ambient layer notes above.
- **A bare `1fr` grid track carries `min-width:auto`**, so it inflates to the
  longest unbreakable word instead of shrinking. `AlmaFlowClim` and
  `applications` pushed card bodies ~30px outside their own cards at 280px,
  where `overflow:hidden` amputated them. Use `minmax(0,1fr)` in any grid that
  has to survive a narrow screen.
- **`justify-content:center` on an overflowing flex column pushes content out
  of BOTH ends**, and the overflowing top is unreachable — `scrollTop` stays
  pinned at 0. The mobile menu lost two links and the language switcher this
  way in landscape. Use `safe center`, and always pair a full-screen overlay
  with `overflow-y:auto`.
- **`overflow:hidden` nullifies a flex item's automatic minimum size**, so it
  becomes the one item that absorbs all the shrink. The language pill
  collapsed from 46px to a 2px sliver with its 44px buttons clipped inside it.
- **A `z-index` on an ancestor caps every descendant.** `.wrap{z-index:1}` and
  `section{z-index:1}` meant the explorer dialog's `z-index:300` lost to the
  navbar's `100` — and the nav links intercepted clicks *through* the open
  modal. Overlays belong as direct children of `<body>`. (The explorer was
  removed in the 2026-10 cleanup; the rule stands.)
- **A `clamp()` whose `vw` coefficient is small never engages on a phone.**
  All 25 fluid declarations here sat at their minimum from 280px to ~700px,
  because the floors were written as desktop minimums — a 42px headline on a
  280px screen. Anchor the ramp between two real viewport widths (360→1440)
  so it interpolates across the range you actually ship to.
- **Width is the wrong query for touch.** An iPad in landscape is 1024px wide
  and correctly gets the desktop nav, but it is still driven by a finger.
  `@media (pointer:coarse)` catches it; no width query ever will.

## The desktop grid

`main.wrap > section` is a **twelve-column grid** above 1100px, and everything
snaps to it. Before, each block was left-flush with its own arbitrary
`max-width`, so the right edge landed on six different values (725, 893, 928,
1008, 1108, 1272px) — nothing shared a rhythm, which is exactly what reads as
"stray components scattered about". Right edges now fall on grid lines.

Section headers are two-column: title in columns 1–6 (1–5 above 1500px), lead
paragraph in 8–12, bottom-aligned to the headline. That single change is what
stops a wrapped headline sitting beside half a screen of void.

`--max` is `min(1580px, 93vw)`, not 1200px. At 1920 the old value left **43%
of the screen as empty margin**; it is now 24%. The cap stays, though — past
about 1600px a text column stops being readable, so wide screens get margin by
intent rather than by neglect.

Content spans worth knowing: `.faq-list` runs two columns; `.preview` splits
identity-left / argument-right so the signature card doesn't repeat the page's
own mistake at card scale, and the Aperçu's path runs under both halves as a
row of its own, five steps abreast with the line horizontal (the marker sits
ABOVE its copy, or the line strikes through the titles).

## The first screens (2026-11-28)

*The home* opens on a **temporary hero** (`section.offer.hero-pro`, marked TEMPORARY HERO in index.html until the
owner sends his hero idea): realistic and professional, no character. The offer's sentence is the h1, then the
lede, the two buttons (Aperçu, WhatsApp), the terms, the proof as chips (`proof.line`) and one delivered client
site in a browser frame with a hard drop (Bordj Steel's home page, a still capture, no carousel), linked to its case
page. One column on a phone; from 960px the words on seven tracks and the frame on five. It keeps the offer's
classes, so design-check's offer checks, build-tarifs' WhatsApp button and build-lang's baking read it unchanged.

*The Studio* (`/hub/`) opens on the **game menu** (`assets/menu/`, `assets/kit/`), moved there from the home the
same day: the owner wants the gamified intro on the workshop's intro, not on the first page. Its words are the
Studio's `menu.*` keys (the home's strings by `@home:`, so one wording), its card « L'Atelier » is « L'Aperçu »
there (#preview), Tarifs and Travaux point at the page's own #pricing and #work, and the language switch
rewrites it in place (`numidea:lang`). The Studio's former hero stands under it as an intro band (`#intro`), with
the page's one h1 and the rig. The arrival sting is held off (`mf` in the head script, `.nl-menu` in app.js);
the rig's replay control still plays it.

## The hero as a drafting sheet

*Removed on 2026-11-27 (owner decision: the game menu, `assets/menu/`, is the
home's first screen and replaces the hero); kept as history. What the hero
alone said (the h1, the lede, the two ways in, the terms) is the band under
the menu, `section.offer`. The 404 page still wears the frame's brackets and
the dimension line; the footers wear the line.*

The hero is a **title block** in the `scene/` dialect, not a marketing header:
a sheet frame with corner L-brackets, a dimension line under the headline
annotated with the workshop's real coordinates (36°04′N · 4°46′E), and a
five-field block along the bottom edge carrying values that are all true and
checkable — 0 dependencies, no build step, FR·EN·AR with native RTL, an 18s
GitHub Actions deploy, and a status field that reads "4 / 7 en ligne".

Real drawing sheets put the title block as a strip along the bottom, not a
corner box; on a hero-width canvas a corner box would simply be lost. It
reflows 5 → 2 → 1 columns.

`--nav-h` must be MEASURED, not assumed. It read 88px while the navbar was
actually 72px at desktop, so the sheet frame's top edge and both upper corner
brackets — the entire point of the frame — were painted underneath the navbar
and never seen. The token exists precisely to stop that drift; it only works if
someone checks it against the rendered box.

## The hero plate

*Removed on 2026-11-27 with the hero; kept as history. The four client sites
it turned stand in the proof strip and the work rows (`#work`), each with its
capture, its sheet and its live link. The deck in `app.js`, its rules in
`styles.css` and `PLATE_ORDER` in `scripts/build-lang.mjs` are gone.*

The hero used to be the stock template: copy left, three static thumbnails
fanned right. It showed three of the sites at a size where nothing was
legible — the studio's strongest asset used as texture.

It is now **one live site at a time, big enough to read**, cycling five: the
four delivered client sites (Bordj Steel, Alliance Travel, Nomara Voyages,
AlmaFlowClim) and the Glaive Store portfolio demo, which is captioned "Démo
portfolio" and is never presented as a client. Each slide carries the real
name, category and URL. Rules that matter:

- **Wipe, never cross-fade.** Two flat UIs dissolving through each other is a
  smear; a hard edge with a bright leading rule keeps both razor sharp. Same
  principle `scene/` is built on. The image swaps at the midpoint, hidden
  behind the bar.
- **All five captions live in the DOM**, one shown at a time, each with its own
  `data-i18n`. The rotator toggles a class and never touches translation, so
  `applyLang` keeps working untouched and it degrades to a static first slide
  with JS off.
- **Pausing is a latch, not a timer state.** Clicking a rail tab re-arms the
  interval — but the pointer is already inside the component at that moment, so
  no fresh `pointerenter` will ever fire to pause it again, and it resumes
  rotating under someone who just chose a slide. `held.hover/focus/hidden` is
  consulted every time the timer is armed.
- **Only the first slide is in the DOM at load** (since 2026-10-31). It keeps
  `fetchpriority="high"` and no `loading` attribute: it is the LCP candidate.
  The four others wait in `<template id="plate-more">` and app.js's
  `unfold()` clones them into the plate from the deck's `wake()` (the first
  pointer move or down, key, scroll, touch or wheel) and from `go()` (a rail
  pick), never src-less `<img>`s, which the audit counts as broken. Before,
  138 KB of slides nobody had asked for loaded ahead of the first screen,
  and the deck never turned before an interaction anyway. Each slide names
  two files in a `srcset` (`<slug>-720.webp 720w`, `<slug>.webp 1280w`) with
  a measured `sizes` (91vw below 961px, 31–40vw above, written as 50vw), so
  a 390px phone at 2x takes the 720 file. Re-measure `sizes` after any
  change to the hero grid.
- *Removed in the 2026-10 cleanup; kept as a lesson:* the old
  Engineering sheet restyled the plate in full rather than letting it
  inherit; otherwise the base sheet's crimson, rounded card and CRT scanlines
  leaked into a surface that owned none of them. Now the plate reads tokens
  and every theme gets it for free.

## Iconography

The service marks are **geometric constructions on the hexagonal motif the
page is already textured with** — an aperture, a compass vesica, an
escapement, an astrolabe, a lattice — not stock pictograms. They were a house,
a browser chrome, a gear and a shopping bag, which belonged to no identity at
all.

Every mark drives at least one animation hook, so the set has life rather than
sitting inert: `.spin` (rotor), `.sweep` (radial arm), `.gem` (pulsing
diamond), `.r2`/`.r3` (radiating rings). Keep `pathLength="1"` on every
drawable element — the stroke-dasharray draw-on depends on it.

## Responsive system, 2026-11-28

The owner's mobile survey (2026-11-28), integrated on 2026-11-29. Seven rules; « Breakpoints » below records how
each page applies them and the few measured fits.

1. **One scale.** Phone under 600px, tablet 600-959px, desktop from 960px. A component changes layout at 600 and
   960 only; inside a band a block keeps its row, its side and its order, and once hidden it stays hidden at narrower
   widths. Small type and spacing steps may use `clamp()`, a narrow-phone step or a container query on the
   component's own width (a button taking two lines in a narrow stub). Never switch on aspect ratio or orientation.
   Measured fits outside 600/960, each recorded below: the home header's link fold (1280), the Studio bar's fold
   (1160), la carte's four cards a row (1200), the shelf's head beside the books (1100) and its bar's full links (1440).
2. **The Studio's game menu on a phone** is the « Layout grid v2 » column (at most about 400px): the name, Yasser full
   length (never cropped), the speech banner right under him, Tarifs and Contact first as the two bigger cards, then
   Travaux, L'Aperçu, La Lanterne, La Bible, the replay centred at the bottom. Nothing changes sides.
3. **Tablets have their own design**, the same held either way: on the Studio hero, Yasser centred under the name,
   the speech under him, the six cards in two columns with Tarifs and Contact on top. Every other page gets a
   tablet layout of its own (not the phone stretched, not the desktop squeezed) that a rotation does not reshuffle.
4. **Card sets on a phone:** six or fewer (client cases, portals, tiers, price tables) stack; only long collections
   (the Lab's 35 pieces, the bestiary and the like) ride a sideways rail, with a visible « n / N » counter and a peek
   of the next card.
5. **Tiers** read Essentiel, Studio, Moteur at every width; on a phone Studio is open and highlighted.
6. **The language offer** (« English » / Arabic) is one inline, closable row at the top of the page, in the flow, at
   every width: never floating, never over content, no extra fixed bar.
7. **The Lanterne on a phone** follows the « Lantern Courses » 390x844 frames: the passport tree scaled to fit with a
   numbered list of its branches under it; the night stall's three phone hotspots (lantern, Kūro, book) with the
   evening slip back in the lantern; the route as one vertical path listing every step by its full name.

The 5 s motion cap and the still reduced-motion state hold in every band.

## Breakpoints

**One scale (owner's survey, 2026-11-28).** Phone under 600px, tablet 600-959px,
desktop from 960px. A component switches layout at 600 and 960 only (the
header alone also folds its seven links under 1280, where they do not fit);
tiny type and spacing tweaks may use `clamp()` or a narrow-phone step. Never
switch on aspect ratio or orientation. Inside a band a block keeps its row,
its side and its order; once hidden it stays hidden at narrower widths. Sets
of six or fewer (cases, portals, tiers, price tables) stack on a phone; only
long collections ride a rail, with a visible `n / N` counter and a peek. The
navbar is sticky in the flow (never placed by an animation) and solid. The
language offer is one inline, closable row at the top of the page.

`960px` is the mobile boundary — the structural collapse and the mobile pass
fire together. They used to be split (960 and 720), leaving a 240px band that
got single-column *desktop-sized* components: measured 14292px tall at 721px
against 9255px at 719px, so crossing the breakpoint upward made the page 55%
**taller**. That band is iPad portrait, iPad Air, and every large phone in
landscape.

Height matters as much as width. A phone in landscape is ~390px *tall*, so
`@media (max-height:560px)` carries the short-viewport rhythm, and `scene/`
abandons its stacked layout entirely in landscape — the stack needs 432px of
budget in a 390px viewport and no plate size can rescue it.

`--nav-h` is the measured navbar height. Hero top padding and
`scroll-padding-top` both derive from it, so the three can never drift apart.

**The Studio's game menu (/hub/ hero) by band (owner's survey, 2026-11-28).**
Phone: the site-menu « Layout grid v2 » column (at most 400px): the name, Yasser
full length (the 440px drawing, never cropped), the speech banner right under
him, Tarifs and Contact as the two bigger cards, then Travaux, L'Aperçu, La
Lanterne, La Bible, replay centred. Tablet: the same column wider, the cards in
two columns that keep the desktop sides (Tarifs, Travaux, L'Aperçu on the start
side; Contact, La Lanterne, La Bible on the end side). Desktop: the 1280x800
stage, scaled. The bands read the width only, so a tablet shows the same menu
held either way, and nothing changes sides between bands. The Studio's bar folds
its links under 1160 and la carte shows four cards a row from 1200: both are
measured fits, like the home header's 1280. The intro under the menu shows no
second large Yasser below 960 (Kūro, the mood and the replay stay). A section head sets its lead beside
the title from 960 at every desktop width (2026-11-29: it dropped under the title near 1030).

**The Librairie Lanterne by band (owner's survey, decision 7, 2026-11-28; the
« Lantern Courses » 390x844 phone frames).** Under 960 the passport tree fits its
box, each branch numbered at its tip, with a numbered key of the eight atlases
under it (links, each with its count); the route is one vertical path listing
every stop by its full name and « n / N » (a long atlas lists the act on show,
the acts as chips). The night stall on a phone shows the crop's three rings
(lantern, Kūro, book; 46px, 9px apart at 320) and tonight's slip is in the
lantern; a tablet shows the whole painting above the game, a desktop beside it.
Hero titles never grow as the screen narrows (40-44px under 960). The shelf's
books stack on a phone, go two to a row on a tablet (an odd last one across
both) and three from 960; the shelf's head moves beside the books from 1100 and
its bar keeps « Commencer un cours » from 1440: both measured fits.

## Generated illustrations

`assets/illus/` held 13 monochrome rasters (248K total) drawn as white line
art on pure black; six remain, the FAQ's (`faq1`–`faq6.webp`, lossless WebP
since 2026-10-31, 59 kB for the 67 kB of the PNGs they replaced). The
others left with the sections that used them, the hub's four marks last
(2026-10-28). They are applied as **CSS luminance masks over
`currentColor`**, never as `<img>`:

```css
.ill{background:currentColor;
  -webkit-mask-image:url(illus/x.png);mask-image:url(illus/x.png);
  -webkit-mask-size:contain;mask-size:contain;
  -webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;
  -webkit-mask-source-type:luminance;mask-mode:luminance}
```

One asset therefore re-tints itself across all six palettes — teal on
arcanum, orange on engineering — instead of shipping six copies. Keep both
the `-webkit-mask-source-type` and `mask-mode` lines; older WebKit only
honours the first.

**Size is the whole problem.** These are detailed technical renderings, not
glyphs. Below roughly 90px they collapse into illegible smudges. Three
placements were built and torn out again before this landed:

- FAQ summary rows (34px) — unreadable. The figure moved into `.faq-a`, the
  open answer panel, at 92px, where it also belongs semantically: it
  illustrates the answer, not the question.
- hub footer column headings (18px) — unreadable, and there was no room to
  grow. The four hub marks became `.lgroup` headers in the archive grid at
  60px, which also gave that flat 18-tile list the grouping its source
  comments had always described. (The marks and that grid left with the
  hub's rebuild on 2026-10-28.)
- `#how` step tiles beside the copy (86px) — legible but cramped at the 3-up
  breakpoint. The tile then sat *above* the text there via
  `grid-template-areas`, at 124px. (The method section itself left the page
  on 2026-10-26; its steps are told in the Aperçu card.)

Regenerate rather than shrink-to-fit: `faq3`, `hub-design`, `hub-dev` and
`hub-studio` were re-prompted for "large simple readable silhouette" after
the first pass produced scenes too busy to survive downscaling. (The three hub
marks are gone; `faq3` remains.)

Pipeline: `sharp().resize(512).greyscale().linear(1.9,-38).png({palette:true,
colours:16})`. **Check polarity after every batch** — one render came back
inverted (mean luminance 242/255) and masked to a solid block. Assert the
output mean is low before writing.

Every figure lives in a fixed-size box, so a late-decoding PNG has nothing to
reflow: measured CLS stays 0.0000 on index. They are `aria-hidden` throughout,
and `@media print` drops them — the mask's backdrop is a `background`, which
printers discard, leaving an empty bordered box.

### Two traps this cost time on

`file://` blocks masks exactly as it blocks fonts (`net::ERR_FAILED`, no
console error). Any harness checking mask rendering **must** serve over HTTP
or it will report a working mask as broken.

Wrapping step copy in `.step-body` broke the old engineering sheet (since
removed) silently: it
placed `.step h3,.step p` with `grid-column:2`, and those were no longer grid
children. When a component's children are re-parented, grep every stylesheet
for rules that place them — `grid-column`, `grid-area`, `:nth-child`.

## Text tokens vs fill tokens

Every palette defines two versions of its accents: `--teal` / `--crimson` are
**fills** (borders, glows, icon strokes, chips) and `--teal-text` /
`--crimson-text` are **text**. Never set `color:` from a fill token.

The bug hides in opposite directions, which is why it survived so long:

- `--teal` as text looks fine on every dark palette (where `--teal-text` *is*
  `--teal`) and fails on Daylight (`#0A9C8E` on white, ~3.4:1).
- `--crimson` as text looks fine on Daylight and fails on the dark palettes —
  `.tl-date` measured **1.05:1** on Noir. `--crimson-hi` is a hover highlight
  and is never text either.

49 rules were corrected in one pass with a lookbehind that matches a bare
`color:` property and leaves `border-color` / `background-color` alone.

**Per-project colour as text** (`--brand` on the index, `--acc` on scene/)
cannot be guaranteed legible on an arbitrary palette. Mix it toward the
palette's own ink: `color-mix(in srgb, rgb(var(--brand)) 55%, var(--ice))`.
`--ice` is the foreground in every theme — light on dark palettes, dark on
Daylight — so the hue stays the client's and the contrast becomes the theme's.

## No literal palette colours in shared rules

A shared rule that hard-codes a colour is a rule that is correct in exactly one
palette. Three of these were found by the sweep, each now a token:

- `--band` — the wash behind every `.band` section was literal navy at 34%,
  turning Daylight's white page mid-grey-blue under teal text (1.55:1). It had
  been patched once before, but only for `[data-variant="b"]`. (The A/B/C
  variants were removed in the 2026-10 cleanup; `themes-check`
  now fails on any `[data-variant` selector in `styles.css`.)
- `--shade` / `--shade-k` — every card shadow was literal black at .8–.92.
  Invisible on a dark ground; a grey smear under every card on a light one, and
  the hero plate's shadow fell across its own caption (2.95:1). Shadows keep
  their individual strengths: `rgb(var(--shade) / calc(.85 * var(--shade-k)))`.
- The estimator readout and service tiles used literal arcanum navy.

Hub and Scene each carry their own palettes and had never received the
`--faint` fix the main sheet got long ago (2.83:1 and ~3.2–4.0:1).

## RTL

The ambient glows in `body::before` are placed for the LTR layout. In Arabic
the layout mirrors and the glows did not, so the text column and logo sat on
the warm glow. `html[dir="rtl"] body::before{transform:scaleX(-1)}` mirrors all
six palettes at once; the layer is a fixed field of gradients with nothing
directional in it, so the flip is exact.

Letter-spacing on Arabic: Chromium renders tracked and untracked Arabic
identically (it suppresses tracking on cursive scripts, per the CSS spec), but
Firefox was never verified, and if it applied the tracking, connected letters
would pull apart. Settled now: Arabic sets no letter-spacing outside the Latin
logo (`html[dir="rtl"] body :not(.logo, .logo *){letter-spacing:0!important}`). See
"Arabic conventions" below.

## Thumbnails

`.proj .shot` is overscanned to 124% height for its parallax drift, so
`object-fit:cover` crops ~42px off each side. Centred, that cut every
left-aligned headline mid-word ("e monde, uidé et rganisé"). The anchor is
**per site** — wherever its logo and headline actually sit: top-left by
default, top-right for Nomara (RTL), top-centre for Bordj Steel (centred).

Every capture exists in two sizes since 2026-10-31, both written by the
capture scripts: `assets/previews/<slug>.webp` (1280×800) and
`<slug>-720.webp` (`npm run shots`); `assets/work/<slug>/d<n>.webp` (1440)
with `d<n>-720.webp`, and `m<n>.webp` (780) with `m<n>-416.webp` (`npm run
work:capture`; the phone frames are at most 208 CSS px, so 416 serves them
at 2x, and a 720 copy of a 780-wide file would be a near duplicate). The 35
small variants committed that day were derived with sharp from the
committed captures (quality 80), no live site recaptured. The work cards'
thumbs name both in a `srcset` whose `sizes` is the measured layout: 91vw on
phones, a 232px strip beside the text at 600–699px, 44vw (the wide card
91vw: two stacked columns, the wide card across both) at 700–960, 44vw (90vw)
at 961–1099, 28vw (57vw) from 1100px; the scene's frames likewise
(main 86vw to 999px then 55vw capped at 743px, pages 86vw to 699px then
28vw capped at 371px, phones 39vw to 599px then ≤202px, 196px from 1000px),
and the scene banner's 76px boxes paint the 720 previews. Check 3 holds
every `srcset` candidate to its file's real width. On 2x desktops the
scene's main and page frames still take the 1440 files, by design.

Do not put `data-parallax` on an element inside a tight `overflow:hidden` card.
The founder avatar drifted upward and was sliced off by its own card's top edge.

## `npm run sweep`

Measures what is actually painted. It renders each page twice — once to
collect every text run, once with all text transparent — and samples the real
background under each run from the second render. That sees gradients,
textures, translucent panels and parallax fields; a declared-colour check sees
none of them. It self-hosts, covers all six themes × FR/AR plus hub/, scene/
and 404, and exits non-zero on any failure.

Visible text counts whatever its accessibility-tree state. The pictures
(charts, the estimator) are `aria-hidden` beside their text equivalents, but
their labels are still read by eye, so they must meet
4.5:1 like any other text; until r3 the sweep reported them as notes and
could not fail on them. Only an element marked `data-decorative` is exempt.
Pages render with reduced motion, so a picture app.js would hold back for
its entrance (`.vz-arm`, some of it at opacity 0) is measured as drawn.

It took 549 flagged → 0, but **most of the first 549 were the harness, not the
site**. Every one of these produced confident, wrong results before it was
caught — verify before you fix:

- `color-mix()` serialises as `color(srgb r g b)` with **0–1** channels.
  Parsed as 0–255 it reads as near-black, and correct labels "fail" at 1.2:1.
- Text clipped by an `overflow` ancestor is laid out but never painted, so the
  sampler reads whatever lies underneath. The collapsed CV panel produced ~21
  false failures per theme; it is now audited open, as people read it.
- Lazy images race the screenshot. Thumbnails "went blank" in five themes in a
  pattern that changed from run to run — random is the tell. Force
  `img.decode()` before capturing.
- `pkill -f <pattern>` matches the shell command that contains the pattern and
  kills itself (exit 144).

When two tools disagree, look. axe caught one failure the sweep missed (the
retainer line, at 4.49:1); the sweep caught hundreds axe's sampling did not.

## The gates

Eight commands, all green before a push:

- `npm run check` — `scripts/check.mjs` (repo invariants: the three
  dictionaries' parity and coverage on the six language pages, asset
  references with every `srcset` candidate's width, stamps, the deploy set
  and sitemap, the generated pages (scene/, en/, ar/, the guide's three)
  against their generators, prices against `PRICE_MODEL` on the home and on
  the guide, legal gating, one contact address; the Content-Security-Policy
  meta (16), every published file under its folder's or its own byte
  ceiling, the share cards ≤ 300 kB, the set under its total and no two
  published files alike, licence texts aside (17), SEO and structured data
  (18)) plus `scripts/themes-check.mjs` (the theme contract, read on every
  consumer sheet, `tarifs/style.css` included).
- `npm run validate` — html-validate on every page in `scripts/site.mjs`
  (`.htmlvalidate.json`: the recommended rules, nothing relaxed) and on the
  three WorkspaceHQ embed templates (`scripts/validate-embed.json`, which
  relaxes only what their runtime's `{{ }}` bindings are; the export's own
  accessibility gaps print as warnings and do not fail the gate).
- `npm run audit` — the browser audit, 90 runs on desktop, phone, tablet and
  landscape: axe, CLS, overflow, reveals, tap targets, images, animations, JS
  errors, failed and third-party requests, and every Content-Security-Policy
  violation in every frame. Each language's own page is opened (index.html,
  en/, ar/; the guide's three in arcanum and daylight). It includes the
  WorkspaceHQ embeds on their own, a run that boots the live console, and
  404.html two folders down (here and on an emulated GitHub Pages,
  JavaScript on and off). Desktop page runs fail when LCP is over 1.5 s.
  Then the first screen in fallback type (each theme in French and English,
  webfonts refused vs loaded, 360 to 1600 wide; see "The font swap must not
  move the page"). Every run also lists the Arabic font files a page in
  another language fetched (report-only until the copy change; see "The ع is
  drawn"). Last comes a throttled phone (Slow 4G, CPU 4×), whose LCP,
  long-task and interaction targets are report-only until
  `AUDIT_PHONE_STRICT=1`; its language switch is a link to the other page,
  so it is not timed, only followed.
- `npm run sweep` — the painted-contrast sweep (above), every language page
  of the home and the guide in the six themes.
- `npm run vbugs` — the visual bug scan, `scripts/vbugs.mjs` (see "Visual
  pass" below); accepted issues live in `scripts/vbugs-allow.json`, each with
  its reason.
- `npm run keys` — `scripts/keys.mjs`, the keyboard, reduced-motion and
  direction gate, 69 runs, on each language's own page, on desktop and a
  phone: skip link, focus rings, the phone and theme menus, the CV panel,
  the folded estimator's scope handed to the message, the guide's open
  estimator handing its scope to the home page's form across the
  navigation, the contact form (errors, the mail hand-off, the lead store's
  POST with its switch on), the dialogs, nothing moving under reduced motion
  (smooth scrolling and the booted console's Bit included), and `dir="rtl"`
  on the Arabic pages and with `?lang=ar` on the pages that still switch
  (`/?lang=ar` must land on `/ar/`).
- `node scripts/stage-check.mjs` — the staged site is the site: every page
  byte for byte the repository's (404.html's root links aside), every
  comment-stripped stylesheet parsing in the browser to the same rules, rule
  by rule, and every stripped script compiling (see "Staging strips the
  comments").
- `npm run verify` — runs all of the above (check, themes, validate, audit,
  sweep, vbugs, keys, stage-check) and does not stop at the first failure,
  so one run shows everything that is wrong. On this machine the browser
  gates take about an hour in all (keys ≈ 14 min, audit ≈ 20, sweep ≈ 10,
  vbugs ≈ 8; 2026-10-31).

Two more commands are not gates:

- `npm run csp` — rewrites the CSP meta of the hand-written pages
  (`scripts/build-csp.mjs`; `-- --check` only reports). It is also the last
  step of `npm run build`, and check block 16 fails when a page's meta is
  stale.
- `npm run links` — every external link answers. It needs the network and
  depends on other people's servers, so it is not in verify; it runs in the
  nightly CI job and in `monitor.yml`.

CI is in `.github/workflows/` (README → CI has the table, RELEASE.md maps each
gate to the release checklist):
- `check.yml` job `check`, on every push and pull request, no browser: check,
  themes-check, validate, "the build leaves no change", `npm audit --omit=dev`;
- `check.yml` job `nightly`, every night and from Actions → Check → Run
  workflow: the browser gates (`npm run verify`), `npm run links` and the full
  `npm audit`;
- `pages.yml`: job `gates` runs the static gates, then audit, sweep, vbugs,
  keys and stage-check; job `deploy` stages and publishes `_site/` only once
  `gates` is green. A push that changes only `**.md`, `knowledge-base/**` or
  `audit/**` does not start it (`paths-ignore`); `check.yml` is unfiltered,
  since it is the required status;
- `monitor.yml`, every six hours: the live site; a failure opens one issue.

None of them has run since 2026-10-25: GitHub Actions is blocked on the
account's billing, so nothing deploys and nothing is watched (RELEASE.md,
"Outage and fallback"). Every gate still runs locally before a push.

`check` had shown the same ✗ on every run for weeks — it read a `document.write`
string concatenation as a file path. It was waved through as a "known false
positive" each time, which is precisely how a check stops being read. It now
skips concatenation fragments **and verifies their real targets** from the
literals (each preloaded font name, and at the time the Engineering stylesheet
constant, since removed); a deliberately misnamed font is caught. A
permanently red check is worse than no check.

Audit traps, on top of the sweep's list:
- A tap-target check without WCAG 2.5.8's spacing exception flags the whole
  desktop nav. axe applies the exception; match it.
- Reveals run 1s plus a stagger delay — sample sooner and you measure a fade.
- *Removed in the 2026-10 cleanup; kept as a lesson:* the
  Engineering deploy log scrolled sideways on phones only once the typing
  animation reached its longest line, so the axe failure came and went. The
  fix was to wrap it below 600px.

**The night cases (2026-11-23).** `scripts/check.mjs` block 8f-4 holds every `lant.enq.*` string in the three languages to `scripts/lib/enquetes-names.mjs` (a chart name outside the chart's rows, a never-name, an unlisted Latin word in Arabic), and block 17 names the page's five files in the budgets. Two tests of its own: `npm run enquetes:lint` walks the engine's rules in Node (three depths, three ways, with the reviewed prototype's numbers; a replay; a reload; no network call in the source) and `npm run enquetes:play` plays it in a real browser: depth 1 on two paths × 390 and 1440 px × three languages; depths 2 and 3, each perfect and with every first answer missed (the same moves go to the core in Node and to the page, so the core names the step on screen); then reduced motion, the list view by keyboard alone (the first Tab after a question, and after a first miss, lands on an answer), and scripts disabled. It refuses text under 14 px and a reason that opens off screen after a first miss. The build (`scripts/lib/enquetes.mjs`, `LEFT_OUT`) refuses any `lant.enq.*` string that names a recorder, a tape, the journal or a review while they are left out.

## Market comparison ("Ici et ailleurs") and pricing models

The market comparison compares each project type across Algeria, Numidea,
France and the US, then explains the four billing models and what moves a
quote. Since 2026-10-31 it lives on the price guide, `tarifs/` (see "The
price guide (/tarifs/)"), not on the home page: there it sat behind two
folded panels most visitors never opened, about 17 KB gzipped and nine
outbound links on every visit (owner decision 13, IMPROVEMENTS M6). Every
external figure was read at its source, not taken from a search summary:

| Market | Source |
|---|---|
| Algeria | Onyxlab Baromètre 2026 — Confirmé → Agence columns |
| France | Tandem Studio (sites), Les Créavores (103-price dataset, June 2026), HeySimon (identity), Malt day rates via LeFreelance |
| USA | Pitchsite (sites, apps, hourly), 8GNC (branding), Clutch (agency hourly, Sept 2026) |
| FX | Bank of Algeria official rate, 10 Nov 2026: €1 = 152.37, $1 = 136.13 DZD (as the Algerian press printed the bank's daily table) |

Each cell runs from the low end of an experienced freelancer's range to the
high end of an agency's; `+` marks an open upper bound. The Bank of Algeria
site serves an incomplete certificate chain, so the rate was cross-checked
against an independent page (agreed within 0.3%) rather than fetched with
verification disabled. The parallel-market rate (~275 DZD/€) is deliberately
not used: an international client pays through official channels.

**Where the numbers live — update all of them together:**
- market ranges: `MARKET` in `app.js` §14 **and** the static cells in the
  `MARKET` template of `scripts/build-tarifs.mjs` (the static values are the
  JS-off fallback; they are baked into the guide's three pages, never into
  `index.html`, which carries no market markup since 2026-10-31)
- exchange rate: `FX` in `app.js` §12a (the one display-currency table, see
  "Prices: set in dinars, converted for display"), the `mk.note` string ×3
  in `assets/i18n/`, the `price.curNote*` strings, and the static callout
  figure in the same template
- Numidea's column: nowhere — it is computed from `PRICE_MODEL`

**The estimator now matches the tier cards.** It didn't before, despite a
comment claiming it did: at defaults it quoted a showcase site at 60–120k
against Essentiel's 90–160k, and a custom site at 160–320k against Studio's
180–420k. The table would have put those side by side. `base_u` now spans
each tier's stated scope (Essentiel 1–5 pages, Studio 6–15), so the cards,
the estimator and the table agree to the dinar.

**The Numidea column comes first.** The table keeps its columns on a phone and
scrolls inside its own frame. With Algeria first, Numidea's own prices started
off-screen with nothing to say they were there.

### Ranges must not wrap apart

French uses a space as the thousands separator, so every space in
"18 000 – 60 000 DA" was a line break, and the retainer line rendered as
"18 000 – 60" / "000 DA". Three characters fix it:
- U+202F narrow no-break space inside a number (`18 000`)
- U+00A0 no-break space before a currency (`000 DA`)
- U+2060 word joiner after the en dash. The dash is Unicode class BA
  ("break after"), and a no-break space after it does **not** cancel that.

All pricing strings in the dictionaries and the static markup carry these. A
browser test confirmed no range splits at 1280/1024/768/390 in FR/EN/AR.

### Home rules after Fleet 5 (2026-11-08)

- **Work is rows.** `.work-grid` is one column with `row-gap:var(--s-6)`; the
  rows are not cards. The foot (`.work-foot`) is one hairline-ruled row: the
  Glaive demo line (`.work-demo`), its two links (`.work-links`, each on one
  line, 44px high, `--crimson-text`, underlined) and the link to the sheets.
- **Services are ruled rows** (`.svc-row`, `.svc-grid` with no gap): a 12-column
  grid from 960 (title columns 1-4, brief and tags 5-end), the tags as dotted
  text (`.pill+.pill::before` a "·"), no pills, no icons. The ten stay (M2).
- **One accent.** Brass on Arcanum, ochre on Daylight; the tier card that
  leads carries `inset 0 2px 0 var(--crimson)` only. No glow, no gradient
  corners: Arcanum's `--atmos` is `none` and its grid opacity .035.
- **Type steps.** `--t-ui` 16px, `--t-lead` 18px, `--t-title` 24px (22px on a
  phone), `--t-feature` clamp(22px,17px + 1.1vw,30px), `--t-cv` 14px.
- **One section rhythm.** `--sec-pad` is clamp(64px, 64px + (100vw - 600px) *
  .0381, 96px), half on each side of a section; `--head-gap` clamp(32px, ...,
  48px).
- **Daylight accent** `#8A5B00` (text 5.30:1 on the paper #F6F3EC), the button's
  `#FFF8EC` on it 5.56:1, hover `#7A4F06`.
- **The offer band fits the screen.** (Until 2026-11-27 this was the hero
  plate's rule: `.plate` as wide as `.plate-wrap`.) `design-check` fails if the
  band's h1, its accent phrase or one of its two buttons leaves the screen at
  320, 360, 375, 390 or 414, in French, English or Arabic, or if a button
  leaves its column or meets the h1 from 960 to 1440.
- **Tier CTAs share a line** at 960+ (the foot is a flex column, the button at
  its bottom). The FAQ's ask row sits at the top of its side column.

### Home rules after Fleet 6 (2026-11-08)

Values read from `assets/styles.css` (the Fleet 6 blocks at its end).

- **The section device is the planche head.** Each section after the proof
  opens on a kicker whose `::before` is the planche number (a counter on
  `main:has(>#work)`, `01` to `06`), then a hairline rule ending on a tick and
  the running label (`Pl. n/6`, `Sh. n/6` in English, the figures alone in
  Arabic). Sections carry no top border below the hero. Brass is the one accent.
- **Three set pieces, no more.** (1, 3) The services' and the founder's
  numerals are outlined Cinzel, `--numeral` clamp(64px,7.2vw,104px), a 1px
  `-webkit-text-stroke` in 80% crimson, bottom-aligned with the rule; LTR pages
  only, so the Arabic page loads no Cinzel. Their `h2` take `--t-h2-xl`
  clamp(28px,12px + 2.65vw,52px) (28 on a phone, 50 at 1440). (2) One engraved
  strip, the footer's dunes mirrored (`.dune-strip`, height clamp(72px,8vw,112px),
  ink at .4), turns from the prices to the founder, whose section is a full-bleed
  panel, `--panel` = 80% navy over void, one step off the page in both themes.
  Any fourth set piece needs the owner.
- **Section rhythm.** `--sec-pad` clamp(56px, 56px + (100vw - 600px) * .0286,
  80px) on the planche pages (Fleet 5's 64-96 stays on pages without `#work`),
  half on each side; `--head-gap` clamp(32px,...,48px).
- **Work rows.** The benefit line is labelled `work.outcome` («Côté visiteur»,
  not «Résultat»: check 5c bans results) over a 2px crimson rule; the
  description is muted, two lines; one link per row; the ruled foot
  (`.actions`, `margin-top:auto`) aligns across rows. Two abreast from 720.
- **The proof is one line.** Decision 7 stands (one trust line and the logos);
  the band sits on clean ground under the vista (no overlap); on a phone the
  four marks share one row. The vista's desktop cap is clamp(120px,10vw,144px)
  from 961px (2026-11-24, H-12; it was clamp(120px,12vw,172px)), so at
  1440x900 the proof line ends above the fold (y 889); below 961px it is
  unchanged.
- **The Aperçu is a card.** From 1100px it has two columns (the promise and
  terms in columns 1-7; the figure «Payé jusqu'ici : 0 DA» and two stacked
  buttons in 9-12, behind a hairline); step captions 14px (`--t-small`).
- **The founder's plate** is the studio's own atlas, the Arch at Timgad
  (`illus/arch.webp`, aspect 21/9, 2/1 from 1100) with crop marks; no face is
  drawn or generated. The photo does not exist.
- **Tiers** are square with crop marks; on a phone Essentiel and Moteur fold
  their lists under a native `details` (`price.tIncl`), Studio stays open.
- **Height budget** (fr, fonts loaded, `document.documentElement.scrollHeight`,
  both themes): phone 390 under 13,500 px (12,870 measured), desktop 1440
  under 9,200 (8,438). A change that crosses either is a regression to
  justify.

### Home rules after Fleet 7 (2026-11-09) — they replace the Fleet 6 set pieces

- **One planche head, six times.** The numeral (`--numeral`, 44 px on a phone,
  55 at 1440, outlined Cinzel in 80% brass, LTR pages only) and the heading
  (`--t-h2`) are the same on 01 to 06; the rule ends on its tick and the running
  label (`Pl. n/6`). The FAQ's kicker spans the whole container like the
  others, the intro and the two buttons sit under it in columns 1-4 and the
  questions in 5-12. The Fleet 6 round 2 "set pieces" (104 px 02 and 04, mono
  01 03 05 06) are gone: the page read as accidental. `--t-h2-xl` is now the
  Aperçu's «0 DA» figure only. The Arabic page keeps the small mono figure
  (no Cinzel there).
- **The sections own «Pl.»; the engravings are «Gravure».** `pl.vista`,
  `pl.dunes`, `pl.arch` read «Gravure I / II / III» (en «Engraving», ar «نقش»),
  so «Pl. 4/6» is never beside a caption that also says plate.
- **Crop marks are for the three drawings and one tier.** Kept: the hero frame
  (now a closed rectangle: the vista starts below it, no negative margin from
  961px), the work plates, the footer frame, and the recommended tier. Gone:
  the Aperçu, the two other tiers, the founder's plate.
- **Tiers.** `.tiers>.tier` has `row-gap:0` from 961px (the subgrid inherited the
  grid's 32px gap between each of its six rows, about 150 px a card); the line
  keeps a two-line minimum so the prices start level. 840 to about 690 px.
- **Founder.** The freelance line (`.team`) is a child of the card, under the
  bio; the links and the «Voir le parcours» button share one ruled row under
  both columns (from 1100px). The two columns end within about 15 px.
- **Proof.** One mono small-cap line (`--t-label`, `--ls-label`) over the marks,
  under a dimension rule with end ticks (`.proof::before`); no box rules.
- **Brass is the one UI accent.** The checked currency chip is brass (12% fill),
  the idle pager bars are a neutral rule colour.
- **Phones keep decision C4** (the vista, 416 KB of masks, stays off phones).
  The engraving moment is the dune strip: 104 px, ink at .8, the mask cropped so
  the caravan is a third of the width (`mask-size:205%`, position 81% 57%).
  The offer's lede drops the founder's sentence (`.offer-who`, hidden under
  721 px; the founder section says it; it was the hero's `.lede-who` until
  2026-11-27, when WhatsApp also went back to a full button on a phone); the
  four contact rows are tighter.
- **Work captures.** Row 01 is the references page from y 100 with the client's
  own four totals and no nav strip (`CROP['bordjsteel-references']` x 80, y 100,
  w 1280); row 02's window is 1040x650, so the page ends under the buttons.
- **Height budget** (fr, fonts loaded): phone 390 13,217 (limit 13,500), desktop
  1440 8,462 (limit 9,200), both themes.
- **Height budget after the mobile pass (2026-11-14)**: phone 390 under 8,800 px
  (8,361 measured) and tablet 768 under 8,300 (7,895), held by
  `design-check.mjs`; the 13,500 limit above is retired. On phones the bottom
  bar carries the estimate, the Aperçu path is three lines with the steps
  folded (`prev.more`), the tiers show one at a time and the services are rows.
- **Other pages on phones (2026-11-14)**: the price guide's market cards draw
  their log bars from `marketBars()` in `scripts/build-tarifs.mjs`; the sheets
  fold the "Fiche technique" from `scene/app.js` (`ui.tech`) and the viewer
  fits 100dvh with tap to zoom (`ui.zoomIn`, `ui.zoomOut`); the 404's dunes
  come from `--dunes-404` (`assets/illus/dunes-404.webp`). The bible and the
  brand books share `hub/brand/book.js` and `book.css`: a Plates chip,
  thumbnail grids opening a post viewer, swipe rows, folded rule tables.

## hub/ — the Studio page

Since 2026-11-07 `/hub/` is the studio's own page, built from the owner's
Studio design: a warm-paper, ink and one-red page about what Numidea Labs
makes, how it works, what it costs and the work itself, with a character
(Yasser and the black cat Kūro) who talks, points and reacts. It is the one
page of the site with a fully authored identity, and it keeps its own
stylesheet, script and fonts (`hub/style.css`, `hub/app.js`, `hub/fonts/`);
the CSP stays `'self'`, no framework, no third-party host. The character
bible it replaced moved to `/hub/bible/` (next section). One `h1`, in
French, English and Arabic.

**The build.** `scripts/build-hub.mjs` (inside `npm run build`, and
`--check` inside `npm run check`) turns the sources into the page; two runs
leave no diff.
- `hub/src/page.html`: the head, the nav, the screens and the footer, with
  French baked in so the page reads whole with scripts off.
- `hub/src/cases/<slug>.html` (+ `<slug>.i18n.json`): the six cases of 09
  Proof (`bordjsteel`, `alliance`, `almaflow`, `nomara`, `traveler`, `heetch`), each
  inlined at its `<!-- CASE:<slug> -->` marker; the case's own sheet is
  `hub/css/case-<slug>.css`, scoped to `.case-<slug>`.
- `hub/src/i18n/{fr,en,ar}.json`: the copy, flattened to the dotted keys the
  markup names (`data-i18n`, `-html`, `-alt`, `-aria`, `-title`). A value
  `"@home:<key>"` is the home page's own string (the FAQ, the Aperçu's terms
  and message, the estimator's labels, the freelancers' row), so the settled
  wording follows the home. Output: `hub/index.html` and `hub/i18n.js`
  (English and Arabic, fetched only for a visitor who asked for them).
- The estimator reads the home's price model from `assets/app.js` at build
  time and bakes its starting estimate; nothing in the hub restates a price.
  `npm run check` holds the port against the model (a drift test).
- The build refuses: a key missing in one language, a key no dictionary has,
  an `<img>` without alt, a local file that does not exist, a third-party
  resource, a link host outside the allow-list, a style attribute other than
  custom properties, an inline `on*=` handler, a `hub/img` file nothing
  references, and a tool or model name (hashed, so the list is not in the
  repository). Image sizes are written from the files.

**Screens, in order.** 01 Hero (`#top`, the rig), 02 Wedge (`#wedge`, what
the studio is not), 03 Services (`#services`), 04 Aperçu (`#preview`), 05
Process (`#process`), 06 Pricing (`#pricing`, the estimator), 07 Brand
(`#brand`, four layers), 08 Tech (`#tech`), 09 Proof (`#work`, the five
cases), 10 Lab (`#lab`), 11 Founder (`#studio`), 12 FAQ (`#faq`), 13 Contact
(`#contact`), then the footer. The copy is the owner's design with the facts
corrected to the site's (prices, terms, the reply time, the team), listed in
OWNER-CONTENT §21.

**Palette** (the only colours of `hub/style.css`, each pair measured as
painted, AA): paper `#D8CBB8`, floor `#CFBFAB`, cream `#F3ECE1`, ink
`#211E1B` and `#3B332C`, muted `#4F4238`, line `#937F6B`, stone `#A8957F`
(text on `#937F6B`), the red `#A34135` (a fill) and `#8A3127` (red text),
the teal `#236660` and `#1B5550` (text), on-dark `#E4DACB`/`#CFBFAB`, the
dark tile `#2C2824`, white. No radii, hard offset shadows (3, 6 and 10px of
ink), a grain tile (`img/mascot/v2/grain.webp`, 360px, already coloured, used
as a plain background). Red text under 24px is `--red-text`; small labels are
`--muted`; labels are never under 12px (13px in Arabic, where they also drop
their capitals and tracking). One palette: no theme picker, `color-scheme`
light.

**Faces** (`hub/fonts/`, `hub/fonts/fonts.css`, `font-display:swap`, each
with `unicode-range`). Display: Archivo 800 to 900 (latin and latin-ext), with
Condensed (width 62, weight 900) and Expanded (width 125) instances for the
cases. Text and labels: Geist and Geist Mono, the site's own files named from
`../../assets/fonts`; IBM Plex Sans Arabic likewise. Hand: Permanent Marker.
Japanese: Yuji Syuku as "NL Brush" (2026-12-04, replacing Noto Sans JP: a core cut
of 11 glyphs for the main pages, a world cut for the rest; `npm run check` fails on
any kana or kanji neither cut holds) and Noto Serif JP (cut to the Traveler's glyphs). Arabic: Reem
Kufi (600, 700) for display and Aref Ruqaa (700) for the hand, loaded only on
the Arabic page; the French and English pages set their Arabic watermarks in
the system serif and draw the nav's ع, so they fetch no Arabic face for a
decoration. The cases load Montserrat, Sora, DM Sans, Manrope and Space Mono
(400 and 700) as each case nears the viewport. Licences: the SIL OFL 1.1
families in `hub/fonts/OFL.txt` (with the copyright line from each file's
name table), Permanent Marker under the Apache License 2.0 in
`hub/fonts/LICENSE-permanent-marker.txt`; NOTICE.md lists them.

**Loading on phones (2026-11-14).** `build-hub.mjs` writes `hub/fonts/studio.css`
(the core faces) and one `hub/fonts/lazy-<slug>.css` per case from
`fonts.css`, which stays whole for the bible and the brand books; a case's
faces are asked for when the case comes within 150% of the viewport, not on
`content-visibility`. Each language loads its own dictionary
(`hub/i18n.{fr,en,ar}.js`, async; `hub/i18n.js` is still built for the gates),
the rig frames wait for the first touch on screens without hover, the two
loops are cut by `scripts/build-hub-loops.mjs` (phones get the stills
`kuro-sleep-small-still.webp`; the contact card's wave left on 2026-11-19), and the
loops stay stills on 2G/3G or save-data links (the sting plays on every
bare visit since 2026-11-18, not on an arrival at a `#section` since 2026-11-24: it is built from frames the page already loads). Below 1160 px a Menu button
opens the sections as a sheet (`nav.menu`, `nav.menuClose`); below 680 a dock
carries the Aperçu and WhatsApp once the hero has gone. `npm run hub:mobile`
(`scripts/check-hub-mobile.mjs`, part of `npm run verify`) holds overflow at
280–430 px in three languages, tiles inside their tracks, the bubble, the
arrows, the menu and the viewer.

**Motion** (nothing loops; everything is at most 5 s). A clip of the reel (in the Studio's Lab since the split of 2026-11-16) is the one thing that may run longer, because the visitor is holding it: it is a poster until the pointer rests on it or it is pressed, it plays only while that lasts (starting again if it ends first), and it stops when the pointer leaves; it never carries the `loop` attribute and never starts by itself. The intro sting plays
on every visit (a load, a return by the back button, after any other page) in CSS keyframes,
one bar of the site's 90 BPM (2.667 s, gone by 3.333 s whatever happens), and again from the hero's
replay control; a click or any key skips it; it does not take focus. The rig (Yasser and Kūro) is a stack of frames cut by
opacity, run in 5-second windows after the panel is seen and after each
input, then at rest with no animation running; the 18 frames that are not
the base wait until the stage is on screen. Reveals play once on view; the
wedge's cut, the process card and the carousels answer input. Under reduced
motion there is no sting, the rig changes face only on a click and the
figures stay still. Without JavaScript the page is complete: French, every
FAQ answer open, every brand layer listed, the starting estimate.

**The case shell.** `hub/style.css` carries what the five cases share: the
bar, the horizontal scroll-snap track (`section.st-case__track`, not a
`role=region` div), pips and badges, the viewer (a native `<dialog>` that
opens the `name.full.webp` twin of a picture), the steppers, ranges, tabs,
cycles, typed text and demo forms, driven by `data-*` hooks in `hub/app.js`
(its section 8). A case's colours are tokens in its own `.case-<slug>`
scope block, no hex outside it. Targets are 44px; case captions sit on the
13px label step. A case never shows a price (decision 19): the cover chip
shows its tag, and a scope card lists what was delivered. Live links are
links (`rel=noopener`), never frames. Client artwork and the clients'
figures are theirs (NOTICE.md); mockups carry a MAQUETTE or CONCEPT tag.

**Images** are WebP made by `HUB_STUDIO_DIR=<design project> node
scripts/build-hub-img.mjs` (sharp only, not part of `npm run build`):
photos q78, posters q80, cutouts q82 with alpha 90, a lightbox twin up to
1520px, any non-alpha file over 200 kB re-cut at q70, nothing upscaled.
`npm run check` caps `hub/img` at 297 kB a file, `hub/fonts` at 46 kB,
`hub/css` at 42 kB and the published set at 25 MB.

**Gates.** The Studio runs in French, English and Arabic in `check`
(estimator drift, dictionaries, art, tool names), `validate`, `audit`,
`sweep` (with `content-visibility` painted, so the off-screen cases are
captured), `vbugs` (the decorative watermarks are allowed by name),
`keys` (the controls by keyboard) and `metrics`. `npm run design` does not
measure it.

## hub/brand/ — the three brand books

The owner's design project carries four brand-book decks (`brand/*.dc.html`).
Since 2026-11-11 three are static pages of the Studio: `/hub/brand/almaflow/`
(AlmaFlowClim, 12 planches), `/hub/brand/traveler/` (the tr4veler.exe codex,
14 planches) and `/hub/brand/numidea/` (the studio's own identity). They share
`hub/brand/style.css` (paper, ink and the red seal, as the Studio), use the
site's own font files, load no deck runtime and no script beyond
`assets/carry.js`, and take their pictures from the Studio's `hub/img/`
wherever one fits (the rest in `hub/brand/<slug>/img/`, WebP, check 17 and
17b). They are in `PAGES` (`scripts/site.mjs`), the sitemap and the gates
(`audit`, `keys`, `check`). The case sheets link to them: AlmaFlow's FIG. 10
tile and delivered item 8, the Traveler's poster tile and the end of its
list. Since 2026-11-24 (Q-04) the Numidea book, a draft (0.1) until the owner
signs it off, is linked from nowhere: `#brand` no longer carries "Notre propre
marque, planche par planche", the brand atlas's picker card names Numidea with
no link, and the exploration's links go to the Studio; it stays at its address
with `noindex`, out of the sitemap (`NOINDEX_PAGES`), like the exploration. AlmaFlow and
Traveler are French only and Numidea's is English only, like the bible; they
carry no Arabic.
- **AlmaFlow's social kit and infographics (2026-11-11, plates 13 and 14).**
  On the owner's word the book gained a social kit (nine square posts in a
  3 x 3 grid with a profile and highlight covers, three 9:16 stories with
  poll, quiz and question stickers, a LinkedIn and a Facebook post, and the
  rules: grid rhythm, safe zones and logo, which logo on which fund, colour per
  post type, type sizes) and four infographics (heat pump in four steps,
  yearly calendar, energy label structure, five gestures). They are HTML,
  CSS and inline SVG with real text (each post a `role="img"` frame with a
  label and a visible caption; each infographic a `<figure>` with a caption and
  an ordered list), styled by `hub/brand/almaflow/social.css`, linked only
  from that page; the posts scale with a container-query unit set on their
  figure (set on the post itself, Chromium took about 2 s to first paint).
  Cyan means cold (air conditioning), Chaleur violet means heat (heating).
  The photos are the book's own; the placeholders read `[téléphone]` and
  `[@compte]`; the tips avoid figures other than the 19 °C public guidance and
  the legal annual boiler service. `scripts/check.mjs` reads the second sheet
  (`extra:`) in the brand entry.
- **The Traveler codex's social kit (2026-11-11, plates 13 and 14).** On the
  owner's word the codex gained a social kit in its own world: an Instagram
  profile (hanko avatar, five highlight covers), nine square posts in a
  3 x 3 grid (two poster drops with a metadata band, a voice quote on bone,
  a carousel cover, the cat on ciel rouge, an ink "coulisses" post, the
  pigeons on paper, a merch maquette stamped MAQUETTE, a "Prochain monde"
  announcement), three 9:16 stories (poll, countdown, question box) and the
  rules (grid rhythm, safe zones, where the mark and the 旅 seal sit, colour
  per post type, caption voice, type sizes), then plate 14: a five-image 4:5
  carousel of the four companions, a five-frame reel storyboard that replays
  the volume's terminal boot lines, and three caption examples. Ink is the
  default ground, bone the paper, ciel rouge the loud one (one full field
  per grid), brick the aside colour on light grounds (ciel rouge text on bone
  fails AA, brick on ciel rouge is 2.2:1: never). Titles are Archivo
  Condensed caps, the mark is the lower-case tr4veler.exe with its orange 4 and
  .exe, the seal is the tilted hanko (filled where it sits on art). The Noto
  Serif JP subset only carries the glyphs the book already uses, so the kit
  uses 旅, 不動心, 非売品 and 次の世界へ and no other kanji. Same build as
  AlmaFlow's: `role="img"` frames with a label and a visible caption, a
  container-query unit set on the figure (`.pf`, never on the post), styled by
  `hub/brand/traveler/social.css`, linked only from that page and read by
  `scripts/check.mjs` (`extra:`); no new image file (the round medals are
  crops of existing pictures). No price, date, count, shop, collaboration or
  place; placeholders read `[@compte]`, `[date]`, `[lien]`.
- **Numidea's own social kit (2026-11-11, plates 18 and 19).** On the
  owner's word the studio's identity gained a social kit and three
  explainers, English, in its own rules: Arcanum (void #0A1420 and navy
  #0F1E30) for the offer, the languages, the price and the contact line, paper
  for Yasser and Kūro (Archivo 900 caps, sumi red on one word, one marker
  aside, the drawing bleeding off the bottom edge on a sumi panel). A grid
  holds void, navy and paper once per row and column; headlines are Cinzel,
  at most seven words with a full stop, one arcane word, one brass button;
  the wordmark (the site's own lockup, `<use href="#wm">`) sits on a navy or
  void band, at the foot of Arcanum and proof posts, at the top of cast
  posts, on a navy chip on stories and paper slides, never on paper or a
  capture. Nine posts, three stories, two LinkedIn posts, the rules (grid
  rhythm, safe zones, wordmark, colour per type, a 1080 px type table, voice
  and facts) and, in plate 19, a full eight-slide carousel on the Preview and
  two eight-slide carousels shown as cover plus three slides. HTML, CSS and
  inline SVG with real text; each post a `role="img"` frame with an aria-label
  and a visible caption; styled by `hub/brand/numidea/social.css`, linked only
  from that page and read by `scripts/check.mjs` (`extra:`); the posts scale
  with a container-query unit on their figure (`.nf`), and a narrower figure
  restacks the landscape posts and lets a square post grow rather than clip.
  No new image file: the page's own drawings and the two client captures.
  Only facts the site states; placeholders `[@account]` and `[link]`. The
  Arabic greeting is transliterated (Arabic script on an English page fetches
  four Plex files, which the audit refuses).
- **Client text follows the site's facts.** AlmaFlow's page drops the "24h",
  RGE / décennale, "Devis gratuit", MaPrime Rénov', phone, address, e-mail and
  domain of the design; the mockup pictures that still show a phone number are
  captioned "maquette" (the owner's question on re-rendering them is open).
- **Numidea's page is the cleaned version of the 27 October draft**: who we
  are and what we sell are rewritten to today's facts (one founder and
  freelancers, a reply the next working day, the Aperçu terms); the open-items
  plate, "4 specialists", the 24 h reply, the TypeScript line, the retired
  Engineering surface and the stale gap notes are gone; the "Shipped" and
  "Proposed" tags stay, so it reads as the draft it is.
- **"Brand Enhancement" is not a Bordj Steel book**, so there is no
  `/hub/brand/bordjsteel/` and no link from the Bordj case. On the owner's word
  of 2026-11-11 it is published as a labelled exploration:
  `/hub/brand/exploration/` (`.bk-ex` in `hub/brand/style.css`, English only,
  no image files, every drawing inline SVG or CSS). It carries an "Exploration
  · not adopted" kicker, a banner, a status plate and a link to the adopted
  identity (since 2026-11-24, Q-04, that link goes to the Studio, and plate 16's to the character bible, while the Numidea book is unlinked); the three mascots are marked superseded. Rewritten from the source:
  the assistant voice ("I propose", "Want me to") became neutral notes; the
  "recommended" flag on the fennec, the V01/V10 storyboard codes, "Gate B", the
  deploy time and page count in the terminal still, the "series people follow"
  and "fastest hook in the feed" claims and the "once permission is in" client
  line are dropped. The numidea page links to it in its footer; the Studio does
  not.

## hub/bible/ — the character bible

**The French opening (2026-11-24, Q-15).** The page stays in English, but under
the name it opens with one short French paragraph (`<p class="fr" lang="fr">`,
a cream note with an ink border and the mono label « En français. »): what the
page is (the character bible of Yasser and Kūro, a personal project of the
founder, made without a client) and that the rest is in English. On a phone it
comes right after the drawing. No fact beyond what the English intro says; an
Arabic opening comes after a native review.

**VOIDSPLUNKER.std in the Studio (2026-11-08).** The Studio's dossier 06
(`#voidsplunker`, `.st-proj`) is not a client's sheet and has no palette of its
own: the shell is the cases' cream, 2px ink border and 8px ink shadow, the bar
is ink with a 3px red rule, the 44px seal 夜, the tag in mono, the name in
Archivo 900 clamp(20px,2.4vw,28px) in `dir="ltr"`. The body is one contact
sheet of six faces (`hub/img/studio/vs/face-*.webp`, cut to 320 px, tiles at
aspect-ratio 320/270, 3 columns) beside the text, four fact chips (the first
inked) and one primary button to `bible/`, with "English only" as its label.
Below 420px a long tag wraps in the bar. The bible page links back to
`/hub/#voidsplunker` (`.back`, 44px) and its breadcrumb wraps.


The page that was `/hub/` from 2026-11-05 to 2026-11-06 is the founder's
character bible, now at `/hub/bible/` (`hub/bible/index.html`, `style.css`,
`app.js`, `art/`, `og.jpg`; moved with `git mv`, paths one level deeper, the
fonts shared in `hub/fonts`, canonical and og tags naming `/hub/bible/`). The
Studio links it from its footer and its Lab, and lists it as dossier 06,
**a project of the studio** (since 2026-11-08; it was "the artist's page, not
the studio's"). It holds Yasser's own art, design work and social presence
(b4vetrave1er / VOIDSPLUNKER.std). The 2026-11-05 text below describes it; paths are relative to
`hub/bible/` and `npm run hub:rig`, `hub:art` and `og` write there.
Client websites still do not belong on the bible; the Studio is where client
work lives (`npm run check` block 5 lets the Studio link only the
netlify.app hosts the home links, and keeps client sites off the bible,
which is a studio project, not a client). The page is ported natively, with no runtime, no framework and no
third-party host. It is in English, one `h1` (the cover's "Yasser."), and its
sections are numbered as the design numbers them:

| Section | Anchor | What it holds |
|---|---|---|
| Cover | `#top` | The breadcrumb (VOIDSPLUNKER.std), "Character bible", the name, the 夜 seal and the tagline, the marker line; the drawing of the two of them at rest (`actor-duo-a`, the picture 04b flips, so it ships once) |
| 00 He's alive | `#alive` | The live rig of Yasser and Kūro, its fourteen act buttons and its rules; the skip link's target ("Skip to the character") |
| 01 Who he is | `#who` | The profile card, wants / fears / flaw / tell, six axes |
| 02 The silhouette | `#silhouette` | Four pixel silhouettes, the seven marks, his six colours |
| 03 Twelve faces | `#faces` | Twelve faces, each with the job it does |
| 04 What he does | `#does` | Twelve poses |
| 04b Head to toe | `#toe` | Six full-body actors, two frames each |
| 05 Kūro | `#kuro` | Who the cat is and his ten cards, on an ink band |
| 06 How he talks | `#talks` | Six of his lines in French and English, each with its face; what he does and never does |
| 07 A day on Studio | `#day` | The beats of a day, one row each |
| 08 Elsewhere | `#elsewhere` | The verified handles (Behance first, the profile: check 5 holds it), WorkspaceHQ "my favourite build", and the one email, a 44px target |
| Footer | `#foot` | The owner's "VOIDSPLUNKER.std is an agency of one" bio, ©, "Back to top" |

- **The rig and its motion rule.** Thirteen drawn frames of Yasser
  (501×565) and seven of Kūro (360×294), stacked; only one shows at a time
  and a change of face is an opacity cut, so nothing else jitters. The two
  base frames are in the page; the eighteen others wait in a `<template>`
  and `hub/app.js` adds them when the panel comes on screen, so a visitor
  who never scrolls to it never fetches them, and a frame shows only once it
  has loaded. **Nothing on the page moves on its own for longer than five
  seconds**: the loop (breath, lean, steam, blinks, the gaze following the
  cursor) runs for five seconds after the panel is first seen and after every
  move, click or button (`WINDOW` 5000 ms), eases out over its last 700 ms
  and stops, with no frame requested and `document.getAnimations()` empty.
  With reduced motion the cursor is never followed and nothing breathes or
  drifts: only a click or a button changes a face, as a hard cut, with no
  typing in the bubble. Both figures are buttons, so the keyboard pokes them
  too; every line he says is typed in the marker bubble and written in full
  in `#rigSaid` (`aria-live`). Without scripts the two stand on their base
  frames and the buttons are not drawn (the head adds `html.js`). The six
  pose actors of 04b flip once on scroll-in, on hover and on a click.
- **One palette, paper.** No theme pill, no `void-theme`, no night: the head
  script only adds `js`, `theme-color` is the paper `#d8cbb8` and
  `color-scheme` is `light`. Paper `#D8CBB8`, cream `#F3ECE1`, sand
  `#E8DFD1`, floor `#CFBFAB`, ink `#211E1B` and `#4F4238`, the seal's red
  `#A34135` (a fill: 3.91:1 on paper, so never text there), the same red
  deepened to `#8A3127` for text (5.16:1 on paper), and a teal stamp
  `#236660`; no radii, hard offset shadows (6px of ink), 2 to 3px ink rules,
  and the paper's grain a 400-byte SVG turbulence tile multiplied into the
  ground. Every pair and its ratio is at the top of `hub/style.css`, measured
  against the ground it is painted on. The fleet's sweep found two that
  failed and fixed them in place (d3c907a): クロ over the ink band in a red
  mixed with cream (2.66:1 before) and the footer's heart in the text red
  (3.87:1 before).
- **Three faces of its own, with their licences.** Archivo 800–900 (one
  variable latin file) for display, Permanent Marker (latin) for the notes
  and the speech bubble, Yuji Syuku ("NL Brush", since 2026-12-04) cut to the kana and kanji
  the page sets; all three in `hub/fonts/`, `font-display:swap`. Archivo and
  Yuji Syuku are under the SIL OFL 1.1 (`hub/fonts/OFL-yuji-syuku.txt`) (`hub/fonts/OFL.txt` holds their
  name-table copyright lines), Permanent Marker under the Apache License 2.0
  (`hub/fonts/LICENSE-permanent-marker.txt`); `scripts/build-legal.mjs` lists
  the first two with the OFL fonts and the third in a list of its own, with
  its own sentence in the three languages. Geist and Geist Mono, for text and
  labels, stay the site's own files through `assets/fonts-hub.css`. Archivo
  (the cover's H1) and Permanent Marker (its marker line) are preloaded: in
  the fallback hand the marker line took two rows, and the cover moved when
  the face swapped in (CLS 0.0128 at 1280; 0 preloaded, 17c8e7b). Labels are
  never under 12px.
- **The art export.** The masters are the owner's character-sheet exports,
  private and never deployed; `HUB_BIBLE_DIR` names their folder.
  `npm run hub:rig` (`scripts/build-hub-rig.mjs`) cuts them into `hub/art/`
  as the page names them, WebP at quality 80 and alpha 85 (the rig's frames
  at 75), nothing upscaled, and writes the committed files byte for byte; it
  fails on a rig frame over 60 kB, a rig set over 1.2 MB, any other file
  over 300 kB, a missing master or a frame whose size is not the rig's. Names:
  `rig-y-<frame>`, `rig-k-<frame>`, `face-<name>`, `pose-<name>`,
  `actor-<name>-{a,b}`, `kuro-<name>`, `sil-<n>`, flat in one folder because
  check 17b reads `hub/art` one level deep. On 2026-11-06: 71 files,
  1,762,079 B (the rig's twenty 497,110 B), the largest `pose-inspect.webp`
  at 46,978 B; check 17 caps `hub/art` at 52 kB a file and `hub/fonts` at
  33 kB. It is not part of `npm run build`: CI has no masters. `npm run og
  hub` draws `hub/og.jpg` (68,347 B) from the cover.
- **The gates read it in its one palette**: the audit at desktop and phone
  size, vbugs at 1440, 1024, 768 and 390, the sweep on desktop and at 390;
  `npm run keys` walks the rig (Tab goes Yasser, Kūro, then each act in
  order with a ring; Enter and Space on Yasser say a line in `#rigSaid`;
  Kūro reacts; Smirk and Release toggle `aria-pressed`) and checks every
  link and button is on top at its own centre.
- **Not published from the design:** its internal art-prompt section and
  the cover's production label. No tool behind the drawings is named
  anywhere: page, comments, commits or docs.
- **The owner's answers (2026-10-28), still standing.** The footer keeps
  "VOIDSPLUNKER.std is an agency of one … you work directly with me" (the
  main site's team wording is a separate question). The Etsy link is gone.
  There is no line on the page about how the illustrations were made.
- **Removed with the character bible, and what came back (2026-11-11).** The
  page of 2026-10-28 was built on another set of drawings, and its parts went
  with them on 2026-11-05 and 2026-11-07 without anyone deciding item by item.
  On 2026-11-11 the owner said yes to bringing them back, in the Studio's own
  style and on the pages they fit, not as a second page. Where each went:
  the twelve Behance covers and their links are dossier 08 "Sur Behance" in
  the Studio's #work (check 5 still holds each sheet's identity link and the
  hub's profile link); the diary is the Lab's "Journal d'atelier" row (J01 to
  J08) with its previous/next/arrow-key viewer in the Studio's one `#lightbox`;
  the hero's long-coat drawing is the founder section's plate, played once
  (Kūro then Yasser, under 5 s) and still under reduced motion, with no
  pointer parallax; "What I make" is the founder section's three cards; the
  handle, eyebrow and motto sit on the founder card; the two Kūro die-cuts
  stand by the founder links and the Behance plate; the two short loops are
  `yasser-wave` in the contact card and `kuro-sleep` in the footer (the bible's
  `yasser-lost` was retired on 2026-11-27; each finite, at most 5 s, a still under reduced
  motion, as check 17b reads them); the WorkspaceHQ cartridge is a ticket
  in the Studio's "Aussi, faits maison" line and a Press Start 2P face used
  only there. `hub/loops/` stays gone as a folder (the loops live in
  `hub/img/` and `hub/bible/art/`). What stays removed, by decision: the
  paper/night pair with its theme pill and `void-theme`, the hero's parallax,
  Syne (no longer set; its files and rules stay in `assets/fonts-hub.css`,
  never requested), the Etsy link, and the 33-poster series. `npm run
  hub:art` (`scripts/build-hub-art.mjs`, `scripts/hub-art-data.mjs`) exported
  the 2026-10-28 page and is dead beside `hub:rig`; check 17b still reads
  `MOTION_MS` from `hub-art-data.mjs`. The Studio's images are built by
  `scripts/build-hub-img.mjs`; the eight diary `.full.webp` files and
  `band-tall-800` were cut once with the same settings and are not in its
  `PLAN` yet.

### History (removed features): the hub of 2026-10-28

From 2026-10-28 to 2026-11-05 the page was built on one set of the owner's
illustrations of himself (round glasses, dreads in a bun, a bone trench coat
with a small burgundy badge) and Kūro, in an ink-on-paper look with one
night scene: a hero of three registered layers of one 2752×1674 frame, What I
make (Designer, Developer, Artist), the 12 Behance covers, an eight-print
studio diary in a native `<dialog>`, Elsewhere and a footer with two loops,
on paper `#fcecdc` or night `#0f1420` (`void-theme`). Two of its rules are
the ones the character bible keeps in another form: **no lettering in the
art** (every legible letter group the masters carried was painted out; words
on the page are HTML, never pixels) and **finite motion** (its three
animated-WebP loops played at most 5 s each and rested on their poster
frame, stills under reduced motion). The page before it, removed on
2026-10-28: the 33-poster series and its epilogue, the portrait poses and
`hub/poses/` (remade art captioned with older dates, A10; fan art whose
rights were open, OWNER-CONTENT §10), the view counters and the social
highlights, the studio framing in the identity block, the "coming soon"
line, the footer's repeat of the links, the group mask icons
(`assets/illus/hub-*`) and Space Mono (F16). The full description of the
2026-10-28 page is in git history (BRAND.md at 89dfaf4).


**The characters' social kit (2026-11-11, section 07b "On the feed").** On the
owner's word the bible gained a social kit between 07 and 08, numbered like
04b so nothing else moves: an Instagram profile (the smirk as avatar, five
highlight covers), twelve square posts in a three-wide grid, three 9:16
stories, a four-slide "Meet Kūro" carousel and the kit's rules. It keeps the
page's paper palette (red, ink, teal, cream, sand, paper), Archivo 900 for
titles, Geist, Geist Mono for labels and Permanent Marker for the lines he
says, with no radii and the 2px ink rules. Each post is a `role="img"` frame
with an aria-label and a visible caption; the type is set in container-query
units of the wrapping figure (`.pf`, never the post), so a 1080 px post is the
design size. Everything is in `hub/bible/style.css` ("on the feed"); no new
image file (the page's `art/` and two Studio stickers, by relative path).
Rules the kit sets: Yasser's feet on the floor line, nothing cropped; Kūro
lower in frame, and off-centre when alone; Kūro never on red or teal; the
Angry face only on red-flag posts; no emoji, wink or thumbs-up; safe zones of
80 px on a post and 250 px / 340 px on a story. Quotes are the bible's own
lines; handles and links are placeholders.

## The premise and the "Night Shift Poster" (2026-11-15)

Source: the creative audit of 2026-11-15 and the owner's approval of its moves.

**The premise** (rewritten 2026-11-30 on the owner's word: "professional, clever and unhinged"; the 2026-11-15 sentence is retired). FR: "Atelier de nuit, Bordj Bou Arréridj. Un ingénieur, un chat noir, une règle : votre page d’accueil existe avant que vous ayez payé quoi que ce soit. Chaque projet livré ajoute une porte au monde. Personne n’a encore trouvé la dernière." EN: "Night workshop, Bordj Bou Arréridj. One engineer, one black cat, one rule: your homepage exists before you’ve paid a thing. Every shipped project adds a door to the world. Nobody has found the last one yet." AR (to review natively): "ورشة ليلية في برج بوعريريج. مهندس واحد، وقطّ أسود، وقاعدة واحدة: صفحتك الرئيسية موجودة قبل أن تدفع أي شيء. كل مشروع يُسلَّم يضيف بابًا إلى العالم، ولم يعثر أحد بعد على الباب الأخير."

**The voice behind it** (owner, 2026-11-30): "I'm not a salesman, I'm a confident, passionate engineer who does it for the lore and the love of the game." Write as the engineer, never as the sales desk: exact facts, dry confidence, one strange true detail over three adjectives. No pitch words (offre exclusive, solutions, partenaire), no self-praise; the lore is stated as plain fact, never winked at.

**Modes.** The home's navy (Arcanum) is night, the Studio's cream is day. The night band and the 404 panel are fixed night navy in both themes (a first-time light-mode visitor sees a night panel on a cream page: deliberate).

**Palette roles.** RED is voice and action: character accents, stamps, character links ("Entrer dans l'atelier →", the Studio's "Le monde" link, the Kūro label). BRASS is place only: engravings and coordinates (36°04′N 4°46′E), never a button. The red is defined in `styles.css` `:root` as fixed colours (`--nsp-red` and friends), not as theme tokens, because `themes.css` and its checks forbid new theme tokens.

**Type.** The Studio's heavy Archivo (800 to 900) for the headline of any new character moment (the band's title, the premise, the doors, the 404 line); the home's other headings are not restyled (that is a later move). The home loads Archivo from `hub/fonts/archivo-800-900-latin.woff2` rather than a copy (the asset budget rejects duplicate bytes). Arabic keeps the Arabic body face with no tracking.

**Framing.** A character sits inside a scene or a panel, never a floating cut-out: a hard offset shadow (no blur), a ground line under the figure, cream paper rules on navy. New scenes are painted in the site's style with Yasser and Kūro inside them; cut-outs are for the rig and the stickers only (since 2026-11-19; before, existing art only). See "The visual pass" below for the framing rule.

**Motion.** Three pieces, all skipped under `prefers-reduced-motion`:
- the **paper wipe** (replaced on 2026-11-18 by the page lift: a cross-document view transition of 500 ms in which the leaving page is lifted off like a sheet, and the arriving page's entrance waits under it), formerly 0.4 s, on same-origin internal navigation and the main buttons. Skipped for modifier keys, non-primary clicks, `target=_blank`, downloads, hash-only and same-page links, non-page files and a click another handler took. The overlay is removed on `pageshow` so a bfcache restore never leaves it stuck. Home: `.pw` in `assets/app.js`. Studio: `hub/app.js`. Bible and brand books: `hub/brand/book.js` (`.bk-wipe`). Do not add a second implementation; extend the nearest one;
- the **seal**, a red stamp (0.32 s, stepped) on the estimator result (replayed once the visitor stops moving the controls) and on the home's sent-form panel; the Studio has no form, so it stamps the estimator only. On the form panel it reads « Prêt » / "Ready" / « جاهز » (`seal.sent`, 2026-11-24, H-03; it read « Envoyé » / "Sent"): it stamps once the message is ready in the visitor's mail app or WhatsApp, since the site itself sends nothing; the word fits the 76 px seal in the three languages; static under reduced motion;
- the **character sting** on every bare visit to the Studio (since 2026-11-18; before, once per session; since 2026-11-24, Q-07, not when the address names a section: a visitor who arrives on `/hub/#pricing`, `#contact` or any other `#hash`, from la fabrique's console links or from another page, lands on the section at once, with no cover; a bare `/hub/` still plays it), one bar, 2.667 s, replayable from the hero: the HUD line, Yasser in three hard-cut rig frames while the NUMIDEA LABS letters land, Kūro's eyes in a night cut, the red stamp, then the wipe. Built from frames the page already loads (about 75 kB); skipped for reduced motion (its replay control is hidden then); a click or a key skips it. `sting-169.webp` and `sting-916.webp` are no longer loaded but stay in `hub/img/motion` because `build-og.mjs` reads one of them.

**Names.** The person is Yasser Hamisse (Arabic spelling on the Studio: ياسر حميس, AR review). The artist handle is br4vetr4veler everywhere; b4vetrave1er.exe is retired. The studio is Numidea Labs, Instagram @stick_itty. VOIDSPLUNKER.std is the character-bible project only (dossier tag "Bible des personnages"). tr4veler.exe is the traveler world, Instagram @yass3r.0. The MERCURY and Behance walls are not changed by this direction.

**The home's night band `#atelier`** (after `#work`, before `#services`): the Studio's workbench diorama at web size (`assets/illus/workbench-night.webp` 1000w and `-560`), a brass kicker with the place, the Archivo title, the premise, the red link into the Studio (`hub/`, `?lang=` added by build-lang). It is 465 px at 390 and 523 px in two columns at 768; the home's height ceilings in `design-check.mjs` were raised for it (390: 8,800 to 9,050; 768: 8,300 to 8,480; measured 8,950 and 8,381). Its type uses the scale tokens (`--t-h2-xl`, `--t-lead`, `--t-label`).

**The founder card.** (Replaced on 2026-11-19 by the night plate `founder-night`: see "The visual pass" below.) The Roman-arch plate is replaced by `assets/illus/yasser-coffee.webp` (the coffee pose) in a scene panel with shadow and ground line and a caption (`founder.sceneAlt`, `founder.sceneCap`); phones and tablets up to 1099 px show a compact row (small portrait and caption). The commented photograph slot is gone since 2026-11-24 (owner, wave 3: no photo; the drawing is the face). `pl.arch` and the `.fdp-*` rules are unused and may be deleted.

**The Studio's doors and "Start here".** (The two doors below were replaced on 2026-11-19 by "one street, three doors": see "The visual pass" below. `#world` moved to the world's page on 2026-11-18.) `#doors` after the hero: "Je veux un site" (a red day panel with Yasser, links to the Aperçu, the prices, the work and the contact, its main button to #contact) and "Le monde" (a navy night panel with Kūro and the brass coordinates, links to #world, VOIDSPLUNKER.std, MERCURY, the traveler case and the bible). The nav carries a red "Le monde" link from 1240 px up (at 1160 px it overflowed the bar); the phone menu sheet has the two groups; a second skip link goes to `#world`. `#world` ("Start here"), a night plate before dossiers 06 and 07, states three layers in one paragraph: Day (Yasser, Numidea Labs, clients, the real city), Night (the 2 a.m. workshop, Kūro as gate and quality check), Reality (tr4veler.exe, MERCURY, VOIDSPLUNKER.std as the bible project). No biography is invented. "Voir aussi" lines cross-link the dossiers.

**The 404.** (Replaced on 2026-11-19 by the road scene: see "The visual pass" below.) Yasser's Facepalm pose (`assets/illus/yasser-facepalm.webp`, the stray hand island cropped off) sits in a night panel with a red "Kūro" label and one line from the workshop ("L'atelier, lui, est resté ouvert." / "The workshop, though, stayed open." / the Arabic). The head script builds the image from the site root, so a nested missing URL requests nothing under the missing folder; with JavaScript off the panel is not drawn. The caravan strip is gone (`assets/illus/dunes-404.webp` is now unreferenced and may be deleted). The "Kūro" label stays in Latin script in Arabic.

**Removed.** The home's pointer parallax (`data-parallax`, its CSS, `.px-still`) is gone: it was invisible. The history notes above describe the old behaviour.

**Art.** All twelve `pose-*.webp` files were retouched to one alpha component (detached specks removed) and the Sign pose's opaque white patch was made transparent, so `ART_PARTS` in `design-check.mjs` now holds only the three non-pose files.

## The visual pass (2026-11-19)

Source: the plan of 2026-11-18 (empty areas, crops, weak sections, transitions, new art) and the owner's request to redesign "the brand or website section", fix the empty and badly cropped areas, give the weak sections meaning and enhance the transitions. Ten new scenes were painted for it (files below); OWNER-CONTENT.md §37 has the owner's notes.

**Framing rule.** A character is inside a painted scene, and the scene is inside a frame: a 2px ink (or `--ice` on the home) border, a hard offset shadow with no blur (red for a voice moment, ink otherwise), and a ground line the figures stand on. A picture never floats on the paper and is never a cut-out pasted on a plate; cut-outs stay for the rig (hero, bible) and the stickers. New scenes are opaque WebP at q80, one ratio per `<img>`, `width`/`height` = the widest file. Words on a painted board are HTML laid on it (translated, never painted in). Brass is place only (coordinates, the contact's place chip); a label on cream is the ink mono chip. Red text keeps 4.5:1 where it sits: on the navy cornice the katakana is the lifted red `#E8695C` (5.3:1; `--red` is 2.7:1 there), the board's "SALUT." is `#7A2A21` (4.7:1 on the painted board, small on a phone), the price guide's seal is `#A9302A` under cream type.

**The Studio's doors: "one street, three doors"** (`#doors`, `hub/src/page.html`; `hub/img/studio/doors/a-{1400,1100,700}`, `b-{1200,900,600}`, `c-{1000,700,480}`). The workshop's façade in one frame: a navy cornice (NUMIDEA LABS, the coordinates in brass), three bays 5fr : 4fr : 3fr between 2px ink pilasters on one ground line, pictures 5:4, 1:1 and 3:4 so the three are the same height at every width without side crops, and under each bay its plate. 01 · Le jour: the shop front by day with Yasser in the doorway; the only red button, to the contact. 02 · La nuit, et au-delà: the arched door ajar onto another night, Kūro on the threshold; to the world's page. 03 · Le manuel: the lit window, Kūro over the laptop; to the manual, with the lessons, the nomad road book and the radio. The heading is the question ("Trois portes. Laquelle est la vôtre ?", `doors.title`); the premise is the lead beside it. A bay's picture is an `aria-hidden` alias of its button, so a bay is one tab stop; 13 stops, all at least 44 px. Hover lights a bay (red doormat, a glow, the arrow nudges, mirrored in RTL); there is no face swap. The cornice drops in, the pictures roll up like shutters one after another, the ground line draws and the plates rise, only when the street is below the fold; a bay pressed for another page stays lit for 167 ms before the page lift.

**Contact: the open door** (`#contact`; `hub/img/studio/doors/porte-{1200,800,480}`, 4:5, a 4:3 crop under 560 px). The workshop door open at night: Yasser in the frame holds a blank board, Kūro on the step. "SALUT." is HTML on the painted board, sized in container units from the measured board box. A brass place chip (`contact.place`, "LA PORTE"). The three contact stickers left (and their files: `mascot/clean/y-sign.webp`, `loops/yasser-wave*.webp`). The scene unrolls, the board stamps, the aside writes itself and the chip lands, done by 1.333 s, only when the section is below the fold. The façade is navy stone, not the cream plaster of the doors (an owner item).

**The footer strip** (the Studio, the world's page and the manual; `hub/img/studio/night/skyline-{2640,1320}`). The town at night over the colophon, 8:1 (3:1 under 700 px, anchored at its right foot), painted without Kūro. One window, the workshop, lights once: a navy cover over it is cut away (83 ms, hard) half a beat after the strip arrives, and the page emits `numidea:window-lit`; with reduced motion or without script it is lit from the start. On the Studio and the world's page the sleeping Kūro picture sits on the sill; on the manual it is left out and the living Kūro (`hub/life.js`) takes the sill as a perch and looks up when the window lights. The colophon is three rows at every width (the five-column layout of the wide screen was a bug: one word per line).

**The brand section: the building in section** (`#brand`, `.st-layers`; `hub/img/studio/brand/section-{1200,800,480}` through `image-set`). "Votre logo n'est pas votre marque." is answered by a framed 4:5 cross-section of the workshop: the sign in the street, under the pavement the drawing room, the frame and the machines, the foundations where Kūro keeps watch. The four layer buttons are hit zones over the painted bands (with name chips; pressed is a red tint, hard cut); the waterline is the street line. `brand.aside` beside it, `brand.sectionAlt` visually hidden. The bands uncover top to bottom on first arrival.

**Kūro's window** (`hub/img/studio/night/kuro-window-{900,600,360}`, 4:5): one drawing used twice. On the Studio's FAQ it is a sticky framed panel in the second column from 1100 px (the phone keeps the small actor below 1100); on the home FAQ it is a sticky framed panel in the left column from 1100 px, capped at 320 px wide (`hub/img/...`, moved down to `../hub/` for en/ and ar/ by build-lang). It unrolls once. `faq.winAlt` on both.

**The Studio's founder plate.** From 1100 px the heading sits in the plate's empty paper on the physical left (also in Arabic) and unmasks after the plate's entrance; the floor group is a framed panel with an ink mono label (`founder.floor`). The phone photo crop is 4:3 at 78% 50%.

**The home's founder** (`assets/illus/founder-night-{960,480}`): a framed 4:5 night plate with a red hard shadow filling the right column from 1100 px, a full-width 4:3 crop at 50% 28% on a phone. It is the founder's face on the home: there is no photograph (owner, wave 3, 2026-11-24), and the photo slot is gone. `founder.sceneAlt` updated. `yasser-coffee.webp` and `yasser-facepalm.webp` are no longer named by the home or the 404.

**The home's services** (`assets/illus/svc-{sites,identity,auto,market,strategy}-400`, 400x300): five spot drawings of workshop objects between each row's title and category, from 1100 px only (lazy and hidden below, so a phone fetches none). The band above OFFRE SIGNATURE is gone.

**The 404: the road** (`assets/illus/road-404-{1200,600}`, 3:2; `dunes-404.webp` deleted). An empty road at night at the town's edge: Yasser hides his face by a road marker, Kūro sits on it, the workshop still lit in the distance. The plaque is blank (the page prints 404 itself). Built by the head script from the site root with srcset and the alt in three languages; Kūro's name is red as the voice; the picture is narrowed by the screen's height so the home button stays on a 900 px screen. It unrolls on load, then Kūro's line writes itself.

**The price guide and the sheets.** The guide's three ranges sit on a cream receipt (dashed rules, zigzag foot) stamped once with a red "Prix publié" seal (`tarifs.seal`; still under reduced motion); from 760 to 1099 px, where the receipt is the hero's narrow second column, its side margins drop to 12 px and its figures to 20 px so the widest range and its currency stay on the paper; section 04 opens with a framed 4:3 DOURO·8 panel linking to the Studio's console (`tarifs.console`). Live project sheets carry a red 済 "Livré" seal beside EN LIGNE and red seal dots for the deliverables.

**Crops fixed** (CSS only): the Studio's lessons get a framed figure (the tab's own drawing and "L1 · title") in a second column from 1000 px; the empty right of LE BUILDER holds Kūro with his "Kūro a coupé les câbles." line and two cut-cable stubs; the Heetch cover shows the whole poster on a phone; the stat tiles align to the top under 560 px; the home's atelier scene stays stacked to 1000 px (1000/560 at 50% 30% on a phone); the home hero plate is 16:10 on phones and tablets. From 1000 px the atelier picture keeps the file's ratio (1000/671) before it loads, so the band does not grow under the reader when the lazy picture arrives.

**The brand books and the bible** (books owner): on a tablet (641-1023 px) the 3x3 grids are three-across thumbnails as on a phone, a tap opens the post large; full posts three across from 1024 px (the bible's 3x4 grid is unchanged). Swipe rows keep each card's own height; AlmaFlow's infographic pair is two cards on a phone. The Numidea cast: label at the top, the picture standing on the cell's lower border, at most 190 px tall, four across from 900 px. The Traveler poster wall: five across from 1100 px, two below (held to 760 px). The bible's "Head to toe": three across from 1100 px; the seated duo takes its card's full width.

**The transitions** (all on the 90 BPM grid, `--m-*` tokens, transform, opacity and clip-path only, nothing loops, nothing under reduced motion, a block visible at load never hidden):
- T01: the bar is its own view-transition group (`site-nav` on the home), held still through the page lift (not while the Studio's sting is pending);
- T02: a viewer grows out of the pressed thumbnail and closes back into it (the Studio's viewer, the scene viewer, the books' post viewer: 333 ms enter, 250 ms exit); one close path for the button, the backdrop, Escape and a swipe;
- T03: the home's planche heads arrive as one phrase;
- T04: the Bordj Steel and AlmaFlow card captures fly into their frames on the project sheet (`pageswap` on the home, `pagereveal` on scene/); Alliance is left out (its card is a crop that does not match the sheet's frame);
- T05: the Studio's 22 kicker seals stamp 167 ms after their block rises (below the fold only);
- T07: pictures unroll (the doors, the world and Lab pictures, the home's work captures and atelier scene, the framed plates, Kūro's window, the 404 road);
- T08: a lesson panel slides 16 px in from the side its tab lies on (`.is-slide`, 333 ms) and the stamp count rolls; Kūro's trip waits for the panel to rest;
- T09: the VU badges stamp, the pips pop and the case counter rolls;
- T10: the wedge: the strikes draw, the direct line draws at 833 ms, LE BUILDER stamps at 1.5 s;
- T12: the books' poster wall and feeds, the bible's actors and feed paste up one at a time (12 px from -1.5deg, 500 ms, a sixteenth apart, the last by 1.21 s);
- T15: the home services' crimson tick draws in and widens on hover;
- T16: a reel tile lifts on hover and its play mark shrinks away.
- La carte (2026-11-21, replaces the reel on the Studio): a card rises, its mockup unrolls, its price tag prints from its eye and swings once, the 印 seal stamps (`hub/css/carte.css`, --m-* tokens, transform/opacity/clip-path), once per card per visit; a tab change cuts; reduced motion shows every tag printed. The reel itself now lives in la fabrique, scene 04.
Page changes are the cross-document page lift (500 ms); the JavaScript paper wipes are gone. Not done: the travelling selection frame (T08), the seal's flight to the world's page (T13), the language swap's hero glide (T14).

**The reel.** The rig, console and passage posters were re-taken from their clips at `posterAt` (rig 0, console 0, passage 2.5; `hub/src/reel.json`, read by `scripts/motion-add.mjs`); the console clip is cropped to its content; the opening was re-recorded from the fixed intro ("2,7 s · à chaque visite"). The passage clip still shows the old doors and the paper wipe until it is recorded again (an owner item).

## The model sheet: one Yasser, one Kūro (2026-11-24)

Every drawing of the two of them, whoever or whatever makes it, is held to
this sheet. **The art style may change from one series to another (the rig's
anime cel, the Librairie's posters, the pixel row, the stickers), as long as
it changes consistently across a series and the traits below hold in every
style** (owner, 2026-11-24). A drawing that misses a locked trait is off-model: it is redrawn,
cropped so the trait does not read, or not published. Lighting may change
(lamp-warm, night-cool); the traits may not. The side-by-side that started
this sheet is in the project files (`characters/model-drift.jpg`).

**Yasser** (the founder himself; always a drawing, never a photograph):
- Skin: deep brown, the rig's tone (`hub/bible/art/rig-y-base.webp`). Never lightened.
- Face: long, narrow chin, heavy-lidded eyes, round thin-rimmed glasses.
- Hair: long black locs; worn loose or tied up (topknot, red hairsticks). Loose strands and tied-up locs are the same hair, not drift (owner, 2026-11-24).
- Clothes: black turtleneck; the oversized cream coat with red sleeve patches
  (the Numidea mark on the patch); black cargo trousers; cream sneakers.
- Props he can hold: the coffee cup, a tablet, a board. Never a cigarette, never a logo of a third party.

**Kūro** (the black cat):
- Fur: jet black, flat, a cool ink black (no brown, no navy). Rim light may be warm or cool, the fur stays black.
- Eyes: amber, round, heavy-lidded when unimpressed.
- Red collar with a small tag. Pink inner ears.
- Body: compact, short muzzle; deadpan rather than cute.

**Reference set** (on-model, use these when briefing new art): `hub/bible/art/rig-y-base`,
`actor-*`, `face-*`, `pose-*` for Yasser; `kuro-judge`, `kuro-stamp`, `kuro-loaf`, `rig-k-base` for Kūro.

**Fixes made on 2026-11-24 (characters C1):** `kuro-sit`, `kuro-paw` (brown) and the Librairie's
`cast/kuro` (navy) were recoloured to canon black by `scripts/kuro-canon.mjs` (run it again after
`npm run hub:art`, which cuts the two sit/paw files brown from the masters). The two unused founder
cut-outs (`assets/illus/yasser-coffee`, `yasser-facepalm`) were deleted. Yasser's skin was taken
back to the rig's tone (seeded skin mask, per-channel gain 0.76/0.59/0.55; the tools are kept in the
project files, `characters/tools/`) on the workbench scene (`hub/img/studio/m/diorama{,.full}`,
`assets/illus/workbench-night{,-560}`, whose Kūro was taken to canon black too) and on the Studio's
"What I make" trio (`hub/img/studio/make/*`, the artist's Kūro too). The last two off-model files, the bible's pixel figure (`sil-5`) and the animated `yasser-lost` sticker, both lighter-skinned,
were retired on 2026-11-27 (post 8 shows `rig-y-glasses` in ink; section 08 shows a picture from the owner's story book). The traveller figure (wavy hair,
indigo coat, yellow scarf) was pulled back to canon at the owner's word (2026-11-24): the Librairie's
`cast/yasser-traveller` and the Fabrique's `atelier/yasser-traveller-sit` now carry the bible's seated
`pose-laptop`, the Fabrique's `atelier/yasser-traveller{,-300}` the standing `actor-pointup-a`, at the
files' own sizes (the file names are kept so no page changes). The MERCURY red-coat traveller of the
posters is a separate film world and is not changed.

## Le fil d'or: the lore (owner, 2026-12-04)

The world's spine, signed off by the owner. One rule carries it, and it is the studio's own pitch told as myth:
**in Numidea, every work is a thread, and a thread that passes through too many hands breaks.**

- **The thread.** Every work runs as a thread from the first idea to the delivery. Handed from hand to hand, it frays,
  then snaps.
- **The calamity.** A snapped thread does not vanish: it becomes a calamity, a part of Numidea where something stops
  working. The loose ends pile up under the city, in the old servers (episode 0, panel 8).
- **The golden thread** (*fil d'or* / *golden thread* / الخيط الذهبي, gold `#E9B949` on the home and in the story). It shows
  itself only to someone who holds a work from start to finish. It is a chain of thoughts made visible: each knot pulls
  the next. Followed, it leads to the next calamity.
- **Why Yasser works alone.** Once, a client project went through too many hands; the team broke its thread and a
  calamity followed. That is his wound and his rule. It is never told in full: one panel at a time, across episodes.
  Working alone is his gift and his flaw; the long arc is learning who he can hand the thread to.
- **Kūro.** A cat is not a hand, so he alone may touch the thread. He finds its ends; he did not make them. **Who left
  the card stays a mystery** (owner, 2026-12-04).
- **La carte.** A card and a map. Lit, it shows where the thread runs: five black knots, five calamities.
- **The mantra:** « Tiens le fil. » / "Hold the thread." / «أمسك الخيط.»

How it is written (measured against Azuki, 2026-11-30): the place and the mantra are named, the rest stays a mystery.
Never more than three of these rules on a public page; the calamities are found, never listed, and a link from a story to
a course or a product is discovered, never announced. Yasser speaks (French tu, Darija in Arabic), Kūro answers in one
word, and a page never explains its own interface.

### The logic under the lore (story bible v2, 2026-12-18)

The working bible is the Claude Doc "Numidea story bible v2: the Loom" (https://claude.ai/artifact/83QqgiDM1kmQffC4RbQWX8). It adds the reason behind each rule above and changes none of them:
**abandoned work becomes a spirit** (the calamity: Japan's tsukumogami, the jnoun of abandoned houses, Jung's shadow), and
a calamity is never fought: it is understood and tied back, and that understanding is the lesson. Tech is *le fil* (the
line), creativity *le nœud* (the knot); Yasser has the line without the knot. Jung and his terms are never named on a
public page: the theory stays in the writers' room.

**La Carte's rumours.** Each city's dossier carries one rumour line (`carte/carte.js` `<city>R`, black knot ringed in
gold, `.ct-rumour`): BBA Les Routes mortes, Ghardaïa Les Paiements perdus, Oran Les Visages volés, Tamanrasset Le Jeu
truqué, Djanet (secret) La Fumée, which "carries a name Yasser knows". Rumours are the one place the calamities are
named, one per city, found by opening it; no page lists them together. Each city's line also states one true local fact
(BBA's electronics, the M'zab's thousand-year towns, raï, the Hoggar crossed by the stars).

## The motifs: one meaning each (2026-11-30, grounded in the thread 2026-12-04)

Yasser and Kūro's world reuses a few objects and marks. Each one means **one thing**, everywhere it appears, so a
visitor who has met it once can read it the next time without being told. A motif is never decoration: if it is on
a page, it is doing its job there, or it comes off.

| Motif | Means | First met | Where it comes back |
|---|---|---|---|
| **The golden thread** (a gold line, `#E9B949`) | *The work, held whole.* Follow it. | the home's dawn scene (the card tied to it, out the window) | « La dernière page »: from the lit card down the whole page |
| **The lamp** (the lantern mark, `assets/cast/marks.js` `lamp`) | *The thread passes here: look closer.* | the home's dawn scene (its own thread) | any object or panel worth inspecting |
| **The card** (the glowing tarot-sized card) | *A thread end, and the map.* It opens what is closed. | the home; « La dernière page », panels 2 and 4 (the touch) | the vault, the cockpit (the map), the dashboard of the last panel |
| **The staircase** | *A path drawn before it exists.* | the sketch, panel 3 | the Casbah at dawn (the same stairs, real) |
| **The paw** (marks.js `paw`) | *Kūro passed here.* A joke to find, never a clue. | anywhere marks.js runs | — |
| **The stamp** (marks.js `stamp`, the red seal) | *A knot tied: settled, delivered.* It closes a thread. | the last insert of « La dernière page », where Kūro stamps it | a solved calamity, a finished episode, a delivered order |
| **The compass rose** | *The next direction.* Held for the next story; not used as a clue yet. | the Casbah's paving, the cockpit's pendant | — |

Rules:
1. **One meaning.** A motif never takes a second meaning on a new page. A new meaning needs a new motif.
2. **Seen before it matters.** A motif works as a clue only once the visitor could have met it (the home, or earlier in
   the same story). The first time, it is shown plainly, in a panel or a scene of its own.
3. **Never decorative.** A lamp, a card or a stamp placed only to fill a corner is removed. The paw is the one
   motif that is allowed to be just play.
4. **The card's state is the visitor's.** « La dernière page » saves `numidea-card` ({v:1, lit:<time>}) when the
   visitor lights the card. A later page may read it (show the card lit, or ask for it) and must still work when it is
   absent.
5. **Each panel has a job.** In a story sequence every panel establishes a place, plants something, reveals it, directs
   the eye, makes a choice matter or closes a thread. Its job is written beside it in the source
   (`hub/src/histoire.html`). Text is lettered (balloons, sound effects, at most one narration box an episode); it says
   what the picture cannot, and the alt text describes the picture.

## The calculator: a receipt that adds up, and the console (2026-11-16)

**The rule.** A quote is a list of lines and its total is their exact sum. It is never rounded after it is summed: the owner found the old calculator "broken", and one cause was a total that its parts did not add up to. `ESTIMATE.quote()` in `assets/app.js` returns `lines` (`base`, `extra`, `opt`, `studio`, `rush`); every display of a quote (the home, the price guide, the Studio) prints those lines. Lines are in dinars, the currency the prices are set in; a converted total keeps its "≈". `scripts/check.mjs` 8c holds the rule on every type, size, option set and pace.

**No dead control.** A step of the size control prints a different receipt once the package's base size is passed, and under it the receipt says what the package covers ("Forfait, jusqu'à 5 pages"). The Studio draws that zone under the range. A Vitrine that would cost more than the Studio package shows the difference as its own line, "Formule Studio appliquée".

**The console, DOURO·8** (the Studio's `#pricing`; it prices client projects only since the split of 2026-11-16: coaching is booked from the manual page). An original drawing in CSS, not a copy of an existing character: a paper body on the dark band, a night-navy screen (the navy of the night panels) with a three-mood pixel face and the total, keys that travel 3px when pressed, a teal pad (up and down walk the project types, minus and plus step the size), a round red key to the contact card, and beside it the cream receipt with a torn edge. The screen is VT323 (the file WorkspaceHQ already hosts; `hub/fonts/lazy-console.css`, fetched as the console nears). Red is the action, teal the pad, navy the night screen. Nothing on it moves by itself: the rows and the face answer a change once, and reduced motion stops both.

**The market in the calculator.** Three bars (Algeria, France, United States) from the price guide's sourced table (`MARKET`, `assets/app.js` 14), each in its own currency on one logarithmic scale, with the estimate laid across in red. A type without a sourced row shows none.

## Three pages, three readers (2026-11-16, the world's page 2026-11-18; la fabrique, a fourth, 2026-11-19)

The Studio (`/hub/`) is the client's page and reads in a buyer's order, proof before price: the opening, the doors, the problem, what we do, the Aperçu, client work, then the method and the prices, the brand, the web, then the studio, the questions and the contact. The motion reel sits under the motion line of the services: it shows a service. Nothing on it sells to another reader: its calculator prices client projects only, and motion is one line of the services list with its reel in the Lab.

The manual (`/hub/manuel.html`) is the learner's page: the lessons first, which are free, then the coaching services at their fixed prices, then a way back to the Studio. It has no calculator; a service is booked with a WhatsApp line that names it and its price. The Studio opens on it through a third, slimmer door; the two big doors stay the client's and the world's.

The world (`/hub/monde.html`) is the page of whoever came for the characters: the codex, the personal dossiers 06 to 08, the Lab and the diary. Since 2026-11-24 (Q-08) the founder's extras live in the diary, not on the Studio: the night desk is the diary's head picture (with the Studio's alt text, `founder.photo`), the three modes (`founder.modes`) sit under the diary's title, and the coffee break (the two-frame duo, `founder.floor`) and the two polaroids (`founder.desk`, `founder.stickers`, ink captions on their paper, though the diary is night; « LE BUREAU » shows the Studio's daylight desk, `desk3`, which the page does not otherwise print) close the strip; the Studio's `#studio` keeps the plate and the facts, in two columns from 900 px (facts, then quote, motto and the team). Its lead is `world.note` (2026-11-24, W-04; the owner-approved premise `doors.premise` sits under it as a small note): dossiers 06 and 07 are personal, 08 gathers the founder's design work published on Behance, client work included, and the delivered sites and the prices are on the Studio. Until then it was one plain line that said nothing there was a client's, which 08 contradicted. It was the Studio's back half until 2026-11-18; the Studio's second door, its bar and its footer lead to it, and it leads back with the same band as the manual. It sells nothing.

La fabrique (`/hub/fabrique.html`, 2026-11-19) is the page of a client who wants to see how the work is made: four scenes, each with what it delivers at the published price and a link to the console; then a short course built around one project (the application's six lessons and the web3 engineering track's six, the latter published as education with the owner's line that the studio does not build the chain part). It sells only what the Studio sells, at the Studio's prices, and leads back to the console. The Studio links to it from its day door, under its four service cards, from the brand section, the motion line, its menu and its footer.

A new block goes on the page of the reader it is for. If it is for none of the four, it is not for the Studio.

**The two client courses (manual, 2026-11-19).** The manual carries two courses written for buyers, after the money lessons: `#marque` "Le logo vient après" (nine stops) and `#web3` "Le web3, sans fumée" (eight stops), in the lessons' shell (`data-ls`). They are the manual's only blocks that end in a sale, and they end in it the same way: a brief. The web3 course routes to ordinary work only (a site, an application, card or transfer payment, an automation) and says so in the owner's sentence (`web3c.items.2.scope.line`): the studio does not build the chain part. Its crypto screens carry `money.note1` and `money.note2` by key.

**The brief rule.** A course's last stop is a brief laid out like the console's receipt, filled only from the visitor's own answers; every row links back to the stop that filled it, and an empty answer prints as a blank, never as a guess. Its price comes from the calculator's own `quote()` (through `priceKit`), never typed: a brief whose answers end in "maybe chain" prints no price, only the scope sentence, and offers no 1:1 call. The brief leaves the device only when the visitor presses (WhatsApp, the home page's contact form, copy, print); answers stay in `localStorage` (`numidea-brief-<set>`) and are cleared by its own button. Each legal line is printed once in the sent text; the sent text is capped at 6 000 encoded characters (rows drop from the end), the printed brief stays whole.

**The web3 course's two paths (2026-11-21).** Under the course's plate the visitor chooses a way in: « J'ai un projet à préparer » (the eight-step buyer path, which ends in the brief) or « Je veux comprendre le web3 » (nine modules, 33 stops, on the owner's decision of 2026-11-21). The choice is a radiogroup kept on the device and never written into the brief; with no choice the page opens on the buyer path. The two paths point at each other and nothing more: each buyer stop has one « Pour comprendre » line to the module stop that explains it, each module ends with a bridge to the buyer stop it serves and two question chips that print in the brief as « Mes questions pour le prestataire ». A module sells nothing and names no price; only the buyer path ends in the brief. A module stop is the lesson rule above, at the course's size: a short explanation, one lab, the misconception and what is true, its sources, the brief one press away, one question. The names law holds for both paths: a project, chain or tool is named only in the stops the curriculum needs it, as an example from its own documentation; some names are never printed; the buyer path's lines and the brief's questions name none.

**The lab rule (2026-11-21).** A lab is a small diagram the visitor works, in the page and nowhere else: no network call, no real chain, wallet or account key (demo keys live in memory only), nothing kept after the page closes, nothing written into the brief. Its numbers are worked out in the browser or carry their source; a lab that cannot do the real thing in a browser says so (the chains' curves, a real CID). A lab never invites a trade, a loan, a stake or a deposit, and a lab about money carries the mechanism line (`web3c.x.mech`). Without scripts it shows a still state with the same numbers; it moves only when pressed, never loops, and with reduced motion nothing moves. Its controls are real buttons, inputs and radiogroups (arrows reversed in Arabic), with one live line that says what happened. The code lives in `hub/web3x.js`, one function per kind, loaded when a module opens.

**Story cases (2026-11-21).** Each client course follows one invented case, never a real client: Pâtisserie Hodna (Nadia) in the brand course, Samia's gym in the web3 course. A case sits in a closed block labelled « exemple inventé » on every stop and ends in its own finished brief under the visitor's; its picture's alt text says « Exemple inventé » too. A case shows how an answer reads; it never supplies a fact, a price or a quote the course does not already source.

**The owner's own drawing style stays on three pages** (the world page, la fabrique, and since the owner's decision of 2026-11-21 (L12) the Librairie Lanterne: its « Le cours du soir » atlas is his Field Atlas, plates and cut-outs as he composed them, and the other atlases stand his five cut-outs on the new act plates under the no-doubles rule, a character painted in a plate never getting a cut-out twin in a new pairing). Before that decision this rule read: **The owner's own drawing style stays on two pages.** The owner's hand-drawn characters as he drew them (the traveller Yasser, the crouching Kūro, Ratman, Techno Pigeon, MERCURY's reference sheets, the crew on the ledge, the Lab's new pieces) appear on the world page and on la fabrique only. The Studio, the manual and the home keep the house scenes; a character of the owner's style that is not in the bible (Ratman, Techno Pigeon) is a speaker in Latin letters, never a codex entry. Which rat is canon (MERCURY's grey rat or the tan Ratman) is the owner's open question (OWNER-CONTENT §40): until he answers, the two never share a page.

## The world's voice (2026-11-16)

The site speaks in two registers, and the rule is where each one goes.

**The plain register** carries everything a client must understand or a search engine must read: page titles and descriptions, the first heading of a page that states an offer (the home page's, the price guide's), the offer, prices, terms, the answers to questions, a lesson's facts, a button's label. It uses the words a client would type ("site vitrine", "application web", "prix d'un site web en Algérie"), says the city, and never trades clarity for style. A title is unique to its page, short, and says what the page offers and where the studio is; a description is one or two sentences with the page's most relevant points.

**The world's register** carries the rest: the lines under a card, the codex, the dossiers of the founder's own projects, the Lab, Kūro's asides, the labels in the margins. It fuses two things.
- *Signal.* Short, present tense, concrete. A tag and a number before an adjective ("/ 02 · THE ENGINE", "2–6 SEMAINES"). The cadence of things that ship: a build, a receipt, a version. Confidence without boasting; one dry joke, never two.
- *Relic.* The cadence of an object's description: what the thing is; whose it is or who made it; what it does or what it costs; then a last line that turns, a rule, a warning or a dry aside ("Il ne se demande pas ; il se mérite."). It states the function and lets the history show through.

**Rules.**
1. One fact per sentence, and every fact is true of the site today: an entry may be wry, never invented. If a sentence cannot be checked against the site, it is cut.
2. Only our own words: the night workshop, the seal, the Aperçu, the receipt, the console, the manual, the radio, Kūro as the gate. No slang, name or term borrowed from another world; no profanity. *Amended 2026-11-30 (owner, track 3 of the SEO and voice thread):* on the world and game pages only, the borrowed words of the glossary in "Kūro's voice" below are allowed, under its rules. Every page a buyer or a search engine reads keeps this rule as written.
3. The search words stay in the sentence. A service card still says "sites vitrines, e-commerce et applications web sur mesure" before it says anything else.
4. A link says where it leads ("Chiffrer un projet avec la console"), never "ici" or an arrow alone.
5. The last line is short. If it explains itself, it is not a last line.
6. Three languages carry the same register; product and world names stay in Latin letters (DOURO·8, MERCURY, tr4veler.exe, VOIDSPLUNKER.std).

**Section headlines** on the Studio may speak in the world's register, because the label above each one carries the section's plain name: the pair is read together. A headline still states something its section shows ("Vite. Solide. Trouvé." over the three cards on speed, hosting and search). A page's title always stays plain. The Studio's first heading speaks in the world's register by the owner's decision of 2026-11-17 ("Votre idée. Une seule main. Votre logiciel."), on two conditions. It is written for its column: short sentences of two or three words, because the heading sits beside the character and a long line breaks into single words. And, on one condition that holds for any first heading written this way: the label above it and the line below it say in plain words what the studio is, where it is and what it makes. Since 2026-11-24 (wave 2, Q-06, taken by default, reversible) that label says web first: « / STUDIO WEB ET LOGICIEL · BORDJ BOU ARRÉRIDJ · FR·EN·AR » (`hero.kicker`; EN "/ WEB AND SOFTWARE STUDIO · …", AR « / استوديو ويب وبرمجيات · … », AR review), because the home sends buyers here with a web promise; the heading is unchanged.

**Section labels** carry both registers in one line: the number and the plain name first, then one tag of two or three words in the signal register ("/ 05 · LA MÉTHODE · CINQ TEMPS"). The tag states a fact about the section, never a mood.

**The codex** (the Studio, in the world's plate) is the register's reference: thirteen entries (12 « Le fil d'or » and 13 « Les calamités » added 2026-12-18), each a number, a name and a type tag, opening on three or four sentences and one link. A new recurring name on the site gets an entry there, or it is not a name yet.

## Kūro's voice (2026-11-30)

Kūro and the game UI speak a light Japanese and gamer voice; Yasser keeps the dry signal voice; everything a buyer or a search engine reads stays plain. The working guide, with its reasons, is the Claude Doc "Kūro's voice guide" (https://claude.ai/artifact/RGCU8F9o8mVD5qKu3ZQBxV).

| Surface | Voice |
| --- | --- |
| Kūro's lines, game toasts, rank-ups, tape banners (`lant.enq.v.kuro.*`, `lant.ui.game.*`, `lant.ui.done`) | World voice plus the glossary |
| Codex, Lantern shelves, la carte, game layer | World voice, glossary allowed, sparingly |
| Yasser's lines (`lant.ui.game.u.3`, `.u.4`, …) | Dry signal voice, no borrowed words |
| Home, prices, price guide, titles, descriptions, buttons, privacy lines | Plain register, unchanged |

**Rules.**
1. One borrowed word per line, at most.
2. A kana or kanji stamp always sits beside its word, never alone (« Quartier fait 完了 »). The stamp is decoration; the French, English or Arabic word carries the meaning.
3. The glossary below is the whole vocabulary. A word not in it is not used until it is added here.
4. Kaomoji only in Kūro's lines and game toasts, one per line, from five: (=^･ω･^=) ( ˘ω˘ )zZ (๑•̀ㅂ•́)و ✧ (¬_¬) ( •̀ω•́ )✧.
5. Rule 1 above still holds: a borrowed word dresses a fact, it never invents one.
6. Arabic: the stamp plus the Arabic word, never Japanese in Latin letters.
7. The scripts (hub/game.js, hub/lanterne.js, hub/enquetes.js) set each stamp and kaomoji in `<span class="kana" aria-hidden="true">` and strip them from live regions and alt text, so a screen reader hears only the plain word. An alt text never carries one.
8. `npm run check` fails on a stamp or kaomoji outside the game and world keys, or in any page's title or description.

**Glossary** (the romaji is for us, never printed).

| FR | EN | AR | Stamp |
| --- | --- | --- | --- |
| Quartier fait | District clear | أُنجز الحيّ | 完了 (kanryō) |
| Rang | Rank | رتبة | 段 (dan) |
| Niveau supérieur | Level up | ارتقاء | レベルアップ (reberu appu) |
| Quête | Quest | مهمّة | クエスト (kuesuto) |
| Enquête résolue | Case closed | حُلّت القضية | 解決 (kaiketsu) |
| Sceau | Seal | ختم | 印 (in) |
| Tampon | Stamp | ختم الموافقة | 判子 (hanko) |
| Encre | Encre | حبر | 墨 (sumi) |
| Sac | Kit | حقيبة | 道具 (dōgu) |
| Carnet | Notebook | دفتر | 手帳 (techō) |
| Souvenir | Keepsake | تذكار | 記念品 (kinenhin) |
| Épisode | Episode | حلقة | 話 (wa) |
| Livre terminé | Book done | اكتمل الكتاب | 読了 (dokuryō) |
| Dernier rang | Max rank | آخر رتبة | 最高 (saikō) |
| Le billet du soir | Tonight's slip | بطاقة الليلة | 今夜 (kon'ya) |
| Lanterne | Lantern | الفانوس | 提灯 (chōchin) |
| Atelier de nuit | Night workshop | ورشة الليل | 夜の工房 (yoru no kōbō) |
| Chat noir | Black cat | قطّ أسود | 黒猫 (kuroneko) |
| L'équipe | Crew | الرفاق | 仲間 (nakama) |
| Combo | Combo | سلسلة | コンボ (konbo) |
| Coup critique | Crit | ضربة حاسمة | 会心 (kaishin) |
| Boss | Boss | الزعيم | ボス (bosu) |
| Sauvegardé | Saved | حُفظ | セーブ (sēbu) |
| Secret trouvé | Secret found | سرّ مكتشف | 秘密 (himitsu) |
| Rare | Rare | نادر | レア (rea) |
| Légendaire | Legendary | أسطوري | 伝説 (densetsu) |
| Senpai | Senpai | الزميل الأقدم | 先輩 (senpai) |
| Bien joué | GG | أحسنت | お見事 (o-migoto) |
| Encore une | One more run | جولة أخرى | もう一回 (mō ikkai) |
| Bonne nuit | Good night | تصبح على خير | おやすみ (oyasumi) |

In French and English the fan words (L'équipe to Encore une) may print as the fan word itself (« nakama », « GG », « senpai »); in Arabic only the Arabic word prints, with its stamp. Combo, crit, boss, saved and secret describe mechanics: they are used only once the game has that mechanic (rule 1).

## French and Arabic register (2026-12-04)

Owner's picks (copy survey, accepted 2026-12-04). Interface, prices, lessons and narration: plain modern Arabic, and French in *vous* (Studio, prices, courses) or *tu* (story, games). **Yasser's spoken lines are Algerian Darija in Arabic letters, full sentences; Kūro's verdicts are Darija one-worders** (مليح، صحّا، لالا). Darija never appears in a menu label, a button, a form, a price or a lesson. French pages carry one Algerian word per scene at most, in a character's mouth. In a book of the Lanterne, « quartier » is مرحلة in Arabic. Western digits, ← as the forward arrow, «…» quotes, no em-dash as a clause joint. The calques to stop writing and the Darija lexicon in use are in the voice sheet (project files: voice/VOICE.md). The Arabic is signed off by the owner, who is the native reader.

## The road book (2026-11-16)

"Le carnet de route" is the third set of lessons on the manual, about working from anywhere. It follows the lessons' rule and adds three of its own. **A calculator starts on examples and says so**: a starting value is never presented as an average or a benchmark, and the result is the visitor's own arithmetic. **Advice names who gives it**: a security or travel tip is attributed in the sentence itself ("l'ANSSI conseille", "le NCSC recommande"), in the source's own strength (an agency that says "when possible" is not made to say "never"), and a vendor's figure is called the vendor's. **Where the answer depends on the reader's country or status, the lesson gives the question to ask and whom to ask**, not a rule. When the set quotes the studio's own terms it quotes them as published on the home page, and says they are terms, not a legal template. Its dress is a passport: a strip of eight stops joined by a dashed route, inked in red as they are earned; brass for the labels, as for a place.

## Play, by our own rules (2026-11-16)

The site teaches gamification ("Le jeu juste", on the manual) and is held to what it teaches. Its rules: nothing starts by itself; a price is never part of a game (the calculator's total is the exact sum of its lines); a reward is something to look at (a drawing, a sticker), never a discount and never traded for an address; what a visitor earns stays in their browser, with no account and no leaderboard; no streak to keep and no countdown. A figure in a lesson names its source, and says when the source is the company itself, a forecast, or a small study. The retro dress (pixel icons, the arcade face in a HUD line, a brass bar) uses the page's own palette: it is a costume for one course, not a second brand.

**The night cases (2026-11-23).** « Les enquêtes de nuit » is a game and keeps every rule above. Its three flames light on first tries and never dim; XP is a count that buys nothing and is never taken away; a replay cannot lower a score or farm one. There is no streak, no clock and no lock: every written depth is open, « le billet de ce soir » is undated and lost by nobody. « NUMIDEA LABS GAMES présente » is printed on its door only: a costume, not a second brand.

## Kūro on the page (2026-11-16)

On the manual Kūro is alive, and the rule that nothing loops still holds: he moves only in answer to the visitor (a scroll that ends, a lesson picked or answered, the radio, a card pointed at, or the keys while he is being played), one short trip at a time, and then he sits still. He never covers a word or a control: he sits only where the page's own layout leaves air, and his layer takes no click. He goes from one place to a far one through "the door" (he sinks behind an edge and rises behind another): he is the gate, as the bible says. His lines are short verdicts, never sentences ("Tamponné.", "Non.", "Plus fort."). With reduced motion he is the sleeping picture on the radio and nothing else. A reward on this site is a drawing, never a discount and never something asked back from the visitor.

**The night cases (2026-11-23).** There Kūro is painted asleep on the counter and speaks only verdicts of one to three words, in the answer box. His sprite appears on the card only (one still cell per title), never beside his painted self.

## Sound (2026-11-16)

The site has one source of sound, the workshop radio on the manual page, and it is silent until a visitor presses play: nothing is fetched before, nothing starts by itself, on any page, ever. Once on, it is always one press from silence (the shelf, or the small control at the foot of the screen), and its volume is the visitor's. Interface sounds, if any are added later, belong to the same switch: with the radio off the page makes no sound at all.

**Interface sounds exist since 2026-11-23**, on « Les enquêtes de nuit » only: eight short synthesised tones (a tap, a right answer, a miss, a closed case, and one per crew member), no audio file. They are under the radio's switch: no audio context is made before the radio plays, and with the radio off the page makes no sound at all. The page's button for it is worded for what it does, « Radio et sons : coupés / allumés » (it starts the music with the tones), on the door; the same switch is an icon in the bar of every other screen and at the end of the action row inside a case.

## Lessons (2026-11-16)

A lesson is one idea, one gesture and one question, in that order: two or three sentences, then something to press or type (one explanation at a time, or a figure worked out of the visitor's own numbers), then a question with three answers. A right answer stamps the lesson with the seal; a wrong one says so and lets the reader try again. Stamps stay on the visitor's device and are sent nowhere.

**What a lesson may say.** A figure in a lesson is either the visitor's own input or carries its source beside it. A rule that changes by country, bank or service is not stated as fact: the lesson says what to check and with whom. No provider is named unless its own page has been read for the reader's country. Anything about money that could be read as advice carries the two notes (education, not advice; the law where you live).

**On la fabrique (2026-11-19).** Two six-lesson sets in the same shell (`data-ls="chantier"` and `data-ls="chaine"`), with text-only tabs (`st-ls--bare`) until their pictures exist; their stops add a worked example, an exercise and a check in a closed `<details>`, so the visible part stays two or three sentences. A stop may be opened from the address (`?ls=<panel id>`), which is how la fabrique links into the manual's client courses.

**How it looks.** Lessons sit on a night plate (the navy of the night panels), as tabs with one small picture each, Kūro in every picture; the open lesson is a cream page. Keys press down 3px like the console's. Without scripts every lesson is laid out in full and the questions are not shown.

## Founder section — the CV is the source of truth

Every date, title and one-liner in the founder card's career panel comes from
`assets/cv_yasser_hamisse_2026.pdf` (since wave 3 the PDF is linked from the
Studio only, not from the home). The PDF is vector text over an empty
image overlay, so extract it with pdf.js (`pdfjs-dist`, legacy build);
pypdf breaks on this machine's cryptography binding. Edit the CV and the site
together.

- **Timeline order is the CV's:** current roles first, then past work newest
  first. It read as scrambled only because the site dropped the months and the
  "present" marker; ongoing roles now carry `.tl-now` (a filled rail node).
  Dates sit on their own line, because "Août 2025 – fév. 2026" fits no fixed
  column in every language. Arabic dates use the Maghreb month names
  (فيفري، أوت، جويلية).
- **The team is anonymized by design** (knowledge-base/archive/2026-06-snapshot/12-organization.md): initials
  only, with the KB's verified responsibilities. No names or genders are
  documented, so the copy uses no pronouns for D, S and T (noun forms in
  Arabic, where verbs are gendered).
- **The CV panel animates a `0fr -> 1fr` grid row**, not `max-height`. The
  1600px cap it replaced was already within 100px of the French content on a
  390px phone. The row that collapses (`.cv-clip`) must carry no padding or
  border, or it cannot reach 0 and the closed panel shows a stray rule.

### French punctuation

French puts a space before `;` `:` `!` `?` and inside « », and an ordinary
space there lets a line begin with the mark ("; animation d'ateliers"). The
French dictionaries now use U+202F before `; ! ?` and U+00A0 before `:` and
inside guillemets (27 strings, URLs untouched). New French copy should follow
suit.

## The atlas — engraved plates and animated icons

The creative direction is the footer's own line, *rooted in Numidia*: the page
reads as an engraved atlas of the region the studio works from. Five numbered
plates, each a generated engraving (white line art on black) used as a
luminance mask over `currentColor` — the `.ill` rule, so every plate re-inks
itself in all six palettes from one file:

| Plate | Where | File | Motion |
|---|---|---|---|
| I — Les Bibans | `.vista`, full-bleed under the hero (above 960px only) | `vista-far/mid/near.webp` | 3-layer parallax, a constellation that draws itself once |
| II — Arc de Trajan, Timgad | behind the `#work` header | `arch.webp` | parallax |
| III — Monnaies numides | beside the `#pricing` header (≥1100px) | `coin-*.webp` | three coins at three depths (parallax; they no longer turn) |
| IV — Cap Carbon, Béjaïa | behind the contact channels | `lighthouse.webp` | none (its beam went with the ambient layers) |
| V — Le Grand Erg | between `</main>` and the footer | `dunes.webp` | parallax |

A sixth plate, *Coupe des couches* (`strata.webp`, a core sample drilling
across), stood behind the tools section, "Nos outils". It left the page with
that section on 2026-10-26 (owner decision, see Page structure), and the
lighthouse and the erg moved up to IV and V.

Plus two uncaptioned figures: a lantern (fanous) hanging still in the `#faq`
gutter (≥1280px; its swing and its glow went), and the founder's workbench
behind the founder card. The
mid layer of plate I is a generic round tomb, **not** the Medracen — the
generation came back looking Greek, so it is never captioned as Medracen.

**Depth needs occlusion, and masks cannot occlude.** Each vista layer is two
boxes: a fill (`--void`-family colour) clipped to that layer's skyline, then the
ink. The skyline polygons are traced from the engravings by
`scripts/plates.mjs` (first bright pixel per column, 160 columns) and live in
the stylesheet. Fills get darker toward the viewer — aerial perspective — so
the near palms read as standing in front of the ridge, not printed over it.
Layers are wider than the viewport and hang below the frame by more than their
parallax cap, so no drift bares an edge.

**Masks load lazily.** ~1MB of engraving would otherwise arrive with first
paint. Mask URLs are only assigned under `.lz-on`, which app.js §15 adds a
screen ahead of the viewport. The head script sets `data-lz` on `<html>`; with
scripts off it is absent and `html:not([data-lz]) .lz` loads them eagerly.

**Plate I is not lazy, so phones do without it.** It starts about 1,075px down
on a 1280×900 desktop, inside the loader's 900px lookahead, so its three masks
(416 KB) arrive with the first screen: 33% of a phone visit in the 2026-10-26
audit, before any scroll. At 960px and below the vista is `display:none`
(owner decision, 2026-10-26): the observer never reports it, `.lz-on` is never
set, and with scripts off nothing under it is fetched either. At 640px and
below the in-section plates are hidden too, so a phone keeps plate V only.
Above 960px it still loads with the first screen; that costs no LCP, which is
the hero text, painted before the masks are requested. Since the proof band
became one line (2026-10-26, 178px shorter at 1280), plate II in #work starts
inside the lookahead too on a desktop: 1,525–1,883px down at 1024×768,
1280×900, 1440×900 and 1920×1080, so its mask (`arch.webp`, 86,364 B) also
arrived before any scroll there (not at 960×800, nor on a phone, where the
in-section plates are hidden). `npm run metrics` scrolls the whole page
before it counts, so it did not show this. The lookahead was narrowed to
300px on 2026-10-31 (F15), a screen and more of lead on a phone and enough
on a desktop at a flick, so plate II now waits for the scroll. Where the
vista is
gone, nothing covers the seam between the hero and the proof: the proof drops
its opaque ground (it was there so the vista's layers never slid under its
kicker).

**Captions are solid chips.** 10px type on hatching measured 4.0–4.4:1 under
axe wherever the line work is dense; each `.pl-cap` sits on `--void`, and over
any fade its plate carries (plate V's caption sat under the erg's fade to the
page colour, at 1.9:1; it is above it now, 7.4:1).

**Nothing loops, and the plates hold still.** The anti-slop rule stands and
`npm run audit` fails on any infinite animation. Since 2026-11-07 the home
page has no idle loops at all: the coins' turn, the lantern's swing and
glow, the beam's sweep, the sky's twinkle and the icons' sixteen idle moves
are gone. What moves is the reveal, the hero's rise (over by .6 s), each
icon's one draw-on, the constellation's one draw-on, the skeletons' shimmer
(5 s in all, while a capture loads) and the phone menu's 30 ms stagger:
nothing runs past 5 s in a view (WCAG 2.2.2). The `.live` class app.js still
toggles is inert on the home page.

### Animated icons (`.ai`)

21 inline icons on the 24×24 / 1.5-stroke grammar: tiers,
pricing models, estimator, market, onboarding steps, FAQ questions,
contact channels. Drawable parts carry **class `.p`** and
`pathLength="1"`; they draw in once (`.on`) and hold still: the idle loops
(`a-spin`, `a-pulse`, `a-swing` and the rest) were deleted with the
ambient layers, and those classes in the markup are inert.

**Never select drawable parts as `[pathLength]`.** Chromium does not invalidate
a camelCase SVG attribute selector when an ancestor's class changes:
`.ai.on [pathLength]` matched in DevTools, yet the computed style stayed stale
at `stroke-dashoffset:1`. Icons elsewhere only drew because an ancestor's
`.reveal` happened to restyle their subtree; the contact channels have no such
ancestor, so their icons never appeared. Selecting by class fixed it.

Icons go *beside* `data-i18n` elements, never inside: `applyLang` sets
`innerHTML`, which would delete them.

### Stock vs generated

The image service's stock icons cost **300 credits each** to download, and the
"animated icons" in stock are 600-credit video clips on coloured squares that
cannot follow the palette. Plates were generated instead (60 credits each);
icons are hand-drawn SVG, which costs nothing and re-inks per theme.

### `.mk-scroll` is a `<section>`

It became one so the validator would accept its accessible name — and so it
inherited the page's `section{padding:96px 0}`, putting 96px of empty frame
above and below the market table. It now sets `padding:0`. Any element turned
into a `<section>` for semantics must shed the section rhythm.

## Performance — what made scrolling slow

Measured with a Chrome trace while wheel-scrolling, CPU throttled 4×:

| | style recalc | script | idle (3s, untouched) |
|---|---|---|---|
| index, before | 4.5s | 2.0s | 0 |
| index, after | 0.95s | 0.5s | 0 |
| hub, before | 2.3s | 0.74s | 181 animation frames |
| hub, after | 0.69s | 0.41s | 0 |

**1. Parallax wrote inherited custom properties.** Both engines moved elements
by setting `--px/--py/--sy` on them every frame. Custom properties inherit, so
each write restyled the element's entire subtree — ~166 elements per pass for
39 moving ones. Now each element gets one plain `translate` (index) or
`transform` (hub) — not inherited, so only that element restyles — and only
when the value changed and the element is within 300px of the viewport.

**2. A forced synchronous style recalc per frame.** `aim()` read `scrollY`
inside the rAF callback, right after `frame()` had written styles: 45ms per
frame on the throttled CPU. The scroll position is now read in the scroll
event and cached.

**3. The hub's loop never stopped.** `requestAnimationFrame(frame)` ran
unconditionally, 60 times a second, for the life of the tab — and its scroll
handler called `getBoundingClientRect()` on every moving element per event
(layout thrash). Positions are now cached (on load and resize), and the loop
runs only while something is still easing.

**4. GPU work the headless numbers under-report.** On the hub:
`background-attachment:fixed` (Chrome repaints the whole viewport every scroll
frame — the glow now sits on a fixed `body::before`), a full-viewport noise
layer with `mix-blend-mode:overlay` over everything, and `filter:blur(60px)` on
a layer 140% of the viewport. Blend and blur are gone; the gradients were
already soft.

**5. Smaller ones.** The progress bar animated `width` (a layout per scroll
event) and read `scrollHeight` per event; it is now `transform:scaleX` with the
height cached via ResizeObserver. The three remaining PNG textures
(`px-*`, 562KB) are WebP (319KB) and lazy-loaded behind `.lz-on` like every
other plate.

Rules: never animate through inherited custom properties; never read layout
(`scrollY`, `getBoundingClientRect`, `scrollHeight`) after a style write in the
same frame; every rAF loop must have a stop condition.

### Scroll comfort (round 3)

Measured by real input, not `scrollTo`: wheel gestures at 1280×800, and touch
swipes (`Input.dispatchTouchEvent`; `synthesizeScrollGesture`'s touch source
does nothing in headless Chromium) at 390×844 with the CPU throttled 4×, top to
bottom of index.html. A plain page scrolled the same way drops 0 frames at 1280
and ~1% on the phone, so the page's own numbers are its own.

- **One read of the scroll position per event.** Six scroll listeners each
  read `scrollY`, around each other's writes, so each read forced a style
  recalculation: 2,198 forced recalcs (1.9s) in one phone scroll. A first
  listener now reads it once into `scrollPos`; the others only write.
- **Read content stays put on a touch screen.** A finger drags the page on
  the compositor; a main-thread translate is a frame or more behind it, eased
  on purpose, and text drifting against the finger read as the page swimming.
  Kickers, the hero plate and the card screenshots are `.px-still` there.
- **Touch decoration is scroll-linked, not scripted.** The layers that keep
  their depth on a touch screen (the vista above 960px, hero mesh, glyphs,
  footer ink) run one `ScrollTimeline` animation each, its keyframes the
  parallax formula sampled where the cap starts and stops clamping. Same
  resting positions as the eased loop, in step with the finger, no work per
  frame. The loop stays for a fine pointer (where its lag is the point) and
  for browsers without ScrollTimeline.
- **Read content is bounded at 12px** by default (decoration keeps 64): in a
  fast wheel scroll the eased lag carried a kicker 36px down onto its heading,
  32px below it at rest.
- **The progress bar is a scroll-driven CSS animation** where supported, so it
  is drawn on the compositor; app.js draws it otherwise and under reduced
  motion.
- **Skeleton shimmers pause off screen** (`.sk-run`): they animate a
  background, which restyles and repaints every frame wherever the box is.
- **scene/ had the hub's old problem**: its drafting-paper grid was
  `background-attachment:fixed` on body, meant to spare repaints; in Chrome
  it forces them. Ten wheel scrolls at 1280 cost 7.2s of raster
  (the whole viewport, every frame) and 431 paints; the grid now sits on a
  fixed `body::before` layer, identical on screen: 0.13s and 33 paints.
  Text over it may lose LCD subpixel antialiasing on low-DPI screens, as on
  index.html, which has used fixed layers all along.
- What is *not* the problem: every scroll and touch listener is passive, there
  is no scroll-snap, no `background-attachment:fixed` on index.html, no
  layout shift while scrolling (CLS 0), and anchor jumps land the heading
  clear of the navbar. Backdrop blur (navbar, card bars, title block) is most
  of what the 1280 run drops in headless software raster, but removing it
  changed nothing on the throttled phone, whose limit is the main thread.

| index.html, one scroll top to bottom (median of 3) | before round 3 | after |
|---|---|---|
| phone: frames over 25ms | 514 of 3,008 (17%) | 268 of 2,676 (10%) |
| phone: style recalculation | 4,065 (4.9s) | 2,528 (2.6s) |
| phone: script | 3.5s | 1.4s |
| phone: main thread busy | 32.9s | 20.5s |
| phone: read content moving against the finger | up to 30px | 0 |
| phone: reveal start after entering view, p50 / p90 / max | 167 / 258 / 600ms | −115 / −79 / 0ms |
| 1280: closest kicker to its heading while scrolling | −4px (overlap) | 20px |

Taken on a shared 4-CPU machine at load 2–4. The 1280 run drops the same
~18% of frames before and after: that is software raster of the backdrop
blur in headless Chromium, not the main thread.

What is left on the phone is the icons drawing themselves in (`ai-draw`, a
stroke animation the compositor cannot run): with it switched off the same
scroll drops ~140 frames instead of ~270 and the main thread does ~5s less.
It is left as designed: it does not touch the scroll itself, which runs on
the compositor with nothing that moves with it left on the main thread.

### Mobile audit (round 3)

Every page (index, scene/, hub/, workspacehq/, 404) at 320×568, 360×740,
375×667, 390×844, 414×896, 430×932 and in landscape at 667×375 and 844×390,
in fr/en/ar where the page has them, with touch emulation (`hasTouch`,
`isMobile`: coarse pointer, no hover). Real taps and swipes
(`Input.dispatchTouchEvent`), notch insets emulated with
`Emulation.setSafeAreaInsetsOverride` (47px a side and 21px below in
landscape, 34px below in portrait). What was found and changed:

| Where | Found | Now |
|---|---|---|
| Phone menu | the × hit-tested as the first link at 320×568, 360×740 en, 667×375 (links paint later, carry a transform, stretched full width) | × on top, links as wide as their words |
| Phone menu | list 719px tall on a 568px screen, 477–504px in landscape: Contact and/or the language switch below the fold of the dialog | type follows the height on short portrait phones; two columns in landscape; fits everywhere |
| Phone menu | × inside the 47px notch inset in landscape | inset by `env(safe-area-inset-*)` |
| Landscape 667×375 | navbar 73px + contact bar 69px = 38% of the screen | bar gives way on a short screen (as it already did at 844×390), back-to-top returns, navbar 57px: 15% |
| Contact form | fields at 15px: iOS zooms into them on focus | 16px under 960px and on a coarse pointer |
| Estimator slider | a vertical swipe starting on the track scrolled the page AND set the size (22 → 9 pages): Chrome on Android jumps the thumb on pointerdown | value restored on `pointercancel`; sideways drags unchanged |
| Estimator options | an option tapped off kept the ticked look (sticky `:hover`) | option, chip, plate-rail and "how we price" hovers behind `(hover:hover)` |
| Estimator options | "already in the plan" squeezed its label to 69px at 320 | its own line under 480px, tick on the box |
| Plate rail | a finger has no hover and Safari gives a tapped button no focus, so the deck left the slide just chosen 5.2s later (reproduced by dropping the tap's focus) | a touch pick holds the deck until the next touch outside the plate; a scroll that starts on the plate does not |
| Market table | scroll frame 178px at 320 with a 140px sticky label column: 38px of figures | frame 252px, label 112px, ~140px of figures |
| Contact email | broke as "…gmail.co / m" at 320 | breaks after the @ (`<wbr>`) |
| Vista caption | ran off the screen at 320 in French, cut at "ARRÉR" | wrapped on a narrow screen; since 2026-10-26 the vista is not shown at 960px and below |
| scene/, hub/ | `viewport-fit=cover` but not inset: text and controls under the notch in landscape (x 34–810 of 844) | inset; all content 47–797 |
| scene/, hub/ viewers | `max-height:94vh`, the LARGE viewport on iOS | `94dvh` |
| hub/ 320×568 | matched the landscape side-by-side hero: name broken mid-word | stacks like every other phone |
| hub/ tiles and cards | a 5-line label taller than its 138×108 tile lost its first word; handles broke one letter from the end | tighter labels under 400px; a card's handle moves under the badge whole, the ↗ stays pinned in the card corner (it never wraps alone) |
| workspacehq/ | wordmark, breadcrumb and footer links 12, 13 and 7px tall | padded hit areas, no layout change; hero `100svh` |
| Phone contact bar | with the navbar it covered 142px of a portrait phone the whole way down (25% at 320×568, 15% at 430×932); the bar alone is 69px (12% / 7%) | steps aside while the reader scrolls down; back on a scroll up, after 600ms still, or while focus is in it. Touch swipes at 320×568 and 430×932: shown in 0 of 32 samples while swiping down (was 32 of 32 at 320×568), back 600ms after the last swipe. A same-page jump (a client logo, a menu link) keeps it aside until the visitor next touches, scrolls or types: back 600ms after a logo's jump, it covered the landed card's benefit line at 320×568 |
| workspacehq/ console embed | its fields are 13–14px inline styles: iOS zooms on focus, and from the frame the whole page zooms | 16px on a coarse pointer (`embed/console.html` style block; mouse unchanged) |

Checked and found sound: no horizontal overflow on any page, size,
orientation or language; no stretched or broken image; theme menu (opens,
fits, closes on an outside tap, every size, RTL); language switch from the
menu; anchor jumps land 85–101px below the navbar; the market table swipes
sideways without moving the page; the plate rail's tabs are 24px+ apart
targets; 404 already used `svh` (workspacehq/'s hero now does too: it was
`100vh`).

Left as is: the navbar stays (73px; 13% at 320×568, 8% at 430×932); the
market table's caption scrolls away with the figures (it is part of the
table); the WorkspaceHQ demo stage keeps its 560px minimum in landscape,
taller than the screen, because the console inside it needs that height.

## workspacehq/ — the WorkspaceHQ v3 launch page

Implemented from the Claude Design project ("WorkspaceHQ v3 Launch Site.dc.html")
for the product's public v3 launch. Two halves, built differently on purpose:

- **The page itself is native** — `workspacehq/index.html`, `style.css`,
  `app.js`, no React. The design-system components the design imported
  (Button, Tag, ProgressBar, Kpi, Achievement, SectionHeading) are rebuilt in
  CSS with the bundle's exact values; the DCLogic class (Bit's sprite and moods,
  feeding/levels/achievements, copy, chapter seek, demo boot, progress, nav,
  reveal) is ported to plain JS. Tokens are the DS ARCADE theme verbatim, with
  two changes for legibility: `--faint` was lifted from #5e588a (~3:1) to
  #8a83bd because the page uses it as text, and since 0b01ae5 (2026-11-06)
  `--muted` is #b9b3e0 and `--faint` #9d97cf (10.2:1 and 7.4:1 on `--bg`),
  with the pixel face never under 12px (`--fs-px-min`; the design set it at
  6.5 to 9px).
- **The three embedded experiences stay the design's own React pages** —
  `embed/trailer.html`, `embed/walkthrough.html`, `embed/console.html`, on the
  Claude Design runtime (`embed/support.js`). Made self-contained:
  React 18.3.1 UMD is self-hosted in `embed/vendor/` and loaded BEFORE
  support.js (the runtime only fetches React when `window.React` is missing);
  the `.jsx` sources were compiled ahead of time with esbuild
  (`--loader=tsx --jsx=transform`), so the runtime never fetches Babel (it
  picks Babel only for `.jsx`/`.tsx` URLs); IBM Plex Mono is self-hosted
  (`embed/fonts/`); the CDN fallback URLs in support.js point at the local
  copies. Net: zero third-party requests, as everywhere else on the site.
  To update an embed from a new design export, repeat those four steps,
  and keep the one rule added to `console.html`'s style block (fields at
  16px on a coarse pointer, so iOS does not zoom on focus). Keep its
  Content-Security-Policy meta too: an export comes without it, and
  `npm run csp` writes it back (see "Content-Security-Policy" below).

**Install = GitHub.** The design said `brew install workspacehq` /
`npm i -g workspacehq`; neither package exists (both registries 404), and an
install command for an unclaimed name invites someone else to claim it. The
page points at `github.com/Brvetr4ve1er/workspace-HQ` until the packages are
published — then restore the BREW/NPM tabs from the design.

**Loops are allowed here.** The glitching headline, the marquee and Bit
floating ARE this product's identity, so the audit runs this page with
`allowLoops`. Since 0b01ae5 (2026-11-06) the REC dot is the one thing that
blinks (the text labels, INSERT COIN and PRESS START among them, stay
still), the marquee takes 60 s and the aurora is clipped to the page. They pause when their section is off screen (`.off`),
the cursor glow's rAF stops once it catches the pointer, and reduced motion
turns all of it off.

**The cartridge (removed 2026-11-05).** Since the character bible the hub
links WorkspaceHQ from one Elsewhere row, "my favourite build"; the page
links back from its footer ("BY br4vetr4veler"). Until then the founder's
favourite build was linked as a little NES cartridge with Bit on the label
in the hub hero, and as a link in the hub's Developer links and in
Elsewhere. It wore WorkspaceHQ's palette in every theme, and only moved on
hover/focus (Bit hops and blinks, +1 XP rises, PRESS
START flashes) — still at rest, so the hub kept its no-endless-animation
rule. The cut corner was drawn with `::after` in the page colour
(`--whq-page`), not `clip-path`, which would clip the hover ring.
The Numidea footer carried a second cartridge until 2026-10-26 (owner
decision): it made every visitor of the home page download Press Start 2P
(12,512 B) for a developer tool on an English-only page. WorkspaceHQ stays
reachable from the hub and from project sheet 04.

### Audit pass after launch

`npm run sweep` now covers workspacehq/ too. Its first run there found what
axe had passed: locked achievements dimmed to opacity .55 (text at 2.8:1 —
now only the icon greys out), and the nav's INSTALL button under the vignette
and scanline layers (3.6:1 at the screen edge — the nav now sits above them,
z 75). The sweep also learned to skip text above the top of the document: a
parked skip link was being measured against nothing, and light-on-dark skip
links had only been passing by luck.

The live console logs `<polyline> attribute points: Expected number,
"{{ … }}"` while booting: the browser parses the design runtime's template
before binding it. Harmless (the same happens in Claude Design) and inside the
design's own runtime, so left alone.

## Visual pass — what the automated checks could not see

Every gate was green (check, validator, sweep, 32-run audit) and the page still
had visual bugs, found by walking it viewport by viewport at 1280 and 390 in
arcanum/fr, engineering/en and daylight/ar:

- **RTL wordmark.** "Num · idea · Labs" is three runs; in an Arabic paragraph
  the bidi algorithm laid them out as "Labs idea Num". `.logo` is now
  `direction:ltr; unicode-bidi:isolate` — a brand name has one direction.
- **RTL "<24h"** rendered "24h>" (the "<" is a neutral). `.stat` was isolated
  LTR; the counters left the page on 2026-10-26 (owner decision).
- **Engineering navbar** turned navy when scrolled (the base sheet's
  rgba(13,26,47,.72)); fixed then to the instrument black. *(Old Engineering
  sheet, removed in the 2026-10 cleanup; kept as a lesson.)*
- **Engineering method steps** were squeezed into the left 70% of the row:
  the base desktop grid makes three columns, that theme's sheet capped the
  list at 820px. The cap was lifted on desktop. *(Same: old sheet, kept as a
  lesson.)*
- **Proof band** carried full section padding (109px a side) and read as an
  empty box; it is a compact strip now.
- **Scene banner** art was three blank plates that read as a missing image;
  they now carry real client screenshots.
- **Footer WhatsApp** sat 10px low (flex-centred in a 39px row while its
  siblings sat at the top). The footer's contact column left the page on
  2026-10-26 (owner decision).
- **Phones (<600px):** work cards showed a narrow slice of each 16:10
  screenshot, cutting every headline mid-word; they now stack with the shot
  at its real shape. The "see every capability" summary drops its hint to its
  own line instead of squeezing the label into three. The WorkspaceHQ
  cartridge got air above it (it left the footer on 2026-10-26).

`scripts/vbugs.mjs` (`npm run vbugs`, part of `npm run verify`) scans 7 widths
x 4 theme/lang pairs for overlapping text, text escaping its card, clipped
text, stretched images and horizontal scroll (the document's `scrollWidth` is
its `clientWidth`, to the pixel). Since 2026-11-06 it also fails visible text
under 12px (13px for a run in Arabic script; `.sr-only`, `aria-hidden` and
`data-decorative` aside: TINY) and, at 390 and 360, a link, button or summary
whose hit box is under 44x44 (SMALLTAP; a link inline in a sentence is
exempt, a stretched link counts at the box it fills). Text in a fixed layer
(the phone bar, the back-to-top button) is compared for overlap with the
other fixed text only: it lies over the page on purpose. Content of closed
`<details>` is skipped, because it keeps stale layout boxes. Anything else that is acceptable
on purpose (decorative clipped glows, for instance) must be listed in
`scripts/vbugs-allow.json` with its reason; any other finding exits non-zero.

## Bento, loading states and wayfinding

- **Work** is a 3-column bento at ≥1100px: wide(2)+1 / 1+1+1, so the card
  order in `index.html` is part of the layout. Only the first card (Bordj
  Steel) is wide; at 961–1099px it stays wide (2+2+2). Below 961px cards are
  rows (≥600) or stacked (<600); no span applies there, or it creates an
  implicit second column. Five cards: the four client sites and the Glaive
  demo. A project in progress gets a card once its site is live: the two "En
  cours" cards (Doctor Cherfia, Étoile de l'Est) had no screenshot and nothing
  to open, and came off the page on 2026-10-26 (owner decision), when Nomara
  became a normal-width card so the grid still closes flush.
- **Services**: 6-column grid, 3+3 over 2+2+2. Narrow cards (and the two large
  ones below 1280px) put icon and drawing on one row with the copy full-width
  beneath; `align-content:start` keeps eyebrows aligned across a row.
- **Founder** card spans 8 of 12 columns, the team the other 4.
- *Removed in the 2026-10 cleanup; kept as a lesson:*
  `theme-engineering.css` re-declared the work, services and stack grids, so
  every bento rule needed its counterpart there (it loaded last and won). A
  theme now sets tokens only, so a layout rule lives in `styles.css` once.
- **Skeletons**: images still loading get `.sk` (finite 8-cycle shimmer), then
  `.sk-done`. Every `<img>` below the first screen declares `loading="lazy"`
  (and `decoding="async"`); the images the first screen paints do not: the
  hero plate's first slide carries `fetchpriority="high"` and no `loading`
  (it is the LCP candidate and must not wait), and the client logos are
  fetched by their CSS mask whatever the attribute says. Every `<img>`
  declares `width` and `height`, which is what keeps the layout still.
  Since 2026-10-31 the plate's other four slides are not `<img>` at load at
  all: they wait in `<template id="plate-more">` and app.js clones them in
  on the first interaction (see "The hero plate").
- **Wayfinding**: scroll-spy marks the current nav link with `aria-current`
  (section tops cached, never measured per scroll frame); a crumb shows the
  section on ≤960px; a back-to-top button appears after 1.5 viewports.
- **Sub-pages** carry a visible breadcrumb and `BreadcrumbList` JSON-LD (the
  price guide included); all pages have a canonical URL. `sitemap.xml` and
  `robots.txt` live at the root (on GitHub Pages project sites crawlers only
  read the domain-root robots.txt — submit the sitemap in Search Console
  instead).

## Page structure and design system (home page)

**Order:** hero, proof, work, services, pricing, team, FAQ, contact. Each
idea is said once:
- The hero's two buttons are the Aperçu (to #apercu) and WhatsApp, which
  opens a chat pre-filled with the Aperçu's own message (`prev.waText`),
  beside the lede that states its terms. WhatsApp replaced "Voir nos
  réalisations" on 2026-10-26 (owner decision): on a phone the first screen
  offered no way to write, the first wa.me link sat 8.5 screens down and the
  phone bar only shows past 1.5 screens. The plate beside the copy still
  shows the client sites, and the navbar leads to #work. Its wa.me link is
  baked into each language's page (`scripts/build-lang.mjs`, like every
  `.wa-link`), so it works on the first screen before the deferred app.js
  arrives and with scripts off; app.js §13 adds the ad's `[ref]`. Until
  2026-10-27 the links shipped pending and only app.js made them live: on a
  slow phone the hero showed a greyed, untappable button. That pending path
  (`data-wa-pending`, `data-soon`, a `price.waSoonSuffix` string) left the
  code on 2026-10-31: no number was ever pending. What stays is the
  no-number guard: with `NUMIDEA_WA` empty the link loses its `href` and
  gets `aria-disabled="true"`, at bake and at runtime alike.
- There is no tools section. "Nos outils" (20 tools in five groups, with
  the strata plate behind it) left the page on 2026-10-26 (owner decision): 8 of its
  20 tools repeated the service cards' tags, four were not shown by any
  delivered project, and it held the FAQ and the form a phone screen
  further down. The service cards keep their tools; confirmed tools can be
  listed later on a studio page or the project sheets. The kickers after it
  moved up, and again when the method section left (below): 06 FAQ,
  07 Contact.
- The proof band is one trust line, "4 sites livrés · réponse < 24 h ouvrées
  · FR · EN · AR", then the client logo strip. Its four animated counters
  repeated the hero's title block and the line under them; they went on
  2026-10-26 (owner decision). Each item of the line is held together by
  no-break spaces, so a narrow screen breaks it only after a separator.
- **Round 2 of the drafted sheet (2026-11-08).** Three set pieces, no more:
  the services' and the founder's planche numbers are 64-104 px outlined
  Cinzel numerals in brass (a title block; `html[dir="ltr"]` only, the Arabic
  page keeps the small mono number and loads no Cinzel), their headings take
  `--t-h2-xl` (the only second heading size; `design-check.mjs` lists it as
  a token); one strip of the footer's dunes, mirrored, turns from the prices
  to the founder, whose section is an opaque full-bleed `--panel` (the navy
  card surface at 80% over the page: a step lighter in both themes). The
  founder's plate is the Arch of Trajan at Timgad (Pl. III, `illus/arch.webp`
  as a luminance mask in brass at 70%), with crop marks, a caption and no
  face: no photo exists and none is drawn. A work row has one voice per part
  (the muted description, the benefit line labelled `work.outcome` over a 2 px
  brass rule, a ruled foot with the one link); the Aperçu is two columns from
  1100 px. The proof band stays one line and the logo strip (decision 7), on
  clean ground under the vista, one row of four marks on a phone.
- The free demo (L'Aperçu) is the services lead card, and the card tells the
  path once, as a visible list (`prev.tl1`–`prev.tl5`): you describe the
  project (two minutes, in French, English or Arabic); we reply within 24
  working hours (questions, then a written scope and a firm price, not a
  range); you send your content and we build the homepage in 5 working
  days (the card's own first step, "Vous envoyez votre contenu", joined to
  the build so the client's one task before it is not lost); the 30-minute
  call; you decide, with 0 DA paid, and on a yes the homepage is already
  done. The
  method section ("Quatre étapes. Zéro surprise.") told it a second time
  with its animated rail, and restated the terms; it left the page on
  2026-10-26 (owner decision), since on a phone a reader met the offer and
  its conditions four times before the first price. The offer is stated
  with its conditions where it is promised, in the hero lede and the card
  (`prev.terms`). In the card each term is said once: the brief
  (`prev.brief`) keeps what the list does not say (before any payment,
  with your content, nothing owed on a no), and the 5 working days and the
  30-minute call are the list's (`prev.tl3d`, `prev.tl4d`); until
  2026-10-27 the brief repeated them. FAQ 2 points to the card ("Voir
  aussi l'Aperçu", lower-case in running text as everywhere else) and
  FAQ 6 no longer restates it. The three "L'Aperçu" links (navbar, phone menu,
  footer) land on the card, and the scroll-spy marks "L'Aperçu" only while
  the card is being read, then Services again. "Décrire mon projet" went
  with the section: the card's button and the hero lead to the form. The
  kickers after it moved up (04 Tarifs, 05 Équipe, 06 FAQ, 07 Contact).
- The footer is the logo, the section links, the tagline "Enraciné en
  Numidie · bâti sur des idées", ©, the legal slot, and since 2026-11-24
  (H-18) one contact column: the WhatsApp number, the email and the town
  (`tb.place`). The links sit on a fixed grid, 3 columns on desktop, 2 on a
  phone, and include the Librairie and the world page (`nav.librairie`,
  `nav.monde`, H-05; the phone menu lists them too, under a rule; the desktop
  header does not). The footer's language switch and its "Haut de page" link
  went on 2026-11-24: the header's switch and the round `.to-top` button
  stay. Before 2026-10-26 its Studio, Contact and Le fondateur columns repeated
  #contact (the email, WhatsApp, the reply time, the town) and the founder
  card's three profiles, and the WorkspaceHQ cartridge loaded its own pixel
  font on every visit; they went on 2026-10-26 (owner decision), as the hub's
  footer columns did before (see hub/). The signoff ("avec du café noir et du
  TypeScript") went with the Studio column.
- The process is told once, in the Aperçu card. There is no second process
  in pricing or anywhere else.
- Pricing reads the tiers and the maintenance line, and stops. One folded
  bar follows them, the estimator ("Estimez votre projet"), whose summary
  names what the tiers do not price (automation, e-commerce, visual
  identity, options outside a package, the accelerated pace; "options"
  alone read as if the tiers priced none, while each option is in Studio
  or Moteur), then a ghost-button link to the price guide (`.price-guide`,
  `tarifs.link`), where the second folded bar, "Comment on chiffre" (the
  market comparison, billing models and cost drivers), stood until
  2026-10-31 (owner decision 13; see "The price guide (/tarifs/)"). The
  estimator was folded on 2026-10-26 (owner decision): open, it took 2.1
  phone screens, and at its default it quoted the Studio card again (180
  000–420 000 DA over 3–7 weeks, "les mêmes chiffres"). It stays on the
  page because it is the only place automation is priced, the only open
  price for e-commerce and identity, and the only one for the options and
  the 25% rush; its button still writes the scope into the form. The
  summary is its title, so the panel has no heading of its own. The tiers
  and the estimator sit between `<!-- SLOT:tiers -->` and
  `<!-- SLOT:estimator -->` markers, which the guide's generator reads:
  the two pages cannot quote different figures.
- Work ends on one call to action, the planches banner. The project explorer
  modal was removed in the 2026-10 cleanup; an old
  `#/work/<slug>` link now redirects to the matching project sheet,
  `scene/#<sheet slug>` (the `SHEET` map in `app.js`), and anything else under
  `#/work` lands on `#work`.

**Design system:** the `DESIGN SYSTEM` block at the end of `styles.css` is the
source of truth for every theme, Engineering included (its separate
`theme-engineering.css` was removed in the same cleanup).
- Seven text sizes below the display headings:
  - `--t-label` 11, mono uppercase at `--ls-label`;
  - `--t-small` 13;
  - `--t-ui` 14;
  - `--t-body` 15;
  - `--t-lead` 18;
  - `--t-title` 22, every card title;
  - `--t-feature` 30, featured titles and price figures. Price figures are
    fluid down to 19px, because a figure like "1 200 000" cannot wrap.
- Corner radii: 4 / 8 / 14. Panels use the card radius.
- Section headers: every section has a kicker, a heading and a lead. Every
  section heading is one display size with one accent colour, contact included.
- Section rhythm:
  - `--sec-pad` from 961px up;
  - bands fade in and out over `--band-fade` instead of ending on a hard edge.
- Cards show one marker each, a number or an icon. Never both, and no
  decorative drawing beside the icon.
- Anything inside a closed `<details>` must not carry `.reveal`: the scroll
  observer never sees it, so it stays invisible.


## Theme contract (replaces the Engineering alternate stylesheet)

The themes broke whenever the layout changed because they were not only
palettes: ~40 rules in `styles.css` special-cased a theme, ~40 colours were
written as literals that could not re-skin, and Engineering was a separate
59KB stylesheet that re-laid out the page. All three are gone.

- `assets/themes.css` holds one block per theme, `:root[data-theme="name"]`,
  setting exactly the 44 contract tokens (colour, effects, atmosphere,
  surfaces, heading type, radii, kicker node) and nothing else. It loads
  before `styles.css`. `--cover-shadow` left the contract on 2026-10-26: its
  one reader, the title on the covers of work cards not yet live, went with
  those cards, and a token nothing reads fails `themes-check`.
- `styles.css` reads tokens only. Theme-coloured literals are written as
  `color-mix(in srgb,var(--token) N%,transparent)`.
- `scripts/themes-check.mjs` (part of `npm run check`) fails when a theme
  misses or adds a token, when a text/surface pair drops under 4.5:1 (7:1 for
  `--ice`), when `styles.css` gains a `[data-theme]` or `[data-variant]`
  selector or a theme colour literal, when any list of theme names drifts
  from `THEMES` in `scripts/site.mjs`, or when a theme's heading face is not
  the one index.html preloads for it (`HEAD` map — a late face shifts the
  hero; 404.html's `HEAD` map does the same for the numeral's face). Any Geist or
  Geist Mono weight is that family's one file.
- The hero vista's three engraved layers are `--vista-far`, `--vista-mid` and `--vista-near`: ink and alpha in one colour each (Fleet 7 round 2; `--ink-k`, the old strength multiplier, is gone). Arcanum keeps the blue-grey, cyan and ice it had; Daylight uses the dune strips' umber and brass, so the engraving is ink on paper, not a grey smear with a cyan tower.
- Engineering is now a token theme like the others. The sections marked
  "History (removed features)" above describe a file that no longer exists.

To add a theme: copy a block in `themes.css`, change the values, and add the
name to `THEMES` in `scripts/site.mjs`, to `THEMES` in app.js, to the `HEAD` and
`VOID` maps in index.html and in 404.html, and turn the toggle back into a menu
(it switches between exactly two). `themes-check` fails until every list agrees.

## The design pass of 2026-11-03

What the design audit of 2026-10-31 changed, in the rules it left:

- **`--field-border`** is a contract token (44 in all): the edge of a form
  field or an estimator chip, `color-mix(in srgb,var(--faint) 75%,var(--navy))`,
  a quarter of the way from `--faint` to the card. It reads 3.2 to 4.5:1 on
  `--navy` and `--void` in every theme, where the hairlines the fields wore
  gave 1.5 to 1.8:1: fine for a rule, a failure for a control. Hairlines stay
  for rules.
- **Arabic type is a step up**: under `html[dir="rtl"]` the labels are 13px,
  the small text 14px and the body 16px (`--t-label`, `--t-small`, `--t-body`;
  12, 13 and 15 in the Latin pages), because Plex Arabic's letters sit lower
  and smaller than Geist's at the same size. Labels elsewhere are 12px.
- **The offer's conditions** (`.prev-terms`) and the form note are set in the
  body face at 14px, not in mono caps.
- **Daylight sets its headings in Cinzel**, with the Decorative swash and
  Arcanum's hero sizes and leading; `index.html` preloads its face. The wide
  hero is `clamp(44px,4.3vw,80px)`: three lines at 1280×800, both ways in above
  the fold, and one line from 1100px.
- **Tiers three abreast from 961px**, with two-column lists under; below that
  one tier a row.
- **The phone header** keeps the language links in the bar and folds the
  theme picker into the menu below 960px, where it opens as a row of chips
  with its name (the desktop header keeps its own picker). The footer links
  reach 44px under a thumb, the plate rail 32px.
- **No hover lift on a card that is not a link**; the project card is a
  stretched link to its sheet. `transition:all` is gone.
- **Motion**: every loop at most 5 s in total, once per view (see "Nothing
  loops forever").
- **Copy**: the FAQ has eight entries (payment, ownership and hosting, and
  how the Aperçu works were added; the languages entry was dropped, the
  languages being said in the hero), and the call-to-action vocabulary has two
  verbs, "Demander" for the offer and the price and "Écrire" for WhatsApp.
- **Fonts**: `assets/fonts/OFL.txt` names every served family's copyright line;
  a page in French or English fetches no Arabic font file (the audit fails it).

## The design pass of 2026-11-06 (fleet 3)

What the design fleet of 2026-11-05 and 06 changed, in the rules it left
(c2a0645 styles, 721fe91 home, ccc4b42 the dictionaries, e0aed27 the guide,
21ed0ce scene, 76b0c28 404, 0b01ae5 WorkspaceHQ; then what its gates found,
d3c907a, and the last fixes, d24af75 to bc94904). It ran on the QA
detectors' findings: 11 text runs under 12px and 4 targets under 44px on
every phone capture. The rules for the whole site come first, then each
page's.

- **The sheet frame** is one spec on the hero, the 404 and the project
  sheets: four corner L-brackets, 14px arms of 2px, in the accent (the
  hero's `.sheet-frame .sf` in `--crimson`, scene/'s `.tick` in `--gold`), a
  hairline between them. Under the hero's narrow breakpoint the hero hides its
  frame (a frame that tight around a phone reads as a box); the 404 keeps its
  own with `.e404 .sheet-frame{display:block}`, so a change to the hero's
  rule must leave that override standing. scene/'s dimension rule stops
  behind a padded knock-out span instead of running through its label.
- **Three buttons**: `.btn-primary` (flat crimson, a lighter fill on hover,
  no bloom: `--btn-glow` is a seat in every theme, Alt-Neon's a ring),
  `.btn-teal` (the outline, `--teal-text` on a `--teal` edge: WhatsApp
  wherever it appears, with the mark) and `.btn-ghost` (a text link with
  no box). Every button is 44px tall at least. A WhatsApp button orders its
  classes `btn wa-link btn-teal`, except the hero's (`btn btn-teal
  wa-link`), which `scripts/build-tarifs.mjs` copies to the guide by that
  exact string.
- **One rhythm**: `--sec-pad` (`clamp(56px,4vw + 24px,144px)`) at every
  width, where it was three rhythms stitched at breakpoints, and
  `--head-gap` (`clamp(32px,2.5vw + 12px,64px)`) between a section's lead and
  its content.
- **One label scale**: every label reads `--t-label` (12px, 13 in Arabic)
  and `--ls-label`; the literal 10 and 11px sizes and the handset floor that
  outranked the token are gone. vbugs fails text under 12px (13 in Arabic).
- **The FAQ is hairline rows**: no cards, a rule above each question and one
  under the list, the questions not balanced; it closes on a row with the
  two ways to write (`.faq-ask`).
- **The phone hero in reading order**: brand line, headline, the dimension
  line, the two ways in, the plate, then the lede at 17px (`.hero-copy` is
  `display:contents` under the phone breakpoint so its children take their
  own `order`); the h1, both buttons and the plate's top edge fit an 844px
  screen. The lede measures 34em.
- **The phone bar** (`.m-contact`): on the home it comes on once the visitor
  is 1.5 screens down, on the guide from the start; it steps aside only for
  `#contact`, the footer, the open menu and a fast fling (150ms, never under
  reduced motion), and it stays where a same-page jump lands. This replaces
  the scroll-down rule of round 3 (Mobile audit, above).
- **The project card has one link of its own and one way to its sheet**:
  the title (`.proj h3 a`, stretched over the card by its `::after`) leads to
  the sheet, the live site is the one visible action, and the gain line
  links to its anchor on the sheet, both above the stretched link in
  z-order. The fake browser bars are gone; the host is a caption under the
  title (`.proj .host`: index · host · state, the plate's grammar). The
  shots carry no parallax.
- **44px targets on phones**: the language links (three 44x44 at 360px: the
  wordmark steps down to 14.5px and the bar's gaps to 8px from 380px, so its
  last letter is no longer cut), the footer links, the back-to-top, the
  plate caption, the rail tabs, the pause button's hit area, the guide's
  breadcrumb and jump row. vbugs holds every link and button to it at 390
  and 360. A text link that took over a button's job is padded to 44px and
  the padding given back by a negative margin, so the layout does not move:
  the cards' title links pad 9px each way (44px, 53 for a two-line title),
  scene/'s credit link 14px (49px in its 34px row).
- **No sideways pixel**: `html{overflow-x:clip}` (`hidden` on the body made
  it a scroll container that pinned every sticky element to it and still
  let iOS rubber-band sideways), each decorative layer clipped by the wrapper
  that owns it, the body rule kept only under
  `@supports not (overflow:clip)`. vbugs fails any page whose
  `scrollWidth` is not its `clientWidth`.
- **The card system.** The work cards reserve no three lines of
  description; the actions sit on the card's foot, so all five end at one
  distance above their cards' bottoms; every shot is `top center` with no
  overscan and no drift (the overscan was the crop that cut "Le monde" and
  "150"); one teal status pill for every live site, the per-project hue on
  the `.cat` kicker only; the state at the end of the host line ("en
  ligne", "Démo portfolio") never breaks inside itself. From 700 to 960px
  the cards are two stacked columns with the wide card across both (thumbs
  2:1 and 1.6:1, `sizes` 44vw and 91vw), where the 232px strip showed the
  left edge of a capture.
- **The Aperçu card**: twelve columns on desktop with the five steps equal
  across the width (198px each at 1440) and the step titles at the body
  size, over their captions; on a phone the terms and the buttons come
  before the steps, so the hero's jump to `#apercu` lands with `#prev-cta`
  on screen (536px down an 844px screen).
- **Tiers and the estimator**: check marks for the features (the
  down-chevrons read as disclosures); the price is the tier's feature
  (`clamp(26px,2.4vw,var(--t-feature))`, one line at 961 to 1100px) over a
  `--t-title` name; subgrid rows, so the three week rulers sit level; the
  options a 260px auto-fit grid with the "déjà dans la formule" badge on
  its own line; on a phone the live estimate sticks above the options. A
  type is offered only the options that apply to it (`opts` in
  `PRICE_MODEL`: an identity takes no CMS, trilingual or payment; the
  others are unticked and disabled), and every string the estimator writes
  into the summary, the message or the hand-off is plain text: `t()` hands
  back the dictionary value's text, never its `<bdi>` markup (3ea7fca; keys
  fails on markup there).
- **Action rows**: the FAQ's closing row (`.faq-ask`) and the form's
  (`.form-acts`: the submit and "Envoyer plutôt sur WhatsApp" side by side)
  are wrapping flex rows 12px apart with one leading, so both buttons are
  one height; the FAQ's sits 32px under its last rule and goes full width on
  a phone, the form's goes back under its note when it stacks. In the
  success panel WhatsApp comes first, the copy second, the address under
  them.
- **The phone menu** ends on its two ways in (`.menu-acts`: "Aperçu
  gratuit" and WhatsApp, one row of two equal 48px buttons on the bar's
  veil, sticky at the menu's foot, with the controls' stagger); the list
  yields to the height (40px type capped at 4.6vh), so at 390x844 the
  links, the language, the theme and the row fit one screen in the three
  languages. Focus starts on Fermer; a viewport widened past 960px closes
  the menu; the theme button names the theme on.
- **The header's action** (`.nav-cta`, "Aperçu gratuit"; the label set is
  in "The audit fix pass (2026-11-24)") shows from
  700px only while nothing in the bar is clipped by it: `app.js` measures
  (shown at 820 and 1440, not at 1024 and 1280), until a width rule in
  `styles.css` takes it over.
- **The language switch keeps the place**: the section being read goes on
  every `.lang a[hreflang]` as its `#fragment` (on the guide its blocks
  too); the section ids are the same in the three languages.
- **Language lists are whole**: "FR · EN · AR" is held by no-break spaces
  and each "·" to the word before it, so no line opens on a separator (the
  eyebrow, the proof line; 8fe0f45); the Arabic isolates its Latin runs in
  `<bdi>` (ccc4b42; the strings await native review, OWNER-CONTENT §8).
- **Themes**: `--btn-glow` is the same seat in all six themes (Noir's red
  drop-shadow and the halos of Arcanum and Alt-Neon gone); Noir's accent
  text is its red `#FF8A8E` (7.2:1), so the H1's emphasis is no longer
  grey; in Mono the emphasised words are the only pure white (`--ice`
  `#D9D9D9` under them); Daylight's primary is `#7A4F06` on a grid at
  `.028`; Alt-Neon's `--glow-crimson` a ring and a 12px shadow, not a
  40px bloom. themes-check: 44 tokens, every pair green in the six.
- **The footer**: two 44px columns of links on a phone; on desktop the
  twelve columns, with no printed label over the links (the nav's
  `aria-label`, "Pied de page", read as a placeholder; 232e209).

Per page:

- **The price guide (`tarifs/`)**: the h1 takes the theme's heading face
  as `h2.sec` does (Cinzel on Arcanum and Daylight; it preloaded a Cinzel
  file it never used); the lead carries the Aperçu and WhatsApp pair, and
  the closing buttons share one grid; a sticky row of 44px chips under the
  navbar (`.t-jump`) jumps to the tiers, the estimator, the markets, the
  models and the FAQ; under 640px the market table is cards of labelled
  rows, each `td` carrying its column's label in `data-l` (baked per
  language by `build-tarifs.mjs`), the card titles across the card's width;
  the chart's unit has its own line above the scale and the last tick label
  ends on its tick (`app.js` marks the first and last ticks and drops a
  minor one that crowds a major).
- **The project sheets (`scene/`)**: labels at 12px, .12em, weight 500;
  the browser bar names the host only (the full address in the visit
  link's title); under 720px the index is one sideways row of snapping
  chips, each ending in ↓, tight enough that a third of
  the third chip shows, its end fading, mirrored in Arabic; on desktop the
  client note sticks under the header and routes are 12px pills; Daylight's
  cards get a soft shadow; the lead's "eux‑mêmes" holds with U+2011.
- **WorkspaceHQ (`workspacehq/`)**: see its section above (the pixel face
  at 12px, `--muted` and `--faint` lifted, one blinking dot); 44px targets,
  a two-column hero, the clone command wrapping, CSS title cards over the
  players, the breadcrumb "Numidea Labs › WORKSPACEHQ" without the handle,
  the nav's GET THE CODE hidden under 561px (the hero's terminal and the
  install section carry the link), the terminals' labels wrapping under
  480px. The embeds' own 36px controls are unchanged (the gates do not look
  inside iframes).
- **404**: the sheet's marks (the four brackets around `<main>` and the
  workshop's coordinates, `36°04′N · 4°46′E`, on a dimension line over the
  numeral); two equal buttons (one 320px column, two columns of a 520px
  row from 560px, 52px tall); the ghost's border at 28% of `--ice`, visible
  on the dark themes, with a hover fill; on a phone the numeral in the
  upper third.

## Fleet 4 design system (2026-11-07)

The shared sheets (`assets/styles.css`, `assets/themes.css`) after the
critique's 12-lens pass. The values below are the ones in the code; the
design gate (`npm run design`, `scripts/design-check.mjs`) holds them,
strict by default, with a ratchet for what the page does not meet yet.

**One metaphor.** The page is a drafting sheet: a frame, a title block,
engraved plates with captions, mono labels. Anything that is not that is out:
the glow blobs, floaters, scanlines, the lantern's glow, the lighthouse beam,
the progress bar and the idle loops are deleted (`@keyframes` 28 → 5). A
decorative layer needs a reason in the metaphor, or it goes. The plates and
their captions stay (the owner's choice).

**Type scale** (`:root` in `assets/styles.css`). `--t-label` 12px (13 in
Arabic; mono caps: kickers, eyebrows, captions, field labels), `--t-small`
14px (notes, sources), `--t-ui` 14px (chips, controls), `--t-body` 16px
(17 from 961px), `--t-lead` 19px (section intros, the hero's lede, questions),
`--t-title` 24px (every card title; 19 under 600px), `--t-feature`
`clamp(22px,17px + 1.1vw,30px)` (featured titles, price figures), `--t-cv`
15px, `--t-display` 32px (a sub-page's section heading), `--t-h2`
`clamp(24px,13px + 1.9vw,40px)`, tracking `--ls-label` .14em. The hero
heading tops the section heading by half again: 1.55 at 1440 and 1.33 at 390
in the default theme, and no h3/h4 is at or above the section heading. Every
painted text size is one of these or the hero's; the gate fails a stray size.

**Space, grid, container.** The set is `--s-1..--s-10`: 4, 8, 12, 16, 24, 32,
48, 64, 96, 128px. One grid gutter, `--col-gap: clamp(20px,1.7vw,32px)`; two
card paddings, `--card-pad: clamp(20px,2.2vw,32px)` and `--card-pad-lg:
clamp(20px,3vw,48px)`; one section rhythm, `--sec-pad:
clamp(56px,4vw + 24px,144px)`, and one lead-to-content gap `--head-gap:
clamp(32px,2.5vw + 12px,64px)`. The container: `.wrap` is `--max` 1200px with a
`--gutter` 48px; `--page-max: min(1580px,93vw)` with `--page-gutter:
clamp(40px,3.4vw,64px)` (`--page-gutter-sm: clamp(20px,4.6vw,44px)` under
960px) is the wide container for pages that read this sheet; scene/, hub/ and
workspacehq/ keep their own sheets and copy these. Radii per theme:
`--r-sm`/`--r-md` (Arcanum 8/14px, Engineering 2/4px), `--r-pill` 4px.

**The button, the action row, the eyebrow.** One geometry: `.btn` is the body
sans (Geist) at 15px/600, line-height 1.4, padding 12px 24px, min-height 52px,
radius `--r-sm`, 8px between icon and label. Three variants: `.btn-primary`
(brass fill, `--on-crimson` text; the one filled control in the header),
`.btn-teal` (the secondary: a ghost in the text colour, `--hairline-2` border;
the class name is the old one) and `.btn-ghost` (the text link: no box, the
accent, an underline). Flat: no gradient, no bloom, hover is a lighter fill
with no lift. An action row is `.actions-row` (the hero's, the Aperçu's, the
FAQ's and the form's are `.hero-cta`, `.prev-actions`, `.faq-ask`,
`.form-acts`): flex, wrap, gap 12px 16px, 32px above, buttons full width and
centred on a phone. The eyebrow and the kicker are one recipe: Geist Mono
`--t-label`, `--ls-label`, uppercase, brass (`--crimson-text`), 24px below.
Tags are plain text with a middle dot; only the stateful `.live` and
`.concept` tags keep an edge.

**Colour roles** (`assets/themes.css`, all six themes; the token contract is
`scripts/themes-check.mjs`). Brass (`--crimson`, `--crimson-text`) is the one
emphasis colour: the primary button, the hero's swash, `h2.sec em`, the
recommended tier, the kickers. Cyan (`--teal-text`) is a link and an accent
only, never a wash. `--ice` is primary text and the lede's bold;
`--body-strong` long copy; `--muted` labels and secondary text; `--faint`
tertiary, at least 1.37:1 from `--muted` in every theme. No text or wash is
derived from `--brand`. Daylight has one white card surface and no
`--atmos`. Errors have their own role: `--error: color-mix(in srgb,#E5533F
70%,var(--ice))` (5.5:1 on Daylight's paper, 6.3 to 7.5:1 on the dark
grounds), a 14px "!" mark and a 2px inset rule on an invalid field, never
the CTA's brass. Shadows are two tokens, `--shadow-rest` (a card on the page)
and `--shadow-lift` (hover, the chosen tier, a popover), each reading
`--shade` so a theme sets its own depth.

**RTL typography** (`html[dir="rtl"]`). Arabic is set in IBM Plex Sans Arabic
at 400 and 700 (600 is not used, so its files are not fetched): the display,
body, swash and mono roles all resolve to it, with `letter-spacing:0` outside
the logo. Headings (`h1`, `h2.sec`, `.t-sub`, `.tier h3`) take line-height
1.28 and `padding-block:.05em`; figures are `tabular-nums lining-nums`; the
word space of mono-role text is 0.3em or less (it measured 0.60em). Email and
tel fields are typed left to right and aligned right. Ticks are one physical
shape in both directions; the career chevron turns down; the arrows (`↗`,
`→`) a pseudo-element draws are SVG masks (`--ic-arrow-ne`, `--ic-arrow-e`),
mirrored in Arabic, because no loaded face has them. Phone market cells are a
two-column grid. Arabic display and ranges are written in words
(OWNER-CONTENT §8). The gate checks mono word space, system-face glyphs
(CDP `getPlatformFontsForNode`) and a flipped "+" on `/ar/`, `/ar/tarifs/` and
the Arabic 404; the typed arrows in the markup are still counted (F54).

**Motion and hover.** One curve and two speeds: `--ease-out
cubic-bezier(.2,.8,.2,1)`, `--t-hover` .18s (anything that answers the
pointer or a press), `--t-enter` .3s (something that arrives: a panel, a
menu); `--dur-slow` .7s for a border. No bare `ease`, no spring. Every
`:hover` rule sits inside `@media (hover:hover)`, so a tap leaves nothing on.
The reveal is a `reveal` keyframe animation (card hovers keep their own
transitions). The hero uses `hero-rise-solid` only and finishes by 0.59s.
Looping motion is capped at 5 s, and reduced motion removes the rest. The
scrolled navbar is 96% opaque with no blur.

**Breakpoints.** Width: 480, 600, 720, 960, 1100 and 1280px (22 became 6),
plus `(max-height:560px)` and `(hover:hover)`. Under 480px the small-phone
steps are one fluid block. From 961 to 1279px the nav links and the theme
picker fold into the menu and the menu toggle shows, so the header works as
on a phone and the call-to-action button shows at 1024. Work cards stack up
to 720px. The Studio, scene and WorkspaceHQ have their own sets.

**Sticky budget.** `--nav-h` 73px is the measured height of the fixed
navbar; the phone bar (`.m-contact`) is 73px and appears after the hero
(on `/tarifs/` it stays off while the hero, `.tarifs-top`, is in view); the
language offer is an inline row at the top of the page since 2026-11-28
(`.lang-offer`, in the flow, closable, remembered; it covers nothing); the estimate
panel (`.est-out`) is one constant compact panel (103 to 165px), sticky at
`top: calc(var(--nav-h) + var(--jump-h))` and only at `max-width:960px` and
`min-height:600px`; `.to-top` is hidden under 500px of height. The target is
that fixed plus sticky chrome covers at most 30% of the screen at 390x844,
360x780, 844x390 and 640x400; the gate's ratchet holds today's 37% (390x844)
and 41% (360x780), the jump row staying static on phones being the next step
(F55).

**What the gate holds.** `npm run design` runs on `/`, `/en/`, `/ar/`,
`/tarifs/` and `/ar/tarifs/` at 1440 and 390: type, hero ratio, titles,
space, one button geometry, at most two card paddings, one gutter, painted
contrast (each text box repainted with its glyphs hidden, the 20th-percentile
pixel at 3:1), hover gating, the sticky cover, one destination per label, the
art debris in `hub/bible/art` and Arabic rendering. A figure above its target
sits in `CEIL` at the value measured on 2026-11-07: it may fall, never rise.

## Project sheets (scene/)

`scene/index.html` is generated: edit `scripts/scene-data.mjs`, run
`npm run scene`. Captures are refreshed with `npm run work:capture [slug]`
(needs the local server for WorkspaceHQ); each comes in two sizes, and
`shot()` in `build-scene.mjs` names both in a `srcset` with the measured
`sizes` (see "Thumbnails"). The scene follows the stored language and, since
2026-11-03, the visitor's theme (below).

**The scene follows the visitor's theme.** Its tokens are aliases of the
contract's, not a palette of their own: `--paper` is the void, `--ink` the
ice, `--gold` the crimson text, `--teal` the teal text, the lines the
hairlines, the drafting grid the muted ink thinned. `build-scene.mjs` loads
`../assets/themes.css` before `style.css`; its head script applies
`numidea-theme` with the validated resolver the legal page uses, and the page
colour and the controls' colour scheme are read off `themes.css` at build
time; the markup carries Arcanum for scripts off. In Daylight the sheets have
a paper ground and ink text. `scene/style.css` is a token consumer of
`themes-check`, and `sweep` reads the scene in Daylight and Noir. The hud's
logo, the language buttons and the back link are 44px targets.

Client material appears without code changes:
- `assets/work/<slug>/before/<name>.webp` + `after/<name>.webp` (same name) →
  a before/after pair
- `assets/work/<slug>/brand/<name>.webp|png|jpg|svg` → delivered brand assets

The file name is the caption. Slugs: bordjsteel, alliance, almaflow, nomara,
annuaire, glaive, workspacehq, numidea. Run `npm run scene` after adding files.

Every statement on the sheets was read off the live sites on 2026-10-06.
Glaive is labelled a portfolio demo because its own site says so; it was never
a client.

**What each project gives the client.** After its title block every sheet
says, in one sentence, who the client is (`context`), then lists 3 to 5
things a visitor can do on the live site today (`gains`), each printed with
the page that shows it (`at`). The heading follows the status: "Ce que le
site apporte au client", "Ce que la démo montre" (Glaive), "Ce que l'outil
apporte à ses utilisateurs" (WorkspaceHQ). They were read off the live sites
on 2026-10-17, clicking through what each one claims (a calculator, a filter,
a copy button) rather than trusting its labels. A benefit is what the client
or their customers can now do, never a result: `check.mjs` (5c) refuses any
digit, %, or word like increased, boosted or conversion in them and in the
home cards' one-line versions (`proj*.gain`, keys after `proj7.desc`). Each
client card links its line to its sheet's block (`scene/#gv-<slug>`), and a
visually hidden `work.gainMore` ("— le détail sur la planche") ends the
link's name, so a screen reader hears where it goes (the arrow is CSS with an
empty alt); since wave 3 Nomara has its sheet too, so all four lines are links
(a card without a sheet would carry a plain `<p class="gain">`).

Two claims went while doing this. AlmaFlowClim's /realisations is nine
text cards (trade, town, what was done): its filter buttons do nothing on the
live site (no script, no categories on the cards) and the only images on it
are the logo. So it is no longer "filterable", no longer a "galerie" /
"gallery" / "معرض", and the French card no longer says "ses chantiers en
photos": the copy says "ses réalisations chantier par chantier", "a page of
past jobs", and the deliverable is "Page de réalisations". Its footer links to `/#zones`
are dead too (the section is `#zones-title`). Fixing the client's site is
the studio's call; the word can come back after.

`npm run build` runs the page generators in one go, in this order:
`build-scene`, `build-voices`, `build-legal`, `build-lang` (writes each
dictionary into its page: the French of `assets/i18n/fr.js` into
`index.html`, then `en/` and `ar/` from it; after `build-legal`, which may
rewrite `index.html`'s legal regions), `build-tarifs` (the guide's three
pages from `index.html` and the dictionaries), `build-sitemap`, then
`build-csp` last (the share images are separate, `npm run og`). `check.mjs`
fails when a baked page differs from its dictionary: app.js re-applies it on
load, so drift shows as copy changing after paint, and readers without
scripts (and the FAQ rich result) would see an older offer. A sheet shows a
client quote only when a consented voice exists for it (see "Client voices
and photo slots").

## The language pages (/en/, /ar/)

Since 2026-10-31 (owner decision 15, IMPROVEMENTS A8) the home page is three
static pages, one per language: `index.html` is the French page and the
template; `en/index.html` and `ar/index.html` are written from it by
`scripts/build-lang.mjs` with `assets/i18n/en.js` and `ar.js` (a banner
comment at the top of each says so: edit `index.html` or the dictionary,
never the generated page). Before, one page served three languages and an
EN or AR share unfurled a French card (scrapers run no scripts), the EN/AR
visitor waited behind a paint-hold, and every visitor downloaded the three
dictionaries inside app.js.

- **The dictionaries** are `assets/i18n/{fr,en,ar}.js`, one language per
  file (`var I18N = {…}`, `EXTRA` merged; 399 keys each on 2026-10-31), and
  each page loads only its own before app.js. Check 1 holds the three to the
  same key set and check 2 every `data-i18n` reference on the six language
  pages to each of them. The `EN`/`AR` banners of the old `app.js` blocks
  travelled with them: the Arabic file's banner says it awaits native
  review.
- **What `bakeLang()` writes:** every `data-i18n` text and `-ph`/`-aria`/
  `-alt` attribute; `<title>`, the meta description and the share texts
  (`meta.ogTitle`, `meta.ogDesc`, `meta.twDesc`, `meta.ogAlt`, new keys on
  2026-10-31); the studio's and the FAQ's JSON-LD; every `.wa-link`; `html
  lang` and `dir`; the switch's `aria-current`; `og:url`, `og:locale` and
  its alternates; the card (`assets/og.jpg`, `og-en.jpg`, `og-ar.jpg`); the
  dictionary file. `en/` and `ar/` sit one folder down, so every relative
  `src`, `href` and `srcset` gets `../`, a link to a page that still switches
  with `?lang=` (scene/, legal/) carries the page's language, and a link
  into a folder that has a page per language (`LANG_FOLDERS` in
  `build-sitemap.mjs`: the root and `tarifs/`) stays in the page's own
  language unless it names a language itself (the switch's links, with
  `hreflang`). A head text that names its own key (`data-i18n` on `<title>`,
  `data-i18n-content` on a meta) is written from that key and left alone by
  the home's `title`/`meta.*` pass and by `applyLang` at runtime.
- **The head script** of `index.html` keeps a `LANG:fr-only` block between
  two marker comments, which `build-lang` leaves out of `en/` and `ar/`: the
  `?lang=` and stored-preference redirect and the scripted canonical. Keep
  the two markers as a pair. The French page sets its canonical from that
  script (it reads `?lang=`, and the served HTML must never name a URL other
  than the rendered page's); `en/` and `ar/` carry a static canonical naming
  themselves, since their head reads no `?lang=`; check 6 refuses both at
  once, or neither. Their CSP meta is their own (the head script's hash
  differs; `build-csp` re-applies the policy to them last, a no-op).
- **The switch** is three links (`./`, `en/`, `ar/` at the root; `../`,
  `../en/`, `../ar/` one level down; `aria-current` on the current one; no
  `js-only`, so it works with scripts off). A click stores `numidea-lang`
  before navigating, and the root's head script sends a stored `en` or `ar`,
  or a shared `?lang=`, to that page before paint (`?lang=fr` stores `fr`;
  unknown values stay). `scene/` and `legal/` keep `?lang=` through
  `page-i18n.js`, and links to them from `en/` and `ar/` carry it. `hub/`,
  `workspacehq/`, `scene/` and 404's links home land on the stored
  language's page through the redirect. `switchLang`, `NUMIDEA_LANG`,
  `NUMIDEA_CANON` and the `data-i18n-pending` hold are gone; app.js no
  longer switches language on a bfcache `pageshow` (one language per page:
  Back means this page).
- **Measured** (2026-10-31): app.js 198,481 → 113,850 B raw (63.8 → 35.8 KB
  gzipped); the dictionaries fr 26,586 B (10.4 KB gz), en 24,525 (9.7), ar
  35,341 (11.4); the pages index.html 106,067 B (28.7 KB gz; 96,888 B after
  the market comparison left), en/ 102,168 (26.9), ar/ 113,895 (29.6). An
  EN or AR visitor downloads one dictionary instead of three and sees the
  page at first paint.
- **The gates:** check 8e bakes `en/` and `ar/` from `index.html` and fails
  when a committed page differs ("run: npm run build"); 8f and 8h scan the
  three dictionaries; 18 checks each page's title and description in its
  language; the sitemap lists `/`, `/en/`, `/ar/` once each with the three
  alternates; audit, keys, sweep, vbugs and metrics open each page directly
  (keys' direction run expects `/?lang=ar` to land on `/ar/`); `monitor.yml`
  runs Lighthouse on `/ar/`.

## The price guide (/tarifs/)

`tarifs/index.html` (French), `en/tarifs/` and `ar/tarifs/` are written by
`scripts/build-tarifs.mjs` (part of `npm run build`, after `build-lang`;
`--check` for the gates; never edited by hand). The page exists so that the
studio's prices have an address of their own — no studio publishes prices
for "prix site web Algérie" (the CMO audit of 2026-10-31; owner decision 13)
— and so that the home page stops carrying what most visitors never opened.
What the two pages share is written once:

- the tiers (the currency switch, the three cards, the maintenance line) and
  the estimator are read from `index.html` between its `SLOT:tiers` and
  `SLOT:estimator` markers, so the home and the guide cannot quote different
  figures (check 8c reads both against `PRICE_MODEL`); the estimator is open
  on the guide, where the page is about prices, and folded on the home;
- the chrome (navbar, phone menu, footer, phone bar, the hero's WhatsApp
  button) is the home page's, extracted at build with its links turned
  towards the home (`chrome()`: the logo → home, "Tarifs" → the guide with
  `aria-current="page"`, the switch → the guide's three languages, every
  other `#section` link → `../#section`), so a change there reaches the
  guide at the next build;
- the FAQ entries about money (`FAQ_ON_TARIFS`: faq2 and faq4 today; the
  payment and ownership entries once the copy change adds them) are copied
  from the home's FAQ, answers and icons included;
- the theme boot script is the home's, its `LANG:fr-only` block replaced by
  a stored-preference redirect to the guide's version in that language;
  nothing reads `?lang=` here, so the canonical is static.

The market comparison and the pricing models are the generator's own markup
(the `MARKET` template; the home's `price-more`/`pm-body` wrappers kept so
the phone table rules still apply; the market panel is `open`, so the chart
is built at load with the table held in place): their text is the
dictionaries' `mk.*` and `md.*` keys, their static JS-off figures live there
and nowhere on the home. The nine outbound source links are on the guide
alone. Each page has its own title and description (`tarifs.title` "Prix
d'un site web en Algérie (2026) — Numidea Labs", `tarifs.desc`, 153/152/127
characters, naming the Essentiel floor "dès 90 000 DA"), kicker, h1, lead
and breadcrumb (`tarifs.*`, eight keys; the Arabic awaits native review), a
`BreadcrumbList`, the hreflang set, `og:locale`, the home's card per
language (no guide card was rendered) and its own CSP. `tarifs/style.css`
is hand-written and page-only (the top padding under the fixed navbar, the
breadcrumb, `h1.sec` in the theme's heading face, the `.t-sub` sub-headings,
the nav's `aria-current` mark, the sticky jump row `.t-jump` since e0aed27,
`.tarifs-next`); it reads the theme contract like every sheet, and
`themes-check` counts it among the consumers.

**The hand-off.** On a page without the contact form, "Obtenir le prix
ferme" stores the estimator's text in `sessionStorage` (`numidea-prefill`)
and leads to `../#contact`, the language's home page; the home reads and
clears the key on load, writes it as prefill kind `carried` (so its own
estimator's `refill('est')` never rewrites it, while a later click on its
own CTA still replaces the untouched text) and, stacked (≤960px), brings the
form up once the browser's animated jump to `#contact` has settled (no
scroll event for 200 ms after load, within 3 s). `npm run keys` drives it in
the three languages at 1280 and 390: Enter on the link must land on that
language's home at `#contact` with the scope in the message and nothing left
in `sessionStorage`.

**Links to the guide:** the pricing section's ghost button, the phone menu
(eighth entry, `tarifs.navLink` "Guide des prix") and the footer nav. The
desktop navbar keeps its seven links, with "Tarifs" → `#pricing`: an eighth
item overflows the bar at 961–1040px (IMPROVEMENTS A14). The phone menu's
new entry, set in Arcanum's Cinzel at 40px, is 316 px wide in a 320 px box
at a 360 px viewport and wrapped in the metric fallback (F24, fixed on
2026-11-03): the rule is `.mobile-menu nav a{font-size:min(40px,10.5vw)}`, and
the label fits one line in both faces at 360 px.

**Measured:** tarifs/index.html 46,126 B, en/tarifs/ 44,666 B, ar/tarifs/
49,222 B, tarifs/style.css 2,722 B; index.html lost 13,013 characters. On a
phone (`npm run metrics`, 2026-11-01): tarifs fr 11.7 screens, 1,080 words,
26 controls, 12 requests, 188 KB; en 11.3 screens, 186 KB; ar 10.7 screens,
17 requests, 362 KB (its Arabic fonts). The home's screens did not drop when
the market block left (18.2 before and after): a closed `<details>` never
counted in the page height; the bytes dropped about 95 KB. The guide's three
pages are held by check 17's total alone, like the home's: a per-page
ceiling at +10 % (5 kB of headroom) would trip on the copy change's FAQ
additions for no gain.

## Prices: set in dinars, converted for display

Every price is set in DZD: `PRICE_MODEL` (the tier and estimator figures) and
`RETAINER` (the monthly maintenance line) in `assets/app.js`. They are
converted for display only, in §12a: `FX` holds 152 DA/EUR and 136 DA/USD (the
Bank of Algeria official rate, 10 November 2026), and `tidy()` rounds each
converted figure to what a person would actually quote. Tier cards, the
maintenance line, the estimator and the market table all go through that one
place, so no two figures can disagree. `?cur=eur|usd|dzd` (an ad or a shared
link) wins over the stored choice; dinars otherwise, which is also what the
markup says with scripts off. EUR is shown HT, with the French B2B
reverse-charge note (`price.curNoteEUR`). `check.mjs` requires the dinar
figures in the tier and maintenance markup to equal `PRICE_MODEL`/`RETAINER`,
and fails on any € or $ amount typed into the studio's own prices.

## Lead source

Where a lead came from is read at the moment it is sent, and nothing is
stored. `leadSource()` in `app.js` §13 takes `?ref=` (each ad and email
carries its own code), the `utm_*` parameters and whether `fbclid` or `gclid`
is present, and writes them into the "Source" line of the mailto body.
WhatsApp links append only the ref code, as `[ref]`, to the pre-filled text.
It rides in the message the visitor sends themselves and goes nowhere else.
The query string survives every `#anchor` jump, and links to the site's
other pages (the project sheets, hub/, WorkspaceHQ and back) carry `ref`,
`utm_*`, `fbclid`, `gclid` and, to the pages that still switch language in
place, an explicit `?lang=` along: `assets/carry.js`, loaded on every page,
adds them from the address at the moment a link is followed, so links added
after load are covered. A `?cur=` or `?lang=` arrival is kept in local
storage like a choice made on the page; on the home a `?lang=` arrival is
first a redirect to that language's page (see "The language pages"). The
price guide's estimator carries its scope to the home page's form through
`sessionStorage` (`numidea-prefill`, read and cleared on arrival; see "The
price guide"). There is one contact address site-wide; `check.mjs` fails if
any mailto or JSON-LD email differs.

## Legal notice and privacy — generated, unpublished until complete

`scripts/build-legal.mjs` renders the legal notice and privacy policy (all
three languages in one page) from `scripts/legal-data.mjs`, as part of
`npm run build`. While any owner field is still empty it writes nothing,
keeps the legal marker regions in `index.html` empty and lists what is
missing; `--preview` writes `legal-preview/index.html` with the gaps marked
(never deployed). Once every field is filled it writes `legal/index.html` and
fills the footer and contact-form links. `check.mjs` gates both states:
before publication any link to `legal/` fails; after, the published page must
equal the generator's output.

## The link-preview card

Scrapers (WhatsApp, LinkedIn, Facebook, X) read `og:image` without running
scripts, so each language page names its own static card: `assets/og.jpg`
(French, `index.html`), `og-en.jpg` and `og-ar.jpg` (`en/` and `ar/`; the
guide's three pages reuse the home's card of their language).
`scripts/build-og.mjs` renders the three (`CARDS`; `node scripts/build-og.mjs
ar` renders one) from the Arcanum tokens in `themes.css` and the self-hosted
faces, so they cannot drift from the brand (since 2026-11-03 one `CARDS` table
renders all six cards: the home's three, the hub's, the scene's and
WorkspaceHQ's); the Arabic one is set right to
left in the page's Plex Arabic faces, the logo staying in Latin script as it
does on the page, and its copy awaits native review (OWNER-CONTENT §8).
Their image is one of the site's own engravings (Plate II, the Arch of
Trajan at Timgad), since 2026-10-26: it used to be a capture of a client's
site captioned "site livré", and no client has yet given written permission
to appear in marketing. The card texts are dictionary keys (`meta.ogTitle`,
`meta.ogDesc`, `meta.twDesc`, `meta.ogAlt`), baked into each page's
`og:title`, `og:description`, `twitter:*` and `og:image:alt`; the English
and Arabic descriptions translate the French card's promise, not the meta
description. The encoder gives a slightly different JPEG each run (about
1 KB), so a card is committed only when it changed. `hub/og.jpg` is drawn on the hub's paper in Syne with the hero's two
figures, `scene/og.jpg` is a plotted sheet with an empty, dimensioned frame
(no client capture on a share card), and `workspacehq/og.jpg` is in the arcade
palette with the product's name, the whole headline and Bit. They used to be
renders of those pages' first screen; `scripts/og-capture.mjs` retired on
2026-11-03, and `npm run og` runs the one script. Each head names
`og:image:alt` and `twitter:title`/`description`; re-run after a theme or copy
change. (The old `og.svg`/`og.png` went in the 2026-10 cleanup.)

## Sitemap

`scripts/build-sitemap.mjs` writes `sitemap.xml` from the page list in
`scripts/site.mjs`, as part of `npm run build`. The pages that exist once per
language, static (the home: `/`, `/en/`, `/ar/`; the guide: `/tarifs/`,
`/en/tarifs/`, `/ar/tarifs/`; `STATIC_LANG` and `TARIFS_LANG`) are listed
once each with `hreflang` alternates naming the three plus `x-default`, the
French one; the pages whose language still follows `?lang=` (the project
sheets and, once published, `legal/`; `MULTILINGUAL`) carry the same
alternates as `?lang=` versions, one `<url>` per version. No `lastmod`: a
date nobody maintains is worse than none. `check.mjs` fails when the
committed file differs from the generator's output or lists an unpublished
URL.

**What search engines and link previews read** is gated too (`check.mjs`
block 18). The rules cover the pages in `PAGES`: `index.html`, `en/`, `ar/`,
the guide's three, `hub/`, `scene/`, `workspacehq/` and `legal/`. Until
`legal/` is published it is checked from its template (`renderLegal`), so
publishing it cannot turn the check red. Each of these pages carries one
`<title>`, a meta description of 50 to 160 characters (its language's:
`meta.desc` or `tarifs.desc` in `assets/i18n/`, `ui.desc` in a generated
page's dictionary), `og:title`, `og:description`, `og:image`,
`og:url` (its own URL), `og:type`, `twitter:card` and `twitter:image`, and
`og:image:width`/`height` equal to the image file's real size. Re-rendering a
share image at another size fails the check until its tags follow. Each has
exactly one `<h1>`; `legal/`, which carries its three languages in the body
(`html[lang]` shows one), has one per language block.

`404.html` is served for every missing URL, so it stays `noindex` and out of
the sitemap. The WorkspaceHQ embeds (`workspacehq/embed/*.html`,
`EXTRA_PAGES`) are deployed but only framed by their page, so the rules above
do not apply to them: they keep their `noindex`, stay out of the sitemap, and
`robots.txt` leaves them crawlable (a crawler never reads the `noindex` of a
page it may not fetch). A `noindex` counts in any robots meta (`robots`,
`googlebot`, `bingbot`…), and no other page may carry one.

`robots.txt` names the sitemap and disallows none of the sitemap's URLs,
`?lang=` versions included, for a search engine: the `*` group, and the
groups Googlebot and Bingbot obey. A group for another crawler (an AI-crawler
opt-out such as `User-agent: GPTBot` / `Disallow: /`) is the owner's call and
passes. A page's `hreflang` alternates equal its sitemap entry.

The studio's `ProfessionalService` JSON-LD states name, URL, town, country
and phone. A `WebSite` object gives the site name (the `og:site_name`), the
home URL and the three languages. Search engines take a site name only from a
domain's or subdomain's home page, not from a subdirectory such as
`/Numidea.tech/` (the Pages mirror), so it names the site in results from a
host root: the studio's own domain, `www.numedialab.dev`, since 2026-11-16 (Vercel's `numidea-tech.vercel.app` before). Legal fields (legal name, registration number…) join the structured
data only once the owner supplies them (`OWNER-CONTENT.md` §1).

## Client voices and photo slots

Nothing on the page claims content it does not have.

- **Voices.** `scripts/voices-data.mjs` holds client quotes and stays empty
  until a client agrees to an exact text (each entry records `consentDate`
  and `consentRef`). Only the four delivered clients can carry one, never the
  Glaive demo or WorkspaceHQ. `scripts/build-voices.mjs` fills the
  `<!-- SLOT:voices -->` region in `#work`, and the client's project sheet
  shows the same quotes (each of the four has a sheet since wave 3). With no voices nothing
  renders: no heading, no placeholder.
  Each quote stays in the language it was given in.
- **No photos.** The founder's face is the drawn Yasser (the night plate on
  the home, the rig on the Studio), never a photograph (owner, wave 3,
  2026-11-24: "animated ones or artworks instead"); there is no team to show.
  No photo slot is left in `index.html`, and none should come back.

## Client logo strip

Under the proof line, "Ils nous ont confié leur site" shows the four
delivered clients (Bordj Steel, Alliance Travel, AlmaFlowClim, Nomara
Voyages), never the Glaive demo or WorkspaceHQ. Each logo is the file the
client's live site shows in its header, taken by `npm run logos`
(`scripts/client-logos.mjs`, which refuses a file that is no longer the
header logo): two SVGs as served (path data to 2 decimals), two PNGs as
WebP 96px tall, every file cropped to its ink. Nothing is redrawn or
recoloured on disk.

- **One colour, every theme.** The page paints each logo in `--muted`
  (`--ice` on hover and focus) through a CSS mask of its own file; the
  `<img>` keeps the alt and its own pixels are pushed out of its box.
  `crossorigin` on the `<img>` makes it the same CORS request as the mask:
  4 requests instead of 8 (measured).
- **Not lazy, so small.** The CSS mask is fetched as soon as the strip is
  styled, so the four files load with the page, scrolled or not, whatever
  `loading="lazy"` on the `<img>` says (about 0.2 s after navigation at 390
  and 1280). `npm run logos` therefore writes SVG path data to 2 decimals
  and the WebPs at quality 75, alpha 70 (the masks match the lossless-alpha
  files to the eye): 51 KB raw, about 24 KB gzipped in all (was 73 KB /
  39 KB). On a throttled phone (390×844, 1.6 Mbps, 150 ms RTT, CPU 4×,
  local server without gzip) the load event moves about 0.3 s against the
  page without the strip (was 0.44 s); LCP does not move.
- **Nomara is masked by brightness**, from the light-ink file its own site
  shows on a dark ground: its mark is a dark tile with a light glyph, which
  as a shape would be a blank square. The glyph and the wordmark carry the
  colour; the tile stays a faint ground. Browsers without a luminance mask
  (Chromium before 120) get the file as it is, in grey, on a dark chip
  (`rgb(var(--shade))`), never the solid block an alpha mask would paint.
- **Each logo links to its own work card** (`#w-<slug>`), never off-site.
  The targeted card is shown at once (the reveal would have it low by its
  12px rise, so the jump would land that much short of the scroll padding,
  its top against the nav) and outlined in the client's colour.
- **Layout.** One row from 725px up (it never wraps; an orphaned fourth logo
  at 601-680px was the bug), two by two at or below 720px.
- `check.mjs` holds the rules: only the four delivered clients, each its own
  file, alt, intrinsic width/height and mask, linked to its own card.

## Arabic conventions

- **Western digits everywhere** (owner decision). `check.mjs` fails on any
  Arabic-Indic digit in a page, the dictionaries or a generator.
- **Forward arrows are `←`**, because Arabic reads right to left.
- **Logical CSS properties** (`margin-inline`, `padding-inline`, …), so one
  rule serves both directions.
- **Mono labels fall back to IBM Plex Sans Arabic.** Geist Mono has no Arabic
  glyphs, so in RTL `--font-mono` lists Plex Arabic right after it; Latin and
  digits keep the mono face, and Arabic is no longer set one monospace cell
  apart.
- **No letter-spacing in Arabic**: tracking breaks the joins of a cursive
  script, so it is off for the whole Arabic page (the Latin logo keeps its
  own).
- The Arabic copy is still pending a native speaker's review.

## Staging strips the comments

`npm run stage` (`scripts/stage-site.mjs`) copies the deploy set into
`_site/` and then, since 2026-10-31, strips the comments from every `.css`
and `.js` it copied: 36 files, 1,021 → 848 kB (14 stylesheets 319 → 224 kB,
22 scripts 687 → 610 kB on that day). `styles.css` was 30 % comments and
`app.js` 22 %, 6.6 and 7.3 KB gzipped that every visitor downloaded and no
browser read. The repository keeps every comment: this file's rule is that
what is served is what is reviewed, and a minifier rewrites code, while a
comment is the one thing that can go without changing a token. Pages are
copied as they are, because their inline scripts are hashed in the CSP meta
and external files are not; licence headers (`/*!`, `@license`,
`@preserve`) stay, React's MIT header among them.

The stripper (`scripts/lib/strip-comments.mjs`) is not a regular expression
over the text: it walks the source token by token, so a `//` in a URL
string, a `/*` in a template literal or a regex, and a CSS `url(...)` holding
`//` are kept as they are (strings, template literals with `${ }` nesting,
regex literals told from division by the token before the slash; CSS strings
and unquoted `url()` arguments). A block comment that spans lines becomes one
newline, since in JavaScript it counts as a line terminator (automatic
semicolon insertion after `return`, say); one on a line becomes a space.

`scripts/stage-check.mjs` is the proof and a gate (the last step of `npm run
verify`, and the Pages workflow's `gates` job after keys): it stages with
`--pages`, then, in the browser, parses every stylesheet from both copies and
compares the rules at every depth and their `cssText` rule by rule (comments
are not serialised, so a stripped sheet that parses the same way serialises
the same way), compiles every script from both copies (`new Function(src)`,
and in Node with `--check`), and compares every page byte for byte except
`404.html`, whose JavaScript-off links staging points at the site root. On
2026-10-31: 13 pages unchanged, 15 stylesheets to the same 2,272 rules,
22 scripts compiling from both copies.

## NOTICE

`LICENSE` is CC0 1.0, the studio's own dedication, and it had been read as
covering the whole repository. `NOTICE.md` (root, not deployed; linked from
the README) says what it reaches (the pages' markup, the stylesheets and
scripts under `assets/`, the generators and gates, the workflows, the
documentation and the knowledge base) and what keeps its own terms: the OFL
fonts (three `OFL.txt` files; `assets/fonts/OFL.txt` reproduces only the
Cinzel Project's copyright line although six families live in the folder,
IMPROVEMENTS F21), React 18.3.1 under MIT in `workspacehq/embed/vendor/`
(its header refers to a LICENSE file that is not in the repository, F22),
`workspacehq/embed/support.js` (generated from a source that is not here,
no licence stated: treated as not licensed for reuse, an owner fact), the
clients' logos and captures (theirs, shown as references), the owner's
illustrations under `hub/` (no licence chosen: `ip.licence` is null and the
same choice covers the site's text and the CV), and the third-party skills
under `.claude/skills/` with their licence files. Nothing in it is invented:
each fact was read from the file it names, and where the origin is unknown
it says so.

## Deploy scope

Only what `DEPLOY` in `scripts/site.mjs` names is published: `index.html`,
`en/`, `ar/`, `tarifs/` (with `en/tarifs/` and `ar/tarifs/` inside the
language folders), `404.html`, `robots.txt`, `sitemap.xml`, `assets/`,
`scene/`, `hub/`, `workspacehq/`, and `legal/` once it is complete.
`scripts/stage-site.mjs` (`npm run stage`) copies exactly that into `_site/`
(then strips the comments from its stylesheets and scripts, above), and a
missing entry fails the stage. Inside a published folder, `isDeploySkipped()`
leaves out a folder's own notes and the WorkspaceHQ export's manifest
(`README.md`, `_ds_manifest.json`, `.DS_Store`, matched without regard to
case: the embed spells its notes `readme.md`, and 38 KB of them reached the
published set until 2026-10-31); every walker (stage, deploy-files, check,
build-legal) asks the same function. Every host builds from `_site/`: GitHub
The studio's own domain is canonical (https://www.numedialab.dev/, `BASE`;
owner decision 2026-11-16; served by Vercel, whose own address
https://numidea-tech.vercel.app/ was the canonical from 2026-11-10 and
redirects to it, page for page, since 2026-11-18: `vercel.json`), GitHub Pages
(https://brvetr4ve1er.github.io/Numidea.tech/, `PAGES_BASE`, via
`.github/workflows/pages.yml`) and Netlify are mirrors.
`NOT_DEPLOYED` lists what must never be served, including `knowledge-base/`,
`audit/`, `scripts/`, `legal-preview/`, `NOTICE.md`, `.nvmrc` and this file.
`campaign/` is kept outside the repository altogether. The published set on
2026-10-31: 18,381,757 bytes in 283 files (check 17's total is that plus
10 %).

## Google tag

Every page of `scripts/site.mjs` PAGES carries the owner's Google tag, Tag Manager
container **GTM-NM5R2P76** (owner decision 2026-11-14), and nothing else of
Google's. The container holds one GA4 property, **G-9Q71YC80WG** (Google tag
plus enhanced measurement: page views, scroll, outbound clicks, forms, downloads).
Consent Mode starts **denied**: the inline script pushes
`gtag('consent','default', …)` with `ad_storage`, `analytics_storage`,
`ad_user_data`, `ad_personalization`, `functionality_storage` and
`personalization_storage` all `denied` (`security_storage` granted), then `js`,
and only afterwards does the async loader start. Until the visitor answers,
Google receives cookieless, anonymous pings only.

**Consent card (owner decision 2026-11-27, replacing "no cookie bar").**
`assets/consent.js`, loaded by `assets/carry.js` on the pages that carry the tag
(live host and Vercel previews only), shows the "Registre / Register / السجل"
card with Kūro on the visitor's second page or after 25 s on the first. Accept
updates `analytics_storage` to granted and nothing else; the ad signals stay
denied for good. The answer is kept in localStorage `numidea.consent`, and the
inline tag reads it so later pages start granted. Refuse is kept too and the
card never returns. `#consent` in any address reopens it (the privacy page links
it). check.mjs 16b runs the inline tag with no answer, a refusal and an
acceptance, and refuses any consent update in `consent.js` other than
`analytics_storage: 'granted'`.

**Event names** (all through `window.numideaTrack(kind, what)` in carry.js, sent
both as a Vercel virtual view `/go/<kind>/<what>/<page>` and as GA4 event
`numidea_<kind>` with parameter `numidea_what`): `menu` (home slab ids),
`offer` (a package's Aperçu button), `tarifs/estimator` (first move of the
estimator), `game` (district, district-m2…m30 pacing buckets, book, commission,
rank-N, shop-…), `consent` (granted / denied). Contact clicks keep their old
path `/go/<whatsapp|email|phone|form>/<page>` and go to GA4 as
`numidea_contact`. The privacy page
(`scripts/build-legal.mjs`, unpublished until the owner fields are in) says so in
the three languages.

- **Where it comes from.** `scripts/lib/gtag.mjs` is the one source: the two
  scripts and an idempotent `withGtag(html)` that writes them right after the
  opening `<head>`, once. The generators (build-lang, build-tarifs, build-hub,
  build-scene, build-legal), `bump.mjs` and `build-csp.mjs` (the hand-written
  pages: 404, hub/bible, the four brand books, workspacehq/, the home template)
  apply it before `withCsp`, so the inline script's hash comes out of the normal
  build. `npm run build` twice leaves no diff. Not on the WorkspaceHQ embeds
  (`EXTRA_PAGES`: iframes inside workspacehq/, a tag there would count a visit
  twice) and not on `shop/` (another project).
- **CSP, pages only (the embeds get none of it).** `script-src` adds
  `https://www.googletagmanager.com`; `img-src` adds
  `https://*.google-analytics.com https://*.googletagmanager.com`;
  `connect-src` adds `https://*.google-analytics.com
  https://*.analytics.google.com https://*.googletagmanager.com`: what Google
  documents for Tag Manager and GA4, nothing broader. `scripts/lib/csp-floor.mjs`
  states the same lists on its own, so widening them takes an edit there (and
  `scripts/csp-test.mjs` has fixtures for each broader value). The mirrors'
  headers (vercel.json, netlify.toml) hold no fetch directive, so they did not
  change. The snippet comes before the CSP meta by design (the meta follows the
  viewport meta); `withCsp` and check.mjs 16 let exactly these two scripts through
  the "nothing governed comes first" rule, and the requests Tag Manager makes
  itself come after the meta and are governed.
- **Gates.** check.mjs 16b: every page has exactly one copy of the snippet, ID
  GTM-NM5R2P76, right after `<head>`; run in a sandbox it pushes the denied consent
  default and `js` only; no page updates consent; the embeds carry none. The
  browser gates must not depend on the network: `launch()` in
  `scripts/lib/serve.mjs` answers googletagmanager.com, google-analytics.com and
  analytics.google.com with an empty 204 in every context (`isStubbed()`), and
  the audit's `3p` counter allows exactly those three hosts and no others.
- **A promise that breaks easily.** Tags added later inside the GTM container
  that do not honour Consent Mode (Meta Pixel, Hotjar, custom HTML) set cookies
  and break the privacy page's sentence: any such tag needs a consent bar first
  (OWNER-CONTENT.md §8b).

## Content-Security-Policy

Every page carries its policy as `<meta http-equiv="Content-Security-Policy">`,
written right after the viewport meta, because GitHub Pages (the mirror) cannot send headers. A meta policy governs only what comes after it, so
nothing it covers (script, style, link, base) may come first; check.mjs 16
holds that. `scripts/lib/csp.mjs` (`withCsp(html, kind)`) computes the policy
from the page's own markup. `npm run build` applies it: `build-csp.mjs` runs
last over every page in `PAGES` and the three embeds, `build-scene`,
`build-legal`, `build-lang` and `build-tarifs` apply it to their own output
(`en/`, `ar/` and the guide's pages have their own hash, since their head
script differs from `index.html`'s), and `bump.mjs` applies it again after
stamping.

**The page policy** (index, 404, hub, scene, workspacehq, legal):

| Directive | Value | Why |
|---|---|---|
| `default-src` | `'self'` | the site makes no third-party request, and anything not listed below falls back to this |
| `script-src` | `'self'` + one `sha256-…` per inline script | the inline boot scripts (language and theme before paint, the Supabase switch) are allowed by hash. No `'unsafe-inline'`, and no nonces: a static host cannot mint one per response |
| `style-src` | `'self' 'unsafe-inline'` | the pages' own `<style>` blocks and `style="--x:…"` custom properties. Without it, index logs 29 refusals and scene 26. Writing `el.style.x` from a script is not governed either way. The risk accepted is CSS injection only, and the site shows no user content |
| `img-src` | `'self' data:` | was the hub lightbox's `data:` GIF placeholder and `data:` URIs in CSS; the lightbox left with the diary (56f29c1) and on 2026-11-06 no page or sheet outside the embeds names a `data:` image, so the source could be narrowed (`scripts/lib/csp.mjs`) |
| `font-src` | `'self'` | every font is self-hosted |
| `connect-src` | `'self'` (+ the Supabase origin) | the origin is added only on index.html, only when its lead-store switch is on. It is read by running the switch script in a sandbox, as check.mjs block 8b reads it. A switch that cannot be read, or a non-https URL, stops the build |
| `media-src`, `frame-src` | `'self'` | workspacehq/ frames its own three embeds |
| `worker-src`, `object-src` | `'none'` | neither is used |
| `base-uri` | `'self'` | |
| `form-action` | `mailto:` | without scripts, the contact form posts to its `mailto:` action. With scripts, app.js opens a `mailto:` address itself, and form-action does not govern that |

JSON-LD, the scene/legal dictionaries (`application/json`) and the embeds'
`text/x-dc` templates are data blocks. The browser never runs them, so they
are not hashed and their content can change without a rebuild. No tag may
carry an inline handler (`onclick=…`) or a `javascript:` URL, because no hash
can allow either one. Attach listeners from a script file instead. No
`<script>` may sit inside an inline `<svg>` or `<math>` either: there the
browser decodes `&lt;` and CDATA in the script's text before hashing it, so
the hash taken from the source would not match. `csp.mjs` stops the build on
one, and check.mjs 16 fails; load that code from a script file.

**The embed exception** (`workspacehq/embed/*.html`, which run on the Claude
Design runtime) uses the same policy plus:
- `'unsafe-eval'`: `support.js` runs each component's code with
  `new Function`, and without this the console does not boot. It stays
  contained: the embeds are same-origin frames that run only first-party
  static code, the page that frames them keeps a strict script-src, and
  check.mjs 16 refuses `'unsafe-eval'` on any page that is not an embed.
- `font-src data:`: the stage inlines its `@font-face` files as `data:`
  URLs. Without it, the trailer and the walkthrough each log 3 refusals.
- `img-src blob:`: this is for the runtime's bundled-resource mode
  (`window.__resourceBlobs`). Today's exports do not use it, so dropping it
  changes nothing measurable. It is kept so that a re-export using that
  mode still works.
The runtime re-creates each helmet `<script>` with the same text, so the
hashes match both times it runs. The template's `onClick="{{ … }}"`
attributes are bindings that the runtime turns into React listeners, not
code. check.mjs 16 exempts them only on the embeds.

**Re-exporting an embed.** A new Claude Design export comes without the
meta. Run `npm run csp` (or `npm run build`), which writes the meta and
hashes any inline script the export carries. Then `npm run check`, and open
the embed through workspacehq/. Do this together with the self-containment
steps and the 16px rule in the WorkspaceHQ section above.

**Keeping hashes fresh.** Edit an inline script, then run `npm run build`
(or `npm run csp`). A page shipped with a stale hash loses its boot script.
The browser refuses it, `html.js` is never set, and every `js-only` control
(theme button, language switch, menu) stays hidden. check.mjs 16 fails when:
- a page's meta is not `withCsp(page)`;
- an inline script has no hash, or a hash no longer names a script;
- a page has an inline handler or a `javascript:` URL;
- an inline `<script>` sits inside an `<svg>` or `<math>`;
- something the policy governs comes before the meta;
- the policy drops below its floor. The floor is written down apart from
  the code that builds the policy, in `scripts/lib/csp-floor.mjs`, so that
  loosening `csp.mjs` does not pass on its own: every directive must be one
  the floor knows, given once (the browser enforces the first of a repeated
  directive and ignores the rest), with each value on that directive's list.
  script-src is limited to `'self'` and hashes (plus `'unsafe-eval'` on the
  embeds), default-src is `'self'`, `object-src 'none'`, `base-uri 'self'`.
  `script-src-elem` and `script-src-attr` are refused outright, because they
  override script-src for `<script>` elements and inline handlers. So are
  `'unsafe-inline'`, `'unsafe-hashes'`, `'strict-dynamic'`, nonces,
  wildcards, schemes and hosts in any script directive or default-src.
  Loosening the policy on purpose takes an edit to both files.

**Headers on the mirrors** (`netlify.toml` "/*" and `vercel.json` "/(.*)",
which check.mjs 16 keeps identical):
- `Content-Security-Policy: frame-ancestors 'self'; base-uri 'self';
  object-src 'none'`: frame-ancestors is the part a meta cannot carry. The
  browser enforces this policy on top of each page's meta, so it holds no
  fetch directive, which would block what the meta allows.
- `Strict-Transport-Security: max-age=63072000` (two years). Vercel already
  sends `max-age=63072000; includeSubDomains; preload` on every
  `*.vercel.app` deployment, and Netlify sends `max-age=31536000;
  includeSubDomains; preload` on `*.netlify.app` (both read with
  `curl -sI`, October 2026). A custom header most likely replaces the
  platform's, so ours uses Vercel's two years rather than shorten it there.
  check.mjs 16 accepts a year or more. `includeSubDomains` and `preload` are
  left out: they bind every subdomain of a custom domain, which is the
  owner's decision. After a deploy, `curl -sI` on each mirror shows the
  header actually sent.
- `X-Frame-Options: SAMEORIGIN`, for older browsers.

On the mirrors, another site that frames any page of this one is refused
(tested with an embed). On GitHub Pages it is not, and only a header could
change that.

**Proved in a real browser** (October 2026, Chromium, Playwright, no
`bypassCSP`):
- Zero violations on every page and frame, under the meta alone (Pages) and
  under the meta plus the mirrors' headers.
- index in fr/en/ar: the language switch, the theme menu, currency, the
  estimator, the FAQ, the pricing panels, the CV panel, and the form through
  to its `mailto:` handoff.
- scene's viewer, the hub's live rig (its lightbox went with the diary,
  56f29c1), 404 at a nested path (also on an
  emulated `https://brvetr4ve1er.github.io/Numidea.tech/`, PAGES_BASE; the canonical
  host's root is run too), and the legal
  page's preview.
- workspacehq/ with the trailer and walkthrough playing and the console
  booted from "Boot the console" and clicked through, plus each embed
  opened directly.
- Each negative case is seen refused: a planted script on each of the 8
  pages, an edited boot script, an inline handler, a third-party image, the
  console without `'unsafe-eval'`, the trailer without `font-src data:`,
  cross-origin framing on the mirrors, and the Supabase switch flipped
  without a rebuild.

The gates now repeat most of this on every run, each failing on any
violation in any frame: `npm run audit` (every page loaded and scrolled, the
CV panel, the folded estimator opened, the phone menu, the booted console,
404 two folders down here and on an emulated Pages, the throttled phone's
FAQ, estimator (opened, then its slider), currency and language switches) and `npm run keys` (the theme menu, the form through its
`mailto:` hand-off, the lead store's POST with the switch on in a rebuilt
copy, the dialogs, the embeds taking focus).

Google's CSP Evaluator (npm `csp_evaluator` 1.1.8) has two findings on the
page policies, both MEDIUM_MAYBE:
- `'self'` in script-src. This matters only on a site that hosts JSONP,
  AngularJS or user uploads, and this one hosts none of them.
- `'unsafe-eval'`, on the embeds only.
It reports "script-src missing" on the mirrors' header policy alone. That is
expected: the header only adds frame-ancestors, and each page's meta, which
the browser enforces alongside it, carries script-src.

A browser check of the policy must count `securitypolicyviolation` events
from every frame and the console messages that name "Content Security
Policy". A frame-ancestors refusal reaches only the console, not the page.
A blocked request also shows as a failed request (`csp`).

## Visualisations (r3/c)

Four, each of figures the page already states. Three are pictures beside
their text equivalent (so the picture itself is `aria-hidden`); the Aperçu's
path is the text itself, a visible list whose marks are drawn beside its
words (until 2026-10-26 it drew `prev.brief` and was `aria-hidden`, and the
method section had a rail of its own that grew node to node):

| Picture | Where | Drawn from | Text equivalent |
|---|---|---|---|
| Describe → reply within 24 working hours → 5 working days → call → decide, `0 DA` paid | `#apercu` | the path's own steps (`prev.tl1`–`prev.tl5`) | itself (a visible `<ol>`; only its marks draw in) |
| The delivery window, shortest to longest, on one 0–16-week ruler with both ends labelled | each tier card | `PRICE_MODEL.weeks` | `.t-time` |
| Estimate as a dimension line over the three packages | estimator | `ESTIMATE.quote`, `PRICE_MODEL.base` | the status line |
| Every range on one price scale | `#market` | `MARKET`, `nlRange`, `FX` | the table |

- **Scales are logarithmic** where the ranges span two orders of magnitude,
  and the market caption says so. Their bounds come from the data, so a
  price change never pushes a bar off its scale: the estimator's from the
  extreme quotes `ESTIMATE` can give (today 90 000–2 700 000 DA, drawn from
  72 000 to 2 970 000), the market's from `MARKET` and Numidea's ranges,
  never narrower than 40 000–10 000 000 DA.
- **The bars never move with the currency.** Converting is a constant factor,
  which on a log scale only slides the tick labels.
- **The drawn state is the default.** app.js adds `.vz-arm` to hold a picture
  back and `.vz-go` to play it, only when motion is
  allowed and the picture is not already on screen; reduced motion and
  scripts-off get the finished picture at once. Entrance only, started by
  IntersectionObserver, on transform and opacity: no scroll handler. A
  picture held back never dims text below its contrast: the Aperçu's path
  holds back only its marks, never its words.
- **Buttons answer focus as they answer hover** (the ring stays the focus
  indicator), and buttons and estimator chips give a little under a press
  (`scale(.97)`, motion allowed only).
- Numidea is the accent (`--teal`, thicker); the markets share one neutral
  (`--muted` at 75%, at least 3:1 against the ground in every theme; the
  estimator's unlit package bands keep a light fill with a `--muted` edge). An open range ("+", no ceiling) is drawn solid up to
  its stated top like any other, then fades out over the next half of its
  value: the fade says "and up" and never shortens the range the table
  states. Text keeps the text tokens. Lane names are always
  written out, never coded: under a 440px chart (a phone) each name takes
  its own line above its bar, so the bars keep the whole width.
- The Aperçu's path, the estimator and the market chart lay themselves
  out by **container query**: the box's own width decides, not the screen's.
- **A floating label is pinned on its inline-start side** (`inset-inline-start`,
  the right in Arabic) and moved only by its transform. Pinned by its other
  edge, every new text width moves its start corner, and Chrome counts that
  as a layout shift even on hover or scroll (neither is an input).
- **The market chart is built when its panel is open.** On the price guide,
  where the "Comment on chiffre" panel is open at load, that is at load,
  with the table held where it was while the chart goes in above it (the
  chart is 700–1000px tall). The folded-panel logic stays in app.js for a
  closed panel: built on the summary's click, before the panel opens, so it
  is there in the panel's first frame, and two exceptions keep a target in
  place: an arrival on a fragment inside the panel (`#mk-cap`, or a
  `#:~:text=` link, which only the navigation entry still carries) builds
  it before load, because the browser fixes its scroll target at load and
  a chart built after it left the target a chart's height below the
  screen; and any other opening (find in page) holds the table where it
  was. Until 2026-10-31 the panel was folded on the home page, and the page
  load paid nothing for a picture most visitors never unfolded; now the
  home page carries no market markup at all.


## Home rules after Fleet 7 round 2 (2026-11-09)

- **The work is a lead row and three.** From 860 px the first card leads: its
  capture at 7/12 of the width, its text at 5/12 (title at `--t-display`), the
  visitor's line with its label and brass rule. From 960 px the other three stand
  abreast under it (4/12 each); between 720 and 959 the last card is a second wide
  row (three abreast would be 200 px captures); a phone keeps one column. The
  label «Côté visiteur» and its rule belong to the lead only: on the others the
  same sentence (still the link to the sheet, check 5c) is a muted line under the
  description, so four quotes no longer read as one form filled four times.
- **Captures are heroes at a readable scale** (`scripts/shots.mjs`): Bordj Steel
  is the references page's nav, crane and heading (864 px window, no white totals
  panel); Alliance is the home's first two destination cards under their price
  pills (its hero is a WebGL globe that draws black headless; the photographs are
  the client's own), scrolled 230 px below `#voyages` with every fixed element
  hidden (`bare: 'all'`), `soft` so the file stays under the 53 kB ceiling.
- **One dimension device in the services (>=1100 px).** Each of the five rows is
  a vertical dimension line in the left margin, end ticks on the row's own rules
  and a hairline between (`#services .svc-grid>.svc-row::before`), brass on the
  row under the pointer or the focus. 0 px of height; a phone has none. It is the
  one device, drawn once; the tier duration scale is the other dimension mark.
- **The Arabic planche numeral is outlined brass too**, in the page's own display
  face (IBM Plex Sans Arabic 600, already loaded) at the same `--numeral` size;
  no Cinzel on /ar/. The mark stays «n/6» (AR review: pl.*).
- **The stepper has one marker shape**: a ring for every step, the brass diamond
  for the last; step 3's title is «Vous envoyez votre contenu» with «Nous
  construisons votre page d'accueil.» as its sentence (`prev.tl3p`; AR review:
  prev.tl3, prev.tl3p).
- **The language offer keeps off the captions**: at the end side from 960 px; on a
  phone it appears only once the page has scrolled 600 px (a scroll-driven
  animation on `visibility`/`opacity`; browsers without `animation-timeline` show
  it at once as before). The phone footer no longer reserves the contact bar's
  74 px: the bar is hidden while the footer shows (app.js).

## La Librairie Lanterne (2026-11-21)

The learning side, once the manual (hub/manuel.html, now a stub that forwards every old address), is **La Librairie Lanterne** / **The Lantern Bookshop** / « مكتبة الفانوس » (Arabic for native review), a night bookshop in the Numidea world (`hub/lanterne/`). Each course is a book, and each book an **atlas** played district by district: a diorama (the plate, a guide, a companion, a prop), the dossier (lore, the rule, a situation with three answers), the field exercise, the case journal, the sac of keepsakes. The shelf holds the books, the shared passport, the workshop radio (hub/radio.js), Kūro's night round (hub/life.js, on the shelf only) and the counter's four fixed-price services. One template (scripts/lib/lanterne.mjs, hub/lanterne.js, hub/css/lanterne.css), one data file per atlas (hub/src/lanterne/atlases/<slug>.json), copy under `lant.*` in the three dictionaries. Progress: one device key per atlas (`numidea-lanterne-<slug>`); a district is done when its situation is answered right and its exercise cleared (a district whose reading is a pick, « À lire », by its situation alone, 2026-11-24); the old manual's stamps are read once. The cast's roles come from the owner's GROWTH legend: Kūro the shop's cat (his one-word verdicts), Raven the journal (memory), Techno Pigeon the courier (scout), Ratman the stock-room keeper (resource); Raven, Techno Pigeon and Ratman are speakers in Latin letters, never codex entries. Motion: the diorama's pointer parallax only while a fine pointer moves (off under reduced motion, on touch and with the Mouvement toggle), a district change in 333 ms, nothing loops.

**After the audit fix pass (2026-11-24, L-01 to L-25).** The shelf's desktop bar lists the atlases, the passport, « La boîte à outils », « Les enquêtes de nuit » and the counter (from 1011 to 1279 px: atlases, tools, cases, the rest in the Menu); La radio and La ronde are in the Menu only. The two cards of the toolbox and the night cases (Ratman and Raven art) open the counter ahead of the four priced services. The header button leads to the shelves (`#rayons`); the marque book carries « Commencer ici » (`shelf.json` "start"); every book shows its reading time, « ≈ N min », counted at build time from its atlas text. The passport opens as one line (« 81 souvenirs à gagner dans 7 atlas », counted from the data); its rows and print button appear once something is earned, and an atlas at 0 is one row with no grid and no « Effacer ». The law line is said once, on the shelf under its first row (it left the second row and the web3-modules hero; each module head keeps its own). Short shelves fill the plank, a lone book becomes a wide feature card, every cover shares one frame with an accent bar in its `shelf.json` colour. **Inside an atlas:** a district whose reading is a pick (labelled « À lire », no badge, no skip button) is done when its situation is answered right; jeu and argent ask the situation first again (L-08), and the banner « Juste. C'est inscrit au journal. » points up (↑) when the exercise sits above (web3-modules), down otherwise; after the right answer, another answer shows its reason as « · Pour voir », never « Pas tout à fait »; the picker and the rail name a district as « Couches · Le logo n'est pas la marque » (web3-modules keeps its sentence names); the sort score sits beside « Fait » with « Reprendre les lignes différentes »; the journal shows written notes only plus one line (« 9 quartiers à écrire »), the sac folds each act's empty slots into one line; a next district that repeats the plate shows it as a 120 px strip; the sticky bar is one 60 px row (‹, ›, a styled select, « Journal · Sac », « ← Librairie », arrow-only under 480 px); headings run at -.02em with word-spacing .1em (the Arabic reset unchanged); a language change comes back to the same section and offset. Atlas and toolbox pages end on the Studio-style footer: Accueil, La Librairie, Le Studio, Le monde, Prix (`../#pricing`), WhatsApp. The web3-modules rule box is weight 400, line-height 1.55, its first sentence bold, split at run time by `hub/lanterne.js` (without script the whole rule shows at 400). The web3 course's second volume (the nine modules) waited in `lanterne-later/` (L9) until the owner's decision of 2026-11-22 published it as the atlas « web3-modules » (below).

**Wave 2 (2026-11-24, taken by default, reversible: Q-10, Q-11, E-05).** The shelf's first screen names the first step under « Voir les cours gratuits »: « Première visite ? Commencez ici : la marque, avant le logo. », a link to the book marked `"start"` in `shelf.json` (the marque atlas, which keeps « Commencer ici » on its card). « Le jeu juste » no longer ends a level on a reading: each of its eight levels keeps its reading (the pick) and adds a sort (`bins`) of the lesson's own cases, every row's reason quoted from the reading or its listed sources, nothing else; its title is the level's own (« Reconnaître la mécanique », « Repérer ce qui abîme »…). A sort outside a brief is bound by `hub/lanterne.js` (answers kept for the visit, the chips in the courses' look through a `.st-crs` wrapper), and the district condition `match:<rows>` wants every row in its place, not merely placed: a level is done when its situation is answered right and its sort is all right (« Je passe l'exercice » stays, as elsewhere). The night cases' page carries the Studio wordmark in its bar and the atlases' foot (the way back, the radio chip, the colophon); its « Mouvement » switch goes into the Menu under 651 px, as on the atlases, so the phone mast stays one row (64 px at 390, as marque.html). In every sort, a wrong row says so in colour and mark, not only in words: its reason (« Plutôt : … ») in the text red behind a hollow ✕, where a right row's is teal behind the red seal 印; and every chip keeps room for the ✓ a press adds, so pressing never re-wraps a label or grows the row (three boxes go one per line up to 539 px for it).

### The atlas template (2026-11-21)

Every book is the same page made from one data file (`hub/src/lanterne/atlases/<slug>.json`) by `scripts/lib/lanterne.mjs`, in this order: the mast (the Studio's wordmark, Menu, the language links, the Mouvement toggle, which moves into the Menu at 390), the hero (the book's cover or key art, its title in two lines, the case line « exemple inventé » where a case is invented, one call that opens the district to resume), the list of acts and districts (« Le jeu juste » shows its eight pixel level icons there), the district view, then the case strip (act, scene, hand-off, « Reprendre »; since 2026-11-24, L-11, it comes after the district view and stays hidden until a district is done, and the tab order goes through the list before « Quartier suivant »), the journal, the sac, the sources where the course has them, the end line. A district is always: the diorama (a 3:4 plate shown at most at its natural size, never upscaled, with up to three cut-outs: the guide at the end-bottom, the companion at the start-bottom, a prop near the top; a cut-out of a character the plate already paints is refused by the build, unless the file says `asDrawn`, which keeps the owner's Field Atlas compositions as he made them, L13), then the dossier (kicker, name, the guide, lore, the rule, the situation with three answers, one right, and a line per answer), then the field exercise and the next call. Two consecutive districts never show the same plate with the same three cut-outs. The district's name lands in the first screen at 390 × 844; on phones the plate takes the column's width. Keepsakes are drawings, one per district; a drawing that has a 240 px file serves it, the 480 px one only to 2× screens. The build fills every French line, so a page without script reads complete; the English and Arabic dictionaries are per page (`hub/lanterne/i18n/<page>.<lang>.js`).

**The owner's style on the Librairie (L12).** « Le cours du soir » is the owner's Field Atlas, plates and cut-outs as he drew and placed them. The other atlases stand his five cut-outs (Yasser, the traveller Yasser only in « Le cours du soir » and « Le carnet de route » (L8), Kūro, Raven, Techno Pigeon, Ratman) on the act plates drawn for the Librairie in his screenprint family (no lettering, no people or animals in an act plate, so any cut-out may stand on it); the shelf's key art (« lanterne-nuit », Yasser reading by the stall and Kūro asleep on the counter) is the one new piece that paints the cast.

### The web3 volume 2 atlas, « Les neuf modules » (2026-11-22)

`hub/lanterne/web3-modules.html`, published on the owner's decision of 2026-11-22 (OWNER-CONTENT §45): « Le web3, sans fumée · vol. 2 » / "Web3 without the smoke · vol. 2" / « الويب 3، بلا دخان · المجلّد 2 » (Arabic for native review). It is the atlas template with four shapes of its own, all in `scripts/lib/lanterne.mjs`:
- **Acts are modules.** 33 districts in nine acts. An act's plate is its module header (`hub/img/studio/web3c/mod-N.webp`, 16:9 with its 640 px file), a **wide plate**: shown alone in its frame at most at its natural size, no parallax, the guide and companion standing on the paper beside it, not on it; in Arabic the row reverses so the header sits at inline-start. The headers paint Yasser and Kūro, so the no-doubles rule leaves Raven, Techno Pigeon and Ratman as this book's guides and companions. Above each act, its head (the seal, « MODULE n », the minutes, title and lead, then `money.note1` and `money.note2`); below it, its closing lines (the studio's or the « explique » line, the names rule, « module terminé », a print button, its sources).
- **The dossier.** The lore line is Samia's question to herself (the invented case of volume 1, labelled « exemple inventé »), never a fact; the rule is the stop's explanation; the journal note is the misconception and its answer, labelled « Idée reçue » / « En fait », so an idée reçue never reads as a fact out of context.
- **The field exercise is the stop's lab** (`hub/web3x.js`, loaded only when an exercise comes within 300 px, or is pressed or focused). A lab is done at its end state, reached by the visitor's own presses (a state the lab sets by itself does not count) and reports `numidea:exercise {atlas:'web3-modules', id, done:true}`. The lab rule of §42 holds: nothing is sent, no real chain or wallet, no figure of rate, yield or price; module 7 carries the mechanism line under every diagram. Without script each lab shows its still state and the district is finished by its situation.
- **The bag is the carnet.** Keepsakes are the nine module seals (網 塊 鍵 札 契 節 市 議 盾, red squares, set in NL Brush (Yuji Syuku) since 2026-12-04), in a 3 × 3 grid, inked when a module is complete, with « a / b » under each and « n à venir ». No reward drawing exists, so nine of nine shows a line and a print button only.

The two volumes point at each other: each volume 1 district has a « Pour comprendre » line to the module district that explains it, each module ends with its bridge to the volume 1 step, and the shelf's web3 book offers both ways in (« J'ai un projet à préparer », « Je veux comprendre le web3 »). The names policy of §42 (X5, `gen/names.py`) is checked by the build on this page.

### La boîte à outils, and the partner-link rule (2026-11-22)

`hub/lanterne/outils.html` (with `?lang=en` and `?lang=ar`): « La boîte à outils » / "The toolbox" / « صندوق الأدوات » (Arabic for native review), the Librairie's tools page (OWNER-CONTENT §46). It is not an atlas: one page made by `scripts/lib/lanterne.mjs` from the registry `hub/src/lanterne/apps.json`, styled by `hub/css/outils.css`, copy under `lant.tools.*`. Order: the Librairie's mast, a navy title block, **the disclosure box at the top, always visible** (« Publicité · liens partenaires : … Le prix et les conditions sont les mêmes pour vous. Les liens sans étiquette ne nous rapportent rien. », plus « Pour l'instant, aucun bouton de cette page n'est un lien partenaire » while that is true for the visitor), the index of shelves, seven shelves (Se faire payer, la banque · Crypto-actifs · Un site et son adresse · Design · Sécurité · Voyage et vie nomade · Apprendre) holding 14 cards, then « Comment on choisit » and the legal line (« Ceci n’est pas un conseil financier. Les conditions changent : vérifiez-les chez le fournisseur. Chaque carte dit le jour où nous l’avons vérifiée. », 2026-11-24; it ended on one « Dernière vérification » date). Since 2026-11-24 (L-06, L-17, L-23): each shelf head carries a kanji glyph (札 塊 網 見 鍵 旅 知, from the site's Noto Sans JP subsets) and the hero the Techno Pigeon cast art; the bank paragraph is said once, in the « La voie officielle, d’abord » block on the « Se faire payer » shelf (Résident en Algérie / Diaspora, only claims already on the Wise card), and the four pay cards link to it (`#tl-route-bank`); the « unread » notes, tile numbers and route labels are in the muted ink, not red. Ways in: the shelf's counter, every atlas's menu, and a district line where an atlas names a kind of tool (`"tools"` in the atlas JSON: argent pay and bank, route n5 and n8, web3 w5, web3-modules m31 and m34).

**A card.** A name tile (a paper square with a foot in its shelf's colour, never the brand's, the card number « / 01 » and the app's name in capitals in the Studio's Archivo 900; **no brand logo or artwork**, the name is text), what it is, who it is for, what to check first, the free option (a free service, a plain thing such as « une carte SIM locale », or the Librairie's web3 atlas for the crypto apps), and the button « Aller sur <name> ↗ » with the plain host under it. The card ends on « Fiche vérifiée le <date> », with no link: `apps.json` records the day each partner-programme page was read, not a fee check, so no card claims « Frais vérifiés ». Cards are alphabetical within a shelf, never ordered by what a link earns. Crypto cards always show the risk line, which names law 25-10.

**The partner-link rule.**
- The markup's links are always the app's plain official address (`url`), `rel="noopener"`, no tag. A reader without scripts, a crawler, or a visitor in a hidden region never gets a partner link.
- A partner link (`ref`) is the owner's own referral or affiliate URL, pasted into `apps.json`; nothing else is ever typed there (no placeholder, no example). Only apps whose `ref` is set go into the page's data. `hub/lanterne.js` (`tools()`) reads the visitor's time zone on the device (never sent), and outside the app's `hideTz` puts the `ref` on the tile and the button, adds `outils-<id>-<lang>` under the programme's `sub` parameter when one is set, sets `rel="sponsored noopener"` and shows the tag « Publicité · lien partenaire » inside the button. In a hidden zone (or a zone that cannot be read, for an app with a `hideTz` list) the plain link stays and « Lien partenaire indisponible dans votre région » shows.
- **Revolut and PayPal: affiliate programmes only, never a personal invite link** (their invite terms forbid public posting); the same for Payoneer's refer-a-friend link and Airalo's Airmoney code. Each app's `forbid` patterns catch those links and the build fails on a match. Proton: Mail, Drive or Pass only, never a VPN link.
- **Crypto apps (Binance, Bybit, RedotPay)** are on the page by the owner's decision of 2026-11-21, taken after he was told twice about Algeria's law 25-10. Their partner link is never shown in Europe/, America/, Atlantic/, Singapore, Hong Kong, Cyprus, the French overseas zones, Etc/UTC or an unreadable zone, nor in each programme's own excluded countries; the build fails if a crypto app with a `ref` has lost a core region, or has no risk line. Revolut's partner link is not shown in Africa/Algiers (an account for an Algeria resident is not confirmed).
- Every claim on a card comes from the fetched research; an unverified fact is not stated as a fact. `<a data-app>` links may point only to the hosts listed in `apps.json` (`scripts/build-hub.mjs`).

### Les enquêtes de nuit (2026-11-23)

`hub/lanterne/enquetes.html` (with `?lang=en` and `?lang=ar`): « Les enquêtes de nuit » / "Night cases" / « تحقيقات الليل » (Arabic for native review), the Librairie's night stall as a game (the owner's decision of 2026-11-23, OWNER-CONTENT §47). It is not an atlas: one page made by `scripts/lib/enquetes.mjs` (called from `scripts/lib/lanterne.mjs`) and played by `hub/enquetes.js`, with its own sheet `hub/css/enquetes.css`. Case 1 of the owner's map (Chrome → Brave) at depths 1 to 3.

**Order of play.** The door (one press, nothing plays first), the stall (the key art with three rings, a line of dialogue, the crew), the slip and an open bet, six scored answers on a mock screen, at most two items carried back, the stamp on the claim, the end card, the sticker pressed on the chart, the card. A claim is stamped, never a product; every named thing is « cité comme exemple, pas comme recommandation ».

**The data file.** `hub/src/lanterne/enquetes.json` holds structure and never a sentence: the painting's crop and its rings as fractions of it, the season's thirteen rows, the depths, the titles' thresholds, each case's steps with their parts, answers, marks (`law`, `lawWith`) and returns, the sources with the day each page was read. Every string is a key under `lant.enq.*` derived from those ids. The build refuses what the engine's contract refuses: a part without its reason or its « after », a step without hints, Kūro's word, a return or a source, a bet and a stamp that disagree, a case bubble anywhere but after scored answers 3 and 5, a text over its word limit in French or English (a note in Arabic until native review), and any step whose French or English names a token, a wallet, Rewards or a crypto-asset without the law line.

**The chart** prints all thirteen rows as text, pair and condition, never a verdict word; rows 2 to 13 read « pas encore écrit » and link nowhere. What is not built is not promised anywhere on the page: no review, journal, tape, milestone sticker, depth 4 or 5.

**The list view** is the keyboard and screen-reader route and needs no second page: every part of a mock screen is already a real button carrying its spoken name, so the list view only drops the painting and the mock layouts and leaves the buttons in reading order. Verdict and reason go to one polite live region; focus moves to the prompt on each step and to « Continuer » after an answer; a 3 px ring (amber on the navy stage, ink on the paper and cream surfaces, where amber is 1.2:1); no single-key shortcut. **A step is written in the order it is read**: the question, the evidence, what the last tap brought, the hint, the law line, the actions; so the first Tab after the question is an answer. After a first miss the reason opens against the evidence, the page moves only as far as it needs (`block: 'nearest'`), and focus goes back to the question. Focus never scrolls the page by itself.

**States.** A right answer is amber and pressed in; the answer shown after misses is amber too, not pressed; a wrong pick is grey and dashed. Red never rings the evidence. A mouse gets a hover state on every part, chip, slot, ring and button (a shift of ground, no motion). Leaving a case with an answer in it asks once.

**Type floor.** No text under 14 px on the stage: body text 16 px and more, mono labels and second lines 14. The format's own rule was 16 (a decided departure, OWNER-CONTENT §47, « Review fixes »); `scripts/enquetes-play.mjs` holds 14. In Arabic the verdict buttons and the sticker take the body face at weight 800: the display face closes up under 24 px.

**Without scripts** the page is « Le dossier, en clair », baked in French: the claim of each depth, its checked verdict and reveal, the sticker's back, the sources with their read date, the law line. The engine puts it away once it runs; with scripts on, the sheet already hides it before the first paint and keeps the empty stage at about the door's height, so the plain text does not flash and the page's foot does not jump (if the engine cannot start it marks the page `data-enq-off` and the text stays).

**Names.** `scripts/lib/enquetes-names.mjs`, apart from the nine modules' law: Chrome, Brave, Google and the makers' words Chromium, Shields, Rewards, Wallet, Sync in any step; the map's other names on the chart's rows only; a never-list (the maker's other products, token names and tickers, marketplaces). Names are text in Latin letters: no logo, no brand colour; Shields and Rewards are plain buttons with the word (no shield, no triangle). Every mock screen is our own drawing.

**The law 25-10 line** is the site's standing sentence, the existing key `lant.tools.risk.crypto`, never a second copy: in full on the door, at the chart's head, on the sticker's back and in the no-script text; in a band on every step marked `law`, and with the reason of a part named in `lawWith`.

**Arabic.** The page mirrors. The engine sets every chain of numbers with hyphens (« 25-10 », a read date « 2026-11-22 ») and every address piece (« brave.com/download », « /download ») in its own `<bdi>`, so that neither is reordered inside an Arabic sentence; the mock addresses stay `dir="ltr"`. A pool line of Kūro's that starts with his name (« Kūro valide. ») is printed without a second name tag. Seen in a browser on 2026-11-23: depths 1 to 3 with misses at 390 px in French and Arabic and at 1440 px in English.

**Art.** Existing files only: the key art (its crop on a phone, the whole of it beside the game from 900 px), the cut-outs of Raven, Techno Pigeon and Ratman as faces, the eye flower and the ring, the paw seal, three pixel icons. Yasser's cut-out stays reserved to two atlases (L8): his face here is a crop of the key art.

**Season one (2026-11-23).** Five cases are open, each at depths 1 to 3: 01 Chrome → Brave, 02 Google → Presearch, 03 Spotify → Audius, 04 WhatsApp → Status (Signal shown once), 05 YouTube → Odysee. Rows 6 to 13 print their pair and condition and say « pas encore écrit », as before the season (no timing is promised on the page); their scripts are written and wait for the next release. The marketplaces case is held back and has no row and no name on the page (OWNER-CONTENT §47, « Season one »).

- **Where things live.** The shell, `hub/src/lanterne/enquetes.json`, holds the stall, the thirteen rows (an open row carries `file`, `verdict`, `depths` and where its slip sits), the titles and never a sentence. Each open case is `hub/src/lanterne/enquetes/cNN.json` (depths, steps, sticker, sources with the day each page was read) and `cNN.fr.json`, `cNN.en.json`, `cNN.ar.json`, flat, the same keys in the three, relative to `lant.enq.c.<slug>.`. Case 1 moved there by script on 2026-11-23, every string as it was (its French now carries its narrow spaces in the file, as the other cases do: the build's French typography touches the dictionaries, not the case files). The build publishes `hub/lanterne/enq/cNN.js` and `cNN.<lang>.js`, one `NightCases.add()` each, loaded as script elements when a case is opened or the language changes; nothing is published for a row that is not open, and a failed file says « Cette enquête ne s’est pas ouverte » with « Réessayer ». The main dictionaries keep the shell and, copied by the build for the chart and the plain text, each open case's row line, sticker, claims and reveals.
- **Tonight's slip** is chosen from stored progress among the open cases, never named for rows 6 to 13. It sits on the awning (case 1), the shelves (2), Yasser's headphones (3) or in the book (4 and 5): the first three draw a fourth ring there; the book adds no ring, its sheet gains « OUVRIR LE BILLET · 4 MIN ». Progress is kept per case; XP stays 10, 5, 0 and 60 a depth; the fifth title is « Garde de la lanterne » (« Keeper of the lantern », « حارس الفانوس »), epicene in French like the other four. This release reaches « Commis » at most, and the card says so without a date.
- **Names.** Each case prints its own list only (`CASES` in `scripts/lib/enquetes-names.mjs`): 02 Google, Presearch, Chrome, Brave; 03 Spotify, Audius; 04 WhatsApp, Status, Signal; 05 YouTube, Odysee, LBRY. LBRY and District joined the chart's list; the token names and tickers `map-facts.md` gives for the open cases (PRE, AUDIO, FTM, FIL, LBRY's Credits) and the short forms LBC and SNT joined the never-list. In Arabic, the pieces of the invented addresses (`presearch.com.search-login.example` and its kin, under `.example`) and the invented user names of the mock screens (`HANDLES`: @samia_gym, @samai_gym, @samiagym, @coachlina, @gymclips, @nour_k) are the only Latin words besides the names; check 8f-4 reads them whole.
- **Review fixes (2026-11-24).** Tonight's slip ring wears an amber halo between two ink edges and a cream rim, so it stays a ring on the lit lantern and on the awning at 1×. Kūro's ring moved to x 0.66 of the crop, so his ring and the lantern's keep 69 px between centres on a 390 px phone (12 px between two 56 px targets). The browser bars' address field is a flat muted bar (no border, no field fill): it is not a part and no longer looks like one. The second address's pieces keep 10 px between rows and 9 px between columns, more than their shadow, at 15 px. An unclosed row never prints its verdict (case 1's row now reads « Samia se demande ce qui change »). The door tells a returning player that an open case starts again at its first question.
- **Known exception: three-slot builds on a phone.** A build with three slots and five or six chips (the depth-3 boss of every case, and case 4's « signal » step) sets its chips with 3 px block padding, but at 390 px in French its last chip can still end below SPEC section 3's 664 px decide zone, depending on how the chips are shuffled: 660 or 710 px measured on case 4's boss on 2026-11-24. The player may scroll between the sentence and the chips there; the targets keep 44 px and their gaps.
- **Seen in a browser on 2026-11-23**, with misses: every open case at depth 1 in French at 390 px; cases 2, 4 and 5 at depths 2 and 3 in Arabic at 390 px and in English at 1440 px; with `npm run enquetes:play` (case 1's matrix, the four new cases from the chart, one depth missed each, a blocked case file, no script).

**Season one, all thirteen open (2026-11-24).** Cases 06 to 13 opened at depths 1 to 3 in the three languages, the way 02 to 05 did: 06 Facebook → Farcaster, beside Mastodon and Bluesky (no; slip in the book), 07 Who holds the key (added; the lantern), 08 PayPal → MetaMask (partly; Yasser's satchel), 09 Sign in with Google → Sign-In with Ethereum (added; the book), 10 GoDaddy → ENS (partly; the book), 11 Dropbox → IPFS, then Filecoin (partly; the drawers), 12 Patreon → Unlock Protocol, as an idea (no; the book), 13 the misprint, Patreon → Fantom (now Sonic) (no; under Kūro). Every step and return of 06 to 13 pins the law 25-10 line. No row says « pas encore écrit » any more; the marketplaces case stays held, with no row and no name.

- **Two new places for tonight's slip.** The satchel (x 0.19, y 0.779 of the crop) and the drawers (x 0.397, y 0.916) draw the fourth ring, as the awning, the shelves and the headphones do; a slip under Kūro, like one in the book, adds no ring: Kūro's sheet gains « OUVRIR LE BILLET · 4 MIN » beside « LE LIVRET ».
- **One word under every ring** (`ring.<id>.word`: Livre, Kūro, Lanterne, Auvent, Étagères, Casque, Sacoche, Tiroirs), 14 px mono, cream on an ink plate, never a tap target of its own; near the crop's foot (the drawers) it sits above the ring, at the crop's left edge (the headphones, the satchel) it starts at the ring's edge on a phone. Each word is part of its ring's spoken name.
- **The sealed slip.** Before the bet, the evidence is a cream slip folded under the paw seal (`st-8.webp`, already loaded), with its caption in words above it: « Sous scellé jusqu’au pari » (`ui.pvAria`, now visible). The grey bars are gone.
- **The game fills a desktop screen.** From 900 px the painting grows to min(760 px, the screen under the mast) and is cut at its left side (never narrower than the crop that holds the rings); the rings and the glow sit on a plane the size of the whole picture as drawn, so they stay on their objects. At 1440 × 900 the game ends at 854 px and the foot is below the fold.
- **The season's count.** The door reads « Saison un : dix flèches, treize lignes »; the chart's premise says the crew adds three rows to the supplier's ten arrows (two missing questions, 07 and 09, and one correction, 12, beside its misprint, 13); the book's line says « dix flèches, plus trois lignes ajoutées ». Yasser's first line is an instruction: « Touchez le billet : six questions, quatre minutes. »
- **Titles.** With thirteen open, all closed is 2,340 XP and reaches « Libraire » (Bookseller); « Allume-lanterne » and « Garde de la lanterne » need depths 4 and 5, which are not written, and the card says so without a date.
- **Names.** 06 Facebook, District, Farcaster, Mastodon, Bluesky; 07 none; 08 PayPal, MetaMask; 09 Google, Sign-In with Ethereum; 10 GoDaddy, ENS; 11 Dropbox, IPFS, Filecoin; 12 Patreon, Unlock Protocol; 13 every chart name. In Arabic, the makers' own words each case's sources print are read for that case only (`TERMS`: ENS's .eth and .org endings, Price Cooldown, GoDaddy's Domain Privacy; IPFS's CID, bafy, Qm, add, /ipfs/, URL, GiB; Filecoin's onramps; Sign-In with Ethereum's https), and the invented pieces (shortened hex and content addresses, an ISO time's pieces, the words two look-alike addresses are compared on, @trainergym, @supplier_desk) join `ADDRESS` and `HANDLES`. Case 12's pass says « State: Expired » in English, so the chart name Status is not printed outside its case.
- **Seen in a browser on 2026-11-24**, with misses: cases 06 to 13 at depth 1 in French at 390 px; cases 07, 09 and 11 at depths 2 and 3 in Arabic at 390 px and in English at 1440 px (`ENQ_ONLY=batch2 npm run enquetes:play`, contact sheets looked at); `npm run enquetes:play` now plays every open case's depth 1 from the chart.

### Lantern props (2026-11-24)

A Lantern object (`hub/src/lanterne/objects/<id>`, rendered after a district's rule) teaches **one idea**, drawn in the
owner's inked, cel-shaded look on the navy ground with the site's own tokens (the kit classes `.l-*`, no typed colour).
It **answers the reader**: a play runs once when its stop comes into view (and again on « Rejouer »), a step or a toggle
moves on a press, a slider on a drag; then it **stops** on the teaching frame. A play is at most 5 s, transform and
opacity only, nothing loops. Under reduced motion or « Mouvement » off nothing moves and the play button goes: the
markup itself is the final teaching frame, so it reads the same without JavaScript. Its caption quotes the course. The
owner's panels sit on a cream mat (`.lt-panel`), each in one place site-wide, and rise once into view under the same
rule. The build refuses an object over 5 s or 9 steps, a drawing over 5,000 bytes or a sheet over 3,000, a loop, a
typed colour, a script or an outside link (scripts/lib/lanterne.mjs).

Fix round 1 (2026-11-24): **a caption never contradicts its frame** (a toggle may carry a second caption,
`lant.lo.<id>.cap2`, that follows the pressed state); where a drawing is narrower than 340 px its word labels repeat
under it in the cream band (`.lo__keys`, 12 px mono, 13 px in Arabic), numbers stay in the drawing and grow; an object
may also stand in the exercise (`"objectEx"`), and from 900 px the exercise's panel or object takes a column beside the
board instead of leaving a missing column of navy. **The owner's full painted scenes take no cut-out cast** (bank-post,
bank-desk, bank-call, bank-desk-close): at most a small prop in a corner the scene leaves empty, never over what the
scene is about. A strip (the act's plate again) shows its prop, small, between the companion and the lead.

## La carte (2026-11-21)

« La carte » is the Studio's services catalogue, in `#services` where the reel was: 18 services in five tabs (Marque, Web & écrans, Réseaux & motion, Print & objets, Pitch & conseil), then the « On le construit aussi » card (the estimator's site types), the « Carte blanche » card, the bundles strip and the sources (eleven, numbered, read on 2026-11-21). Each card, top to bottom: the mockup (drawn from the studio's real work in one language: client names only where the owner approved them, Glaive and WorkspaceHQ labelled as the studio's own projects), the hanging price tag, what you get, the tier table (★ marks the tier the tag shows), the lead time, a market line with its source number, the call (the console where the estimator prices the service, WhatsApp where it does not). Markup by `scripts/lib/carte.mjs`, styles in `hub/css/carte.css` (scoped under `.crt`, the Studio only), words in `hub/src/carte.i18n.json`.

**Prices are never typed.** Every figure, tag, tier, bundle sum and WhatsApp message is written by the build from `assets/app.js` (`PRICE_MODEL`, `PRICE_OPTS`, `quote()`, and `ESTIMATE.DESIGN`, the approved figures and lead times of 2026-11-21, beside the price model), in each language's number format, each printed figure carrying `data-price`, `data-lo` and `data-hi`; `scripts/check.mjs` proves the figures (94 since 2026-11-24) equal the model and that the bundles add up. No « brouillon » tag is printed. A change of price is a change to `assets/app.js` and a rebuild, nowhere else.

**The price tag (« l'étiquette »).** A CSS drawing, no image: a cream shop tag (2 px ink border, the top corners clipped, a punched hole, the receipt's zigzag at the bottom, a hard offset shadow), hung by a short ink string from the mockup's bottom inline-end corner and turned 4° (the other way in Arabic). Top to bottom: the lead tier's name in 12 px mono, the figure in Archivo 800 inside a left-to-right `<bdi>` on one line (a range takes two lines rather than shrink), the euro and dollar line (« ≈ 460 € · 510 $ ») or « / mois », a dashed rule and the lead time in teal; the red 印 seal (the price guide's « prix publié » mark) overlaps its top corner. The tag is `aria-hidden`: the tier table under it says the price once to a screen reader. The « Carte blanche » card's tag is the open variant (`tag--open`: a red face around the cream label). Motion, once per card per visit on the 90 BPM grid (`--m-*` tokens; transform, opacity and clip-path only): the card rises, the mockup unrolls (¼ beat), the tag prints from its string top to bottom like the console's receipt (½ beat), the seal stamps (1 beat); on a fine pointer the tag straightens and lifts on hover. A tab change is a cut, and a tag already printed stays still; under reduced motion and without script every tag is printed and nothing moves. Under 330 px the caption moves below the tag.

The reel's six clips moved to la fabrique, scene 04 (`hub/fabrique.html#mouvement`); old links to `#motion` and `#reel` land on the motion card.

**Mockups are pictures.** Each mockup is a `role="img"` stage with its alt; its drawn letters (a tab's title, a « 48 px » label, the label's mandatory mentions) belong to the drawing, so the stage and the formules strip's label thumbnail carry `data-decorative` and the gates read them as ornament, like the 印 and family seals (`.cc__k`). Everything outside a mockup keeps the floors: 12 px, 13 px in Arabic (every 12 px line of la carte is 13 px in Arabic), 44 px targets on phones (the source numbers, the caption's link, the sources). The sources are numbered (1–11, Western digits in Arabic too), and each source title is set left to right.

## The audit fix pass (2026-11-24)

The whole-site audit's fix plan, by page. Each line is a rule the page keeps now; the task ids (H home, S Studio, L Librairie, W world and books, X shared) are the plan's.

**The label set (X-05, H-20, S-15).** Two labels for one action, the free Aperçu. Long, in content and on buttons that start it: « Demander mon Aperçu gratuit » / "Request my free Preview" / « اطلب معاينتك المجانية » (`hero.cta1`, `preview.cta`, `contact.preview`, `doors.a.go` on the Studio; the home's buttons). Short, in a nav item, a header button or a dock: « Aperçu gratuit » / "Free Preview" / « معاينة مجانية » (`nav.about`, `mbar.cta` on the home; `nav.cta` on the Studio; the scene header picks them up). « Mon Aperçu » appears nowhere. « Demander mon prix ferme » and « Découvrir l’Aperçu gratuit » (a link to the explanation) are other actions and keep their words. The home header shows « Aperçu gratuit » twice on purpose: the nav item to `#apercu` and the gold button to the form.

**Home (`/`, `/en/`, `/ar/`).**
- Section heads read 01 to 06 (`#atelier` does not count, `counter-increment:none`, and keeps its top rule); contact is « Pl. 6/6 ».
- The phone header's language pill gives the second link `--n:2`, so both links take a tap.
- The phone bar never shrinks the price: the figure and its unit show in DA, € and $ at 360; the button takes what is left and reads `price.estCtaShort` (« Prix ferme → »).
- Up to 960 px, where the three tiers are tabs and Studio opens, one muted line above the tabs says where the prices start (wave 2, 2026-11-24, Q-16, taken by default, reversible): « dès 90 000 DA (Essentiel) » / "from 90,000 DZD (Essential)" / « ابتداءً من 90 000 دج (الأساسي) » (`price.from`, AR review). `assets/app.js` builds it with the tabs from the cheapest card's own `PRICE_MODEL` floor and name, in the shown currency, so it adds no price of its own; it is hidden from 961 px, where the three cards stand side by side, and absent without scripts and on `/tarifs/` (no tabs there). Studio stays the open, recommended tab.
- The form is WhatsApp-first: the WhatsApp button comes first as the gold `btn-primary`, the mail submit is `btn-teal`, at every width (the phone-only swap is gone).
- `scene.cta` « Voir les réalisations en détail »; `founder.studio` « Le Studio, en détail »; `#atelier` has a line under its link (`atelier.sub`).
- `contact.waNote` fits two lines at 390 in the three languages. The reply row is one sentence (`contact.vReply`, « Le jour ouvré suivant, du dimanche au jeudi, 9h–18h, heure d’Alger »); `contact.tzNote` (the Paris/summer line) and `price.moreHint` are gone.
- Every `#work` capture sits under a 22 px browser bar with three dots (CSS only, mirrored in Arabic); the 16:10 picture keeps its size. Each card's link names its client (« Voir Bordj Steel ↗ », `work.demoLive` for Glaive; `work.live` is gone): no two links with the same text go to different places.
- The focused current-language chip shows the 2 px teal ring.
- `.prev-head` is centred; the Aperçu terms follow the promise at 16 px, no `margin-top:auto`.
- From 1100 px the services' drawing sits beside the title (rows about 174 px), and the SALUT door picture is 200 px wide beside the opening line, so the details column ends level with the form; the dune band is half as tall.
- On a phone a closed « Ce qui est inclus » shows its first three items (`::details-content`; browsers without it keep the list folded). The language offer docks under the navbar (top 64–110), not above the bottom bar.
- « détail des étapes » stays under the finger when tapped.
- The workbench image's `sizes` serves the 1000w file on desktop. Section-level 44/56/64 px `.btn` overrides are gone; a few `.btn` styled as text links keep 44–48 px boxes on purpose. Footer WorkspaceHQ label « WorkspaceHQ, notre outil (EN) », plain text in Arabic. The Arabic h1 sits on two lines from 1100 px.
- `build-lang.mjs` adds `?lang=` to links to multilingual pages named by file (`/en/` gets `../hub/monde.html?lang=en`).

**The guide (`/tarifs/`).** The FAQ's price answer is its own (`tarifs.faq2a`, no « section Tarifs », still links to `../#apercu`). The hero and closing calls go to `../#contact` with `data-apercu`, and an Aperçu button on the guide carries the request to the home form, prefilled. The menu's Tarifs link goes to `../#pricing`. The sticky jump row has no end fade from 720 px and gets a full-width backing only once stuck (`.stuck`, an IntersectionObserver). Section 03 is « Un projet, trois marchés » (`mk.h`). From 1100 px the callout and the conversion note sit side by side; the h1 is balanced; DA follows the figure after a thin space.

**The sheets (`/scene/`).** The client card is no longer sticky (it covered the phone mockups). The intro is shorter (smaller h1, a two-line `ui.lead`). Scene `.btn` text is 16 px. Each client sheet links to its case on the Studio (« Dossier au Studio », `../hub/#case-<slug>`), AlmaFlow to its brand book too.

**404.** The numeral is at most 120 px; under the buttons, links to the Librairie and the world page, written from the site root, the head script adding the repository subpath where there is one.

**The Studio (`/hub/`).**
- « Recevoir mon devis » and the console's A key open WhatsApp (`pricing.waMsg`) with the receipt as it stands: type and size, one line per receipt row, pace, the DA total (≈ € and $), the weeks, in the page language; `#contact` stays the no-script href. After the visitor's first change, the contact section's WhatsApp link and mailto (`pricing.mailSubj`) carry the same text.
- In-page links measure again after `scrollend` (1.2 s fallback) and correct by up to two jumps when more than 24 px off; main sections have `scroll-margin-top: calc(96px - var(--sec-y))`, so a section lands on its heading block under the bar.
- From 1024 px the hero type is capped at `(100svh - 74px) * .11` and the stage at the screen height: lead and both buttons are above the fold from 1024x768 to 1920x1080 in the three languages. `.st-h2` and the mega headings run at line-height 1.
- The hero lead (`hero.sub`) names sites, applications, automations and identities made by the same hands, and the Aperçu. `services.lead` says the work is yours once paid in full (code, design files, content); `contact.lead` says the Aperçu is ready five working days after your content arrives.
- On phones: the carte's tiers, lines and market line fold into « Détails et formules » (closed under 700 px); door 03 is a compact row and doors 01 and 02 pictures are capped at 40svh; the founder block keeps the plate, heading, name, role, bio, the two team cards and the links (the quote and the motto are not drawn; the night desk, the modes, the coffee break and the polaroids left the Studio for the world's diary on 2026-11-24, Q-08, and show there at every width); cases 2 to 5 fold to their bar under 600 px with « Ouvrir le dossier » (`case.unfold`), and a `#case-…` link opens its case first; the « Humeur du jour » card (and the intro replay button with it) is hidden under 720 px; the LCD total is visually hidden but still announced.
- The carte's sources sit in a closed « Sources · 11 » (`carte.srcSum`); a source number opens it first. The design tiers are « Maquette · landing / site 5 écrans / app 10 écrans », and the card's first line is « Design seul · le site codé : dès 90 000 DA » from `PRICE_MODEL.vitrine`. `carte.k` has no section number.
- The phone menu opens on « ← Accueil » (`nav.accueil`, `../`); its marks are section seals from the JP subset (技 見 証 価 人 問 道), the world links 夜 書 速; the links scroll inside the sheet while the language switch, Aperçu and WhatsApp stay pinned at its foot. The menu CSS is shared, so monde and fabrique do the same.
- From 1024 px the five process steps sit in one row beside the card; the FAQ starts on the page's left edge.
- Case headers no longer draw « Livrables débloqués n/9 ». The WorkspaceHQ ticket is a plain link beside Glaive (`proof.whq`); its arcade font no longer loads on the Studio. « Fiche projet → » (`case.sheet`) links the four client cases to their sheet on `/scene/` (Nomara since wave 3, 2026-11-24).
- The `#tech` ranking mock carries an « exemple » tag, and its stat says « 3 réglages sur chaque site : une structure claire, la vitesse, le SEO de base » (no « 1re page » promise).
- 44 px targets on every visible tappable element at 390; `aria-hidden` duplicates take no pointer. Any `.st-rv` block, and every part of the doors' street, shows at once on keyboard focus. Arabic services bars are translated and the English motto is hidden on `/ar/`.
- The carte's packaging label uses the system Arabic face outside `/ar/` (the four IBM Plex Sans Arabic files no longer load on the French page).

**The world, la fabrique and the books.**
- monde: the header button is « Le Studio » (`./`); the MERCURY film is a press-to-play reel tile with no native controls (the hub reel handler; with a mouse and motion it also plays on hover); the Lab shows 12 pieces, then « Voir les 35 pièces » (`lab.more`, a closed `<details>`; 36 until 2026-11-24, when the Marvel-logo piece A01 left, Q-05: its file is deleted, its alt text stays as `lab.pieces.23` so the others keep their numbers; the second list was re-ordered, each piece by two places at most, and its column ends now differ by about 105 px at 1440 and 145 to 175 px at three columns), four columns from 1200 px, in an order measured for even column ends (measure again before changing the list); its menu opens on « ← Accueil ».
- la fabrique: the reel is a full-width fifth row of `.st-scenes__grid` under the four scenes (four clips across from 1100 px); scene 02's cards are tagged FR / EN / AR; its title is `fab.title` « Comment on fabrique : quatre scènes. »; its menu opens on « ← Accueil ».
- WorkspaceHQ: the hero shows a still of the booted console (`workspacehq/console-still*.webp`); the players are inert under their PRESS PLAY card; INSERT COIN fits a phone; the pressed MOTION OFF is a gold outline; below 1100 px the section links are a strip under the bar; the strip reads « GET YOUR FREE PREVIEW » to `../en/#apercu`.
- The brand books: AlmaFlow and tr4veler end on a closing band (« Le même livre pour votre marque. », the free Aperçu, « Demander mon Aperçu gratuit → »); Numidea's waits for the owner. Numidea no longer says « Paid so far ». AlmaFlow's version D sits on a night veil. Under 560 px feed grids, landscape posts and AlmaFlow's photographs are rows that slide sideways; under 640 px the floating Plates/Sections chip shows its number only. tr4veler's breadcrumb and back links go to the world page.
- The bible: the kit's rules are in a closed `<details>` at every width; WhatsApp beside the mailto; the Librairie in the closing links and the footer; feed posts and stories held to about 300 px from 980 px (the 3x4 grid unchanged).

## Wave 3: the work (2026-11-24)

- **Four live sheets, then the other finished work.** /scene/ carries the four
  delivered client sites (Bordj Steel, Alliance Travel, AlmaFlowClim, Nomara
  Voyages, status `live`), then one heading over the rest (`UI.group`,
  « Autres projets terminés ») in this order: the industrial directory
  (`finished`, chip « Projet terminé »: a finished project under the site's
  own name, not counted among the delivered sites), the Glaive demo
  (`concept`), WorkspaceHQ (`product`) and the studio's own site (`own`,
  chip « Notre propre site »). A new status needs its three strings in each
  language of `UI` (`status`, `gain`, `ctxL`) and a chip rule in
  `scene/style.css` (`finished` wears the live teal, `own` the product's ink).
- **The home's grid stays a lead row and three, client sites only.** The
  other finished work is one muted line each in `.work-foot`, under the
  clients: Glaive, the directory (`work.annuaire`, its link `data-client`
  like Glaive's, so check 5 and `scripts/shots.mjs` pair it; `line: true`
  there means no preview file), and this site (`work.own`, its sheet only).
- **The studio's own site is captured from this repository**
  (`scripts/work-capture.mjs numidea`, lib/serve.mjs), never from the live
  host: the home and the price guide in the night look, the Studio in its
  cream day, the Librairie. Its link is `../` (relative, like WorkspaceHQ's):
  the sheet's browser bar shows the published host.
- **The Studio's cases are six**: the four delivered clients, then the
  founder's two. Nomara's (`hub/src/cases/nomara.html`, `hub/css/case-nomara.css`,
  prefix `cn-`) is built from the site alone: its pictures are the sheet's
  captures (`../assets/work/nomara/`, not copies), no client price, the
  site's light-ink logo on the bar's teal. Its faces are the Studio's, with
  Space Mono (the client's own mono) as its lazy face; Changa and Readex Pro
  are named on its palette tile. The second « Terminé aussi » line under
  « Aussi, faits maison » carries the directory.
  Integration fixes (2026-11-24, vbugs, audit and sweep): the services take
  two columns at every width (they fill the cell above the palette), and on a
  tablet (600 to 1199px) the trips and the Istanbul page do too, because one
  cell held two of the five destinations. The services sit on the deeper teal
  `--cn-teal-2` with a gold label (5.6:1). The teal swatch's code sits on a
  night chip, since no ink reaches 4.5:1 on `#1F8A7A`. Unseen scope lines are
  mint, not half opacity, as on Alliance. The site tile's scrim holds at .94
  to 55% of its width, under the labels.
- **Alliance Travel's address is `https://alliancetravel.app/`** (its own
  domain), everywhere, its capture source included.

## Wave 3: the founder, the services and AlmaFlow's book (2026-11-24)

- **The founder card lists deliveries, not job titles** (drafted,
  reversible). Under « En ligne aujourd'hui » (`founder.recent`) each line is
  a site live today, linked to its sheet: the name, what it is in its sheet's
  own scope words (`fd.*`), and a date only where the site already gives one
  (the CV periods `fx3.when`, `fx4.when`; no other date is on record). The four
  clients, dated first, then the directory, whose line says « projet
  terminé » like its sheet. A new delivery joins the list only with a sheet;
  a date only with a source.
- **The home's founder block carries no CV download and no link to the
  character bible**: both stay on the Studio (`hub/src/page.html`). The career
  panel stays; its two client names link to their sheets, so the open panel
  keeps a focusable link (keys.mjs `cvPanel`).
- **No photograph, no rig on the home.** The night plate is the founder's
  face and holds still; the animated Yasser (the rig) is another drawing and
  stays on the Studio, under its own motion rule. On a phone the plate is not
  shown (unchanged: its weight).
- **The services say what the visitor gets, with no figure**: `svc.lead`
  (what you get, one contact from the first message to launch) and
  `f1.promise` (« Un site qui transforme la visite en message. ») replace the
  count of services and « Le choix évident. » (drafted, reversible). The tool
  tags (React, Next.js, Tailwind, Python, Playwright…) and the other tag rows
  left the five home cards with their CSS and keys (`tag.*`); the tools stay
  on the project sheets (/scene/). Any new tool line belongs on a sheet, not
  on the home's services.
- **AlmaFlow's book shows no phone number and no email** (owner: "leave them
  empty"). The three mock-ups that had them baked in (`m-cards`, `m-van`,
  `m-hanger`, both sizes, in `hub/img/clients/almaflow/`) were retouched from
  their `.full.webp`: the card's back is plain night, the van's side has no
  number, the door hanger's white band has neither number nor phone icon;
  the rest of each picture is untouched, re-encoded at the photo setting
  (q78, effort 6), the thumbs resized from the retouched full. The two social
  posts' buttons read « Rendez-vous » and « Devis » alone (the sample number
  and its `.tel` rule are gone), and the captions say the contact details are
  left empty. The masters (HUB_STUDIO_DIR) still carry the number: retouch
  them the same way before `build-hub-img.mjs` runs again.

## Legacy theme: /classique/ (owner, 2026-11-28)

The owner asked for « a button at the very top called LEGACY THEME, so clients who do not want my identity see the default
page, clean and professional ». The main pages (home, price guide, case pages, in the three languages) open with a 28 px
band (`.idbar`) holding one link, labelled « LEGACY THEME » in every language (the owner's name for it; its accessible
name is translated, `identity.legacyAria`). It leads to `classique/`: the same pages as they were live at 9c3f0d6
(2026-11-26), navy and brass (Arcanum) or paper and brass (Daylight), headings in Cinzel and the swash in Cinzel
Decorative. That is the one place Cinzel stays outside the Lanterne, by the owner's explicit choice. The choice is
remembered (`numidea-identity` = `classique`, stored by classique/'s head script from `?identity=classique`); while it
is stored, every main page sends the visitor to its twin before the first paint. classique/'s own band, « Identité
Numidea », goes back with `?identity=numidea`, which clears it. The light/dark toggle keeps meaning light or dark
inside either identity (same `numidea-theme` key).

classique/ is frozen: `scripts/freeze-classique.mjs` wrote it once from git and nothing rebuilds it. It is never
edited except for the band, the two Lanterne strings (`nav.librairie`, `work.own`), today's Google tag and consent
card (shared `assets/carry.js`) and the cache stamp. Everything it shares with the main site by path (fonts,
captures, client logos, scene/app.js…) is held to its frozen bytes by check.mjs 8i (`scripts/classique-manifest.json`):
change one of those files and freeze the 9c3f0d6 copy into classique/ instead. The pages are noindex, follow, with a
canonical to the main page, no hreflang and no structured data, and are not in the sitemap.

The rule: the band is the first focusable thing after the skip link on every main page and on every classique page,
it never moves into a menu, and it carries no art or character. It is 28 px on a desktop and 45 px on a phone or a
touch screen (`(max-width:680px),(pointer:coarse)`), so its link is a 44 px tap target; its label uses the type scale
(`--fs-micro`) and its hover lives under `@media (hover:hover)` (design-check). The navbar offset reads `--idbar-h`,
never a literal.

## Yasser alive: the portrait in the game menu (2026-11-28)

- The Studio's game menu has a portrait in its speech box. Each card has its own face and hand (`data-face`, `data-hand` in `hub/src/page.html`):

  | Card | Face | Hand |
  |---|---|---|
  | Tarifs | focus | pen |
  | Contact | grin | phone |
  | Travaux | smirk | fist |
  | L'Aperçu | scheming | point |
  | La Lanterne | laugh | open palm |
  | La Bible | tender | pen (since the 2026-11-28 review round) |

- The art is cut from the owner's own expression and hand sheets (the v2 head-and-shoulders set, which keeps the hood, glasses, locs and red hairsticks; the hands sheet without construction circles). It lives in `assets/kit/art/yasser/face/` and `assets/kit/art/yasser/hand/`, and Kūro's startled frame is `assets/kit/art/kuro/react/shook.webp`. The other frames wait in `<template id="menuFaces">` and load after the page has loaded.
- Motion (`assets/menu/menu.js`, "life"; `assets/menu/menu.css`):
  - On a pick, the face swaps with a pop, the hand comes up, the frame bobs three times while the line is read, and Kūro's card hops. Each plays once.
  - Idle beats: after 9 to 14 s without input, he glances aside or gets tired, then comes back. At most three a visit, never while the menu is off screen or the tab is hidden.
  - Rushing through four cards in 1.6 s startles him, and Kūro with him, for one second.
  - Reduced motion: the faces and hands still follow the card as still frames; nothing moves and no idle beat plays.
- Not yet: a real blink and mouth frames. No matching set has a calm closed-eye head or mouth shapes on the same head.
- The rule for a living Yasser: he is drawn art only, cut from the owner's own sheets, never a photo. Every motion
  answers something (a pick, a rush, a long rest) and plays once; nothing of his loops forever (no `infinite`). Motion
  is transform and opacity only, in a fixed box, so it never shifts layout. Idle beats are bounded (three a visit) and
  only run while he is on screen and the tab is visible. Reduced motion keeps the expressions as still frames. A new
  face or hand is registered on the neutral head (offset at most 7 px) so a swap never jumps, and joins the template
  that loads after the page, never the first paint.

### The large Yasser (2026-11-28, review round)

- The menu's centre figure is the rig's half-length drawing (`hub/bible/art/rig-y-*`, the owner's expression set the intro
  band also plays), not the still full-length drawing. `assets/menu/menu.js` ("big") swaps its frames: on a pick he talks
  (four mouth frames, 520 ms), holds the card's expression (`data-rig`: Tarifs glasses, Contact smirk, Travaux laugh,
  L'Aperçu glance-r, La Lanterne up, La Bible half), then settles on the base frame after about 3 s.
- At rest he blinks every 2.2 to 5.5 s (a 120 ms frame, sometimes twice) and has an idle beat (glance, sip, glance-r,
  yawn, glasses, half, up) after 3.5 to 6.5 s without input, 24 at most a visit. He breathes (3 px) on every layout.
- This amends the rule above for him: blinking is the one open-ended beat a living character needs (a JS frame swap,
  not a CSS loop). It runs only while the menu is on screen and the tab is visible (the IntersectionObserver,
  `visibilitychange`) and stops under reduced motion. The breath stays finite: three breaths at rest, and three more
  (`.breathe`) with each pick and each idle beat, so there is still no `infinite` animation (audit.mjs counts them).
- A frame is shown only once its file has loaded, so a swap never paints a blank; all frames join `#menuFaces` and load
  when the menu comes to rest after the page's load.
