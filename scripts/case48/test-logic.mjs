import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

// Exercise the actual graders without modifying the game's browser API.
const source = readFileSync(
  new URL("../../hub/case48/case.js", import.meta.url),
  "utf8",
);
const s = {};
const { gradeTime, gradeLedger } = runInNewContext(
  source.slice(
    source.indexOf("// The replay uses"),
    source.indexOf("function tune("),
  ) + ";({gradeTime,gradeLedger})",
  { s },
);
let count = 0;
for (let cam = -14; cam <= 14; cam++) {
  if (Math.abs(cam) < 5) continue;
  for (let gate = 50; gate <= 55; gate++)
    for (let delay = 2; delay <= 4; delay++) {
      const r = (s.replay = {
        cam,
        gate,
        delay,
        phase: 0,
        scan: -18,
        lens: -cam + 1,
      });
      assert.ok(gradeTime());
      r.lens = -cam;
      assert.equal(gradeTime(), "");
      r.film = [6, 5, 2, 4, 0, 3];
      assert.ok(gradeTime());
      r.film = [6, 1, 2, 4, 0, 3];
      assert.equal(gradeTime(), "");
      const safe = [],
        accepted = [];
      for (let send = 38; send <= 55; send++) {
        let tick = send;
        while (tick % 3) tick++;
        if (send > 44 && tick + delay < gate) safe.push(send);
        r.send = send;
        r.success = false;
        if (!gradeTime() && r.success) accepted.push(send);
      }
      assert.ok(safe.length);
      assert.deepEqual(accepted, [safe.at(-1)]);
      count++;
    }
}
console.log(count, "dispatch scenarios passed");
const crates = [
  [3, 5, 200],
  [3, 3, 700],
  [2, 2, 450],
  [2, 4, 100],
  [1, 1, 190],
  [1, 2, 80],
];
const sets = [];
function collect(i, stack, kg, fees, value) {
  if (i === crates.length) {
    sets.push({ stack, kg, fees, value });
    return;
  }
  const [u, m, f] = crates[i];
  collect(i + 1, stack, kg, fees, value);
  collect(i + 1, [...stack, i], kg + m, fees + f, value + 2100 * u - f);
}
collect(0, [], 0, 0, 0);
let checks = 0;
for (let capacity = 5; capacity <= 9; capacity++)
  for (let budget = 800; budget <= 1400; budget += 100) {
    const feasible = sets
      .filter((x) => x.kg <= capacity && x.fees <= budget)
      .sort((a, b) => b.value - a.value);
    assert.ok(feasible[0].value > 0);
    for (const x of sets) {
      s.ledger = { phase: 2, stack: x.stack, capacity, budget };
      assert.equal(
        !gradeLedger() && !!s.ledger.success,
        feasible.includes(x) && x.value === feasible[0].value,
      );
      checks++;
    }
  }
console.log(checks, "load decisions passed");
