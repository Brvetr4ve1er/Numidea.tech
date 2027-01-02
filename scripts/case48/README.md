# Course 01 · investigation production board

From repository root, run `python scripts/case48/build.py`. The default output directory is .tmp/case48. It contains the portable investigation, author board with solutions and the nine preproduction boards. Keep the author files out of the playable site. The five gameplay WebPs are indexed by CSS background position. Preserve all source grids when changing art.

Run `python scripts/test-case48.py` with Python Playwright and its Chromium runtime. CHROMIUM can select another installed binary. No network services or actual orders are involved. The test starts a temporary loopback server. The standalone build embeds images and offers a printable or downloadable passport. Hosted copies also support fragment snapshots. V5 has an independent save. Old records stay untouched. V1 through V4 passport links retain their version. Practice mode uses a disposable state and awards nothing. Run `python scripts/case48/build.py .tmp/case48 --case-only` to omit the separate anthology.

## Repeatable review for each course

1. State one capability in observable terms. Write a false but plausible answer and the evidence that could change the player's mind.
2. Build an exhibit ledger with stable IDs, sources, known time zones, clocks, units and an explicit list of fictional rules. Independently recompute the answer before adding distractors.
3. Sketch the establishing plate, the decision shot and aftermath. Track visual continuity and accessible alternatives. Link every line to speaker, trigger, exhibit and the next state. Keep story strings in the game as the board's source of truth.
4. Test wrong answers, valid alternatives, rewinds, reloads, reduced motion, Arabic layout, phone width and a fresh-browser passport. A versioned self-report cannot serve as identity verification.
5. Pilot with humans before claiming difficulty or mastery. Log language, task time, initial interpretation, first unsupported inference, hint usage and a second attempt with new facts. Omit names. Fix ambiguous evidence before adding difficulty. Repeat against the same task and a transfer problem.
6. For each change record hypothesis, counterexample, correction, regression test and remaining uncertainty. Distinguish a working build from storyboard-only material. The nine follow-on concepts in worlds.js have no assessment implementation here.


## V4 desk and shots

Use Enter the desk now for a guest run. The case board stores exhibit IDs independently from their visual positions. Linking two cards fills the active question, replacing any prior link for that question. The Move control swaps physical slots. Drop an exhibit on a witness or present the selected card using their portrait. Ask a follow-up to record their statement. All four supported pairs and the original three pinned documents are required. Review mode leaves these answers locked.

The cast sheet is four columns by three rows. Each witness has a listening, checking, speaking and admitting pose. The outcome sheet is two columns by three rows. The first row and a half cover dispatch and the remaining three shots resolve the second call. A reduced-motion preference switches the cut to its last frame.

After building, run `python scripts/case48/test-offline.py` and `python scripts/case48/test-desk.py`. Both accept a different output directory as the first argument. The desk test requires Chromium touch emulation and covers rapid taps, a physical card swap, witness drag-and-drop, keyboard connection, reload and thread removal. No actual device lab or human learner pilot has been conducted.

## V5 gameplay

On intake, use Beat the gate or The recovery room for a disposable run. Each has three rounds. Corrections are signed minutes added to the reading. The carrier collects at exact three-minute boundaries. The gate deadline is exclusive. Accounting checks source documents even when the sum is correct. The final recovery drill uses a separate fictional depot scenario. It maximises recovered cost less handling fees across sealed crates. Both weight and handling limits are inclusive.

Run `node scripts/case48/test-logic.mjs` to check all generated dispatch and recovery scenarios. Run the browser suites above for campaign, passport and practice coverage. These scenarios model the rules of the fictional shop only.
