/* The authors' notes out of a generated page (2026-12-05, thread "navbar for all ages", round two, step 3): the HTML
 * comments of the template (index.html) document the markup for whoever edits it, and the pages written from it
 * (en/, ar/ by build-lang.mjs, the three price guides by build-tarifs.mjs) are never edited by hand. Read on index.html,
 * they cost every visitor of those pages about 11 kB (gzip) of their first load. Kept: the « Generated » line, and
 * html-validate directives (<!-- [html-validate-…] -->: they belong to the page's lint, not its authors), and
 * anything inside <script>, <style>, <textarea> and <pre> (the CSP hashes the inline scripts as they are). */
export const stripNotes = (html) => html.replace(/(<(script|style|textarea|pre)\b[\s\S]*?<\/\2>)|[ \t]*<!--(?! Generated:| *\[html-validate)[\s\S]*?-->[ \t]*(\r?\n)?/g,
  (all, keep, tag, nl) => keep || '');
