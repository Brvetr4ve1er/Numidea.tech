/**
 * Routing Middleware (Vercel), for one address only: /scene/ with ?lang=en or ?lang=ar.
 *
 * The portfolio sheet keeps one address per language, /scene/?lang=en and ?lang=ar (its hreflang links, the
 * sitemap, the canonical and every link to it name them). The static host can only send one file for a folder,
 * whatever the query, so until 2026-12-07 every language got the French scene/index.html and a script translated
 * it after load: a share preview, a crawler or a reader with scripts off read French (live QA review, finding 3).
 * scripts/build-scene.mjs now also writes scene/en.html and scene/ar.html, already in their language; this serves
 * them at the same address, without a redirect, so the visitor's URL, query and #anchor stay exactly as they were.
 * A vercel.json rewrite can't do it: the folder's index.html exists, and files answer before rewrites.
 * No dependency (the project installs none at deploy): x-middleware-rewrite is what @vercel/functions' rewrite() sets.
 * Netlify does the same with a forced 200 rule (netlify.toml); the GitHub Pages mirror keeps the scripted switch.
 */
export const config = { matcher: ['/scene/', '/scene/index.html'] };

export default function middleware(request) {
  const url = new URL(request.url);
  const lang = (url.searchParams.get('lang') || '').toLowerCase();
  if (lang !== 'en' && lang !== 'ar') return;   // French, or no choice: the folder's own index.html
  const to = new URL(`/scene/${lang}.html${url.search}`, url);
  return new Response(null, { headers: { 'x-middleware-rewrite': to.href } });
}
