/* Internal art bible. The game supplies its own assets and every localized line. */
function renderCourseBoard(data) {
  const {
    follow,
    leads,
    cutTitles,
    moveTip,
    lines,
    requests,
    claims,
    endings,
    challenge,
    story,
    witnesses,
    docs,
    radio,
    badges,
    titles,
    stageNames,
    gameTitles,
    fields,
    paths,
    caseTitles,
    links,
    rules,
    dispatch,
    pet,
    t,
    esc,
    preview,
    setup,
  } = data;
  setup();
  const root = document.querySelector("main");
  root.className = "board";
  const locales = ["en", "fr", "ar"];
  let mode = "all";
  const tri = (x) =>
    '<div class="tri">' +
    locales
      .map(
        (l, i) =>
          '<div class="copy ' +
          l +
          '" lang="' +
          l +
          '" dir="' +
          (i === 2 ? "rtl" : "ltr") +
          '"><small>' +
          l.toUpperCase() +
          "</small><div>" +
          esc(x.split("|")[i]) +
          "</div></div>",
      )
      .join("") +
    "</div>";
  const spread = (id, title, body) =>
    '<section id="' +
    id +
    '"><small>NUMEDIA LABS &nbsp; / &nbsp; ' +
    id.toUpperCase() +
    "</small><h2>" +
    title +
    "</h2>" +
    body +
    "</section>";
  const strip = ["Workshop / 11:00", "Van 6 / 11:08", "Close of shift / 17:30"];
  const art = [
    "Keep the counter in shadow. A ledger, handset and open shutter establish the shop before any text asks the player to take responsibility.",
    "Move outside when the decision has a cost. Keep the van at center on phones. The paperwork remains readable in the foreground.",
    "Use low sun for the second case. The desk stays familiar while the math changes. No evidence is baked into an illustration.",
  ];
  const beats = [
    "Adopt and name a companion. The chosen specialization changes gear. No scores for entry.",
    "Inspect A–J and interview each witness using the open exhibit. Incorrect evidence opens a different reply. Pin A, C, F. Require all ten reads, three follow-ups and the four supported links.",
    "Sync the scanner and camera. Splice message, R28, manual flag, label, loading and exit. Reject the scheduled credit and the unrelated van. Find the last relay tick whose arrival strictly precedes the gate.",
    "Route originals and isolate copies. Allocate costs to both outcomes. Optimise one salvage trip under independent weight and fee limits.",
    "Commit a radio instruction. Wrong branches offer a rewind. The successful outcome requires an alternative scenario, cause, new rule, four pairs and a cited memo. Reveal the later failure only after submission.",
    "Reconstruct a redacted gross credit and two balances. Possible releases are 503, 530, both or neither. Wrong submissions keep the same batch and notes.",
    "Award once per stage. Local skills are self-reported. Export a static card or print. The hosted snapshot includes alias, pet, path and count only.",
  ];
  const stage = (i) =>
    "<article><small>0" +
    i +
    " / " +
    titles[i].split("|")[0] +
    "</small><p>" +
    beats[i] +
    "</p>" +
    (story[i]
      ? [0, 2]
          .map((k) => "<b>" + story[i][k] + "</b>" + tri(story[i][k + 1]))
          .join("")
      : "") +
    "</article>";
  const ref = (link, label, why) =>
    '<article><h3><a target="_blank" rel="noreferrer" href="' +
    link +
    '">' +
    label +
    " ↗</a></h3><p>" +
    why +
    "</p></article>";
  const plate = (n) => '<div class="plate bg' + n + '"></div>';
  const gallery = strip
    .map(
      (x, i) =>
        plate(i) + "<article><h3>" + x + "</h3><p>" + art[i] + "</p></article>",
    )
    .join("");
  const cast =
    '<div class="frames">' +
    ["Read", "Glance", "Adjust", "Paw up", "Reach", "Pin"]
      .map(
        (x, i) =>
          '<figure><div class="duo" style="background-position:' +
          (i % 3) * 50 +
          "% " +
          Math.floor(i / 3) * 100 +
          '%"></div><figcaption>0' +
          (i + 1) +
          " / " +
          x +
          "</figcaption></figure>",
      )
      .join("") +
    "</div>";
  const witness = (w) =>
    "<article><h3>" +
    w[0].split("|")[0] +
    " / " +
    String.fromCharCode(65 + w[4]) +
    "</h3>" +
    ["Player", "Exhibit matches", "Wrong exhibit"]
      .map((x, j) => "<b>" + x + "</b>" + tri(w[j + 1]))
      .join("") +
    "</article>";
  const readouts = locales
    .map(
      (l) =>
        '<div class="copy ' +
        l +
        '" lang="' +
        l +
        '" dir="' +
        (l === "ar" ? "rtl" : "ltr") +
        '">' +
        titles
          .slice(0, 6)
          .map(
            (x, i) =>
              "<details><summary>" +
              tFor(x, l) +
              "</summary><div inert>" +
              (i === 2 || i === 3
                ? stageNames[i - 2]
                    .map(
                      (title, k) =>
                        "<h3>" +
                        tFor(gameTitles[i - 2], l) +
                        " / " +
                        tFor(title, l) +
                        "</h3>" +
                        preview(i, l, k),
                    )
                    .join("")
                : preview(i, l)) +
              "</div></details>",
          )
          .join("") +
        "</div>",
    )
    .join("");
  function tFor(x, l) {
    return x.split("|")[locales.indexOf(l)];
  }
  preview(0, "en");
  const gear = paths
    .map((p, i) =>
      pet({
        path: i,
        step: i === 0 ? 2 : i === 1 ? 4 : 5,
        pet: p.split("|")[0],
      }),
    )
    .join("");
  root.innerHTML = `<header><strong>THE LANTERN / COURSE 01 &nbsp; • &nbsp; ART & STORY DEPARTMENT</strong><button id="print">Print board</button></header>
 <div class="plate bg0"><div><strong>FIELD FILE 417 / INTERNAL • SPOILERS</strong><h1>The Missing 48,000 DA</h1></div></div>
 <nav>${["look", "cast", "script", "desk", "call", "interviews", "files", "audit", "sources"].map((n) => '<a href="#' + n + '">' + n.toUpperCase() + "</a>").join("")}</nav>
 <div class="row" id="filter">${["all", ...locales].map((x) => '<button data-lang="' + x + '">' + x.toUpperCase() + "</button>").join("")} <small>Dialogue & case copy</small></div>
 ${spread(
   "look",
   "01 / A shop at the wrong end of a payment",
   `<p>It takes a minute to mark a parcel paid and an afternoon to undo it. Frame the player between a noisy shop and a quiet ledger. Let the orange grow warmer as the cost of being wrong becomes clearer.</p>
 <div class="chips">${["#302119", "#933514", "#c5ad8f", "#f9edda", "#fff6e6"].map((c) => '<div style="border-top:42px solid ' + c + '">' + c + "</div>").join("")}</div>
 <p>Georgia headlines, Arial reading text and monospaced folios. Keep amounts in isolated left-to-right runs. Always show a text cue with color. The Algerian streetscape is imagined.</p>
 ${gallery}<a download="bordj.webp" href="bordj.webp">↓ Environment sheet · 1536 × 1024 WebP</a>`,
 )}
 ${spread(
   "cast",
   "02 / The receipt beat",
   `<p>Reference · Yasser-Numedia-Full.mp4, 00:03. Keep the tied locs, warm skin, thin glasses, collar headphones and cream work coat. Kūro checks the paper before the humans agree. The learner’s pixel companion has a separate role.</p>
 ${cast}<div class="scene"><div class="duo react"></div><div><button id="replay">Replay flipbook</button><p>Read 01–02 over 1 s. Reply 02–06 over 1.6 s with a held end pose. Reduced motion uses the final drawing.</p></div></div>
 <a download="duo.webp" href="duo.webp">↓ Acting sheet · 1536 × 1024 WebP</a><h3>Pet / gear study</h3><div class="gear">${gear}</div>
 <p>Vector cat · animated blink and tail. Bell at 100 XP, path gear at 200, crown at 400 and sparks at 500. The third badge advances level without a new accessory.</p>
 ${badges.map(([icon, title, desc]) => "<b>" + icon + " " + title.split("|")[0] + "</b>" + tri(desc)).join("")}`,
 )}
 ${spread("script", "03 / Scene order and every exchange", story.map((_, i) => stage(i)).join("") + stage(6))}
 ${spread(
   "call",
   "03B / The second call",
   `<p>14:10 · After the first hold, let the player decide which speaker to question. The clock stays fixed. The player can inspect all four exhibits before responding. No XP is awarded in practice.</p>
 <div class="scene"><div class="duo phone"></div><div><button id="ring">Replay pickup</button><p>0–23% ring • 23–41% lift • 41–88% listen and speak • 88–100% hold. The six drawings play in 2.6 seconds. Reduced motion skips to the last frame.</p></div></div>
 <a href="call.webp" download="call.webp">↓ Phone sheet · 1536 × 1024</a>
 ${lines.map(([who, line]) => "<article><b>" + who + "</b>" + tri(line) + "</article>").join("")}
 <h3>New records</h3>${requests.map(([title, copy], i) => "<article><b>" + "KLMN"[i] + "</b>" + tri(title) + tri(copy) + "</article>").join("")}
 <h3>Three outcomes</h3>${claims.map((claim, i) => "<article>" + tri(claim) + tri(endings[i]) + "</article>").join("")}
 <h3>Counterfactual</h3>${tri(challenge)}
 <p>Statement L proves postings. Register N links each reference to an order. K and M cannot replace either record. Subtract only live 417 credits from 36,000. To remove the larger transfer, rebuild from 36,000 using the smaller one only if it remains valid for 417. With 22,000 and 14,000, a cancelled 14,000 leaves 14,000 due in reality and 36,000 in the alternative.</p>
 <p>Do not infer intent. Samir’s 14:06 observation can be accurate even when the 14:09 correction changes the decision. The new references, registry rules and clock are fictional simulation data.</p>`,
 )}
 ${spread(
   "desk",
   "04 / Evidence desk & acting",
   `<p>Four questions share ten movable cards. A thread assigns the current pair to the highlighted question. Move swaps positions without changing identity. A file dropped on a witness triggers the same interview as a tap. The follow-up records the testimony.</p>
 ${tri(moveTip)}${leads.map((l, i) => "<article><b>0" + (i + 1) + " · " + links[i].slice(1).join(" / ") + "</b>" + tri(l) + "</article>").join("")}
 <h3>Witness performance</h3>
 ${witnesses.map(([who], i) => '<article><div class="caststrip">' + [0, 1, 2, 3].map((k) => '<div class="face f' + i + '" style="background-position-x:' + (k * 100) / 3 + '%"></div>').join("") + "</div><h3>" + who.split("|")[0] + "</h3>" + tri(follow[i][0]) + tri(follow[i][1]) + "</article>").join("")}
 <a href="cast.webp" download="cast.webp">↓ Witness atlas · 12 drawings</a>
 <h3>Consequence edit</h3><p>Begin with the street. Cut at 24% to a detail and ease into a hold. Captions remain until dismissed. Reduced motion reveals the final frame immediately.</p>
 <div class="shots">${cutTitles.map((label, i) => '<article><div class="still shot' + i + '"></div><b>' + label.split("|")[0] + "</b>" + tri(i < 3 ? radio[i] : endings[i - 3]) + "</article>").join("")}</div>
 <a href="cuts.webp" download="cuts.webp">↓ Outcome sheet · six shots</a>`,
 )}
 ${spread("interviews", "04B / Witnesses and consequences", witnesses.map(witness).join("") + radio.map((x, i) => "<article><b>" + ["Release", "Hold", "Return"][i] + "</b>" + tri(x) + "</article>").join(""))}
 ${spread("files", "05 / Evidence locker", docs.map(([title, body], i) => "<article><b>" + String.fromCharCode(65 + i) + " / " + title.split("|")[0] + "</b>" + tri(body) + "</article>").join("") + "<h3>Cross-examination</h3>" + links.map(([q, ...keys]) => "<article><b>" + keys.join(" or ") + "</b>" + tri(q) + "</article>").join("") + "<h3>In-game copy / sample batch</h3><p>Expand a stage for its field labels, choices and instructions. These are read-only previews.</p>" + readouts)}
 ${spread(
   "audit",
   "06 / Red-team the case",
   `<article><h3>Control arithmetic</h3><p>417 owes 12 × 4,000 − 12,000 = 36,000 DA. 471 owes 9 × 4,000 − 36,000 = 0. Van loading at 10:02 minus 18 minutes gives 09:44. A return costs 900 + 600 = 1,500. A free collection after a 600 hold charge would tie it. Delivery exposure is 12 × 2,100 + 900 − 12,000 = 14,100.</p>
 <p>Batch control · cancel 02 with 03. Recover 04 by adding both fees back to the bank deposit and subtracting 01. Only the old 503 deposit enters retained cash outside this batch. Never deduct a merchant fee from customer credit.</p></article>
 <article><h3>V5 / Worked rounds</h3>
 <p>For a 09:53 crossing and a four-minute relay delay, 09:48 reaches the gate at 09:52. Even 09:49 must wait for the 09:51 relay and arrives two minutes late. The replay cannot change the original 11:00 case.</p>
 <p>File A11 with 417, R28 with 471 and C14 with 412. Quarantine R82, the manual status and the R28 copy. Outbound applies twice across the two models, once each. Return freight only applies on return. Consumed stock and retained deposit only apply on delivery.</p>
 <p>The depot drill is independent. At 5 kg and 800 DA, A alone saves 6,100 DA. C + E saves 5,660 DA for the same three units. Check every legal subset before accepting a load. All dispatch and depot constraints are invented for play.</p></article>
 <article><h3>Corrections since the first build</h3><p>Removed the hint that named the three documents. Moved the failure reveal behind submission. Stopped rolling new figures on a wrong answer. Accepted G as well as D for van identity. Separated the v2 assessment from old badge claims. Embedded the image sheets in both offline builds.</p></article>
 <article><h3>Still open</h3><p>Human pilot required. Observe a novice and an experienced operator independently in each language. Record the first unsupported assumption and time to correct it. If players pass by guessing, ask them to reconstruct a fresh batch aloud. If they fail on wording, repair the prompt before increasing difficulty. Only references and structured responses are scored. No automated assessment of prose or verified identity.</p></article>`,
 )}
 ${spread(
   "sources",
   "07 / Research and limits",
   ref(
     "https://www.poste.dz/uploads/print/presentation_bi_kouli_aman_2024_fr.pdf#page=16",
     "Algérie Poste · Bi Kouli Aman",
     "Local context for checking digital transactions. This simulation uses no actual banking interface. Its times, holds, charges and references are invented.",
   ) +
     ref(
       "https://docs.stripe.com/reports/payout-reconciliation",
       "Stripe · Payout reconciliation",
       "Reference for matching a payout to a batch and distinguishing gross, fee and net. No assumption that this processor operates the fictional shop.",
     ) +
     ref(
       "https://ies.ed.gov/ncee/wwc/Docs/PracticeGuide/20072004.pdf#page=40",
       "IES · Organizing Instruction and Study, recommendation 7",
       "Supports asking for causal explanations. The witness questions, counterfactual and final memo implement that idea. The guide does not validate this game or its badge thresholds.",
     ) +
     "<p>Art provenance · newly generated backgrounds and six drawings guided by the approved Numedia video. Ink palette and shot timing are creative decisions. Typography uses system fonts. There is no recorded dialogue or audio track.</p>",
 )}
 `;
  document.querySelector("#filter").onclick = (e) => {
    if (!e.target.dataset.lang) return;
    mode = e.target.dataset.lang;
    root
      .querySelectorAll(".copy")
      .forEach(
        (el) => (el.hidden = mode !== "all" && !el.classList.contains(mode)),
      );
    root
      .querySelectorAll("[data-lang]")
      .forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === mode));
  };
  document.querySelector("[data-lang=all]").click();
  document.querySelector("#ring").onclick = () => {
    const el = root.querySelector(".phone");
    el.replaceWith(el.cloneNode());
  };
  document.querySelector("#replay").onclick = () => {
    const el = root.querySelector(".react");
    el.replaceWith(el.cloneNode());
  };
  document.querySelector("#print").onclick = () => window.print();
}
