# Claude handoff · Homepage #services

**Owner request** — Build the interactive service picker in the homepage’s existing `#services` section. Use this working English prototype as the interaction reference. Open `Numidea-Services-Workbench.html` with its adjacent `assets/` folder. Select each service to replay the handoff. The HTML contains the service data, CSS and canvas renderer. The ten `kuro-*.webp` skins share their suffix with the service IDs and matching `art-*.webp` files.

## Where to integrate

Start on the current landing page branch. Locate `.svc-grid` within `#services` in `index.html`, `en/index.html` and `ar/index.html`. Check the current locale generation workflow before editing. Preserve the `#apercu` signature offer, preview terms, section anchors, existing routes and translation keys. Scope styles and script to the picker. Keep the site’s navigation, contact flow and page shell. Use localized content for FR, EN and RTL Arabic. Review the ten prototype offers against the current catalog, check examples, prices and CTA destinations before publishing.

## Interaction and art direction

- Service selection brings in a solid, visibly layered board with copper traces, contact pads, chips and a cut-through portal. Kūro pushes the card into place, then appears in that service’s skin.
- Retain distinct silhouettes, geometry and color for every service. Objects should continuously emerge **from the opening**, crossing its edge and gaining depth as they rise. Keep the projection connected to the service. The prototype uses repeated outline glyphs. Refine with dimensional objects such as browser panes for web, parcels for commerce and relay nodes for automation.
- Preserve the mapping in `portalDesigns`. The ten IDs are web, brand, commerce, graphic, automation, market, analytics, strategy, knowledge and ai. Keep each skin paired with its board through rapid switches.
- Keep the selected offer, scope, example and action readable. On narrow screens place details under the selected row. Preserve `#services` navigation when adapting the standalone demo’s hash handling.
- Support keyboard selection, visible focus, pause/resume, reduced motion and offscreen suspension. Keep service content usable if canvas is unavailable.

## Before review

Exercise all ten offers, links, repeated switches, keyboard navigation, reduced motion and mobile accordion placement. Check 320, 390, 768 and 1440 px across FR, EN and AR. Verify the card, projections, paw and skin are fully visible. The prototype passed isolated rendering and state tests. Browser layout and device checks are still pending. Return a preview PR with desktop and mobile captures for review.

The 26 embedded assets were extracted losslessly. Re-embedding them reproduced the source HTML byte for byte. Original SHA-256 `1dc58af1529a9ef942a42ead074fd0ce9cd0f7a8e93fc485d3f16e4ec194291d`.
