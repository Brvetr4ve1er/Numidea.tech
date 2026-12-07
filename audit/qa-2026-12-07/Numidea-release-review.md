# Numidea Labs | Before the next visual release

**Live review · 7 December 2026**. The homepage’s illustrated portrait and offer are distinctive. The weakest parts are the handoffs: pages work in isolation, but the information or language a visitor chose does not always follow them. This is a deployed frontend review, not an attribution of how the code was written, a repository review or a security audit. No messages, orders or payments were submitted.

## 1. High: English and Arabic buyers land at a French counter

From the English banking course, click “Put the call in the bag”; repeat from the Arabic course in a clean context. Both land at `/comptoir/?add=appel&from=banque`. The basket correctly contains one 3,000 DA call; the counter sets French and left-to-right. The English workshop HTML also contains 12 counter links, none carrying a `lang` parameter.[4][5][6]

**Smallest fix:** use one counter-link builder that carries `lang`, `add` and `from`. The destination already supports this: I opened `?lang=en&add=appel&from=banque` and got “The Counter”; `lang=ar` gave Arabic and RTL. Do not infer billing currency or country from language if a visitor has explicitly selected them. Verify item, quantity, language and script direction on arrival and reload. No checkout rewrite is required.[7]

## 2. Medium: a showpiece bypasses the real pricing controls

On the English home page, show EUR, then open “Open the contract.” The first commercial tier switches to approximately €590–1,100. The artwork says “Invoice” with a fixed example number and “from 90,000 DZD”; the expanded control still reads “Open the contract.” This is not evidence of a bad exchange rate: it is an unlabeled difference between the document, the control and the rest of the page.[1]

**Fix:** label it “See free Preview terms” and the document “Free Preview terms” or “Sample estimate.” Use the same price formatter as pricing; if the studio intentionally contracts in dinars, show “Base price: 90,000 DZD” alongside the converted figure. Keep totals as real text and let only the blank paper move. Check FR/EN/AR × DZD/EUR/USD. Respect `aria-expanded` and choose a neutral label or change it to “Hide terms” when open.

## 3. Medium: a shared link does not have the same language as the page

Load `/scene/?lang=en#alliance` normally and the heading becomes “Our work, piece by piece.” The Open Graph title remains French. With JavaScript disabled the delivered heading and `html.lang` are French as well. Also, the English and Arabic banking pages ship some mission-select option strings in French before scripts replace them; both localized menus were correct after scripts ran. Platform-specific social card renders were not tested.[3][4][5]

**Fix:** generate the heading, language, direction, title, share tags and interactive options from the same locale at build time or on the server. Preserve existing links, queries and anchors when changing implementation. Assert this against the HTTP response itself; a screenshot after JavaScript has run masks the problem.

## 4. Medium: mobile settings have higher priority than the offer

At 390 × 844, “Legacy Theme” occupies the top 45 CSS pixels, “Also in” occupies the next 45, and the header below already has an EN selector and Menu. The main free Preview action is legible and on screen. The issue is competition, not a hidden button.[1] See `home-mobile.png`.

**Fix:** move Legacy Theme under appearance in the menu, consolidate language selection in the persistent header, and keep the illustrated owner and cat. Keep the alternate language easily accessible and labeled in its own script. Verify at 320 px and at 200% text size, including Arabic. Do not replace the custom portrait with a generic agency hero.

## 5. Performance budget: avoid making the shared character kit mandatory everywhere

In separate cold, mobile-sized Chrome sessions, about 2.3 s after DOMContentLoaded, first-party subresources (not HTML and not third-party traffic) totaled 965,938 bytes on the English home page, 1,150,580 on the Workshop and 761,276 on the banking lesson. Each requested the same three cast assets: `yasser-body.webp` (85,858 transferred bytes), `yasser.webp` (82,552) and `yasser-faces.webp` (59,008), or about 227 KB combined. This is one lab sample per page, not field LCP, an assertion of waste, or a total for the whole site.[1][4][6]

**Fix:** keep the first visible illustration eager. Profile which pose/sheet is actually painted before input; defer the rest until its scene approaches or the visitor opens it. Before adding shaders, compare cold transfers and field LCP on real mobile traffic; verify that an idle page doesn’t keep rendering for a hidden feature. Set page-specific budgets from measured baselines, not from how fast the developer’s desktop feels.

## Don’t break what already works

- The estimate handoff worked: E-commerce + 60 products + Accelerated + EUR produced about €1,800–4,500 excluding tax; the project, urgency and amount appeared in the contact text and, on activation, in the outgoing WhatsApp draft. Checking the raw link **before** clicking would have falsely reported a broken handoff. No external message was sent.[1][8]
- The mobile menu opened via keyboard, kept the next Tab inside, and returned focus to its trigger on Escape in a native Playwright/Chrome check.[1]
- The contact form says “Send my request” but its note correctly explains the mail-app handoff. Improve the button to **Open email draft**, keeping WhatsApp and the copy fallback. Do not show a “sent” state unless the site really sends the message.[1]

## Release rule

Use `check_journeys.py` against staging (set `BASE_URL`) and review `observed.json` for the live baseline. The checks are read-only: the counter selection exists in an isolated browser context; the WhatsApp navigation is cancelled after payload assembly. Extend the suite with the price/document consistency test once the intended DZD/EUR policy is decided. Suggested sequence: (1) counter locale and regression coverage, (2) receipt promises and server-rendered translations, (3) remove duplicated mobile settings, (4) measure, then add one optional shader. No production code was changed.

## Sources

[1] https://www.numedialab.dev/en
[3] https://www.numedialab.dev/scene/?lang=en
[4] https://www.numedialab.dev/en/hub/lanterne/banque.html
[5] https://www.numedialab.dev/ar/hub/lanterne/banque.html
[6] https://www.numedialab.dev/en/hub
[7] https://www.numedialab.dev/comptoir
[8] https://www.numedialab.dev/assets/app.js?v=202612052303
