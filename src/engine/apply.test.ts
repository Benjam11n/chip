import { describe, expect, test } from "vite-plus/test";

import { apply } from "./apply.ts";
import { bettingOptions, waitingOn } from "./hand.ts";
import { potInPlay } from "./pots.ts";
import { RuleError } from "./rules.ts";
import { act, run, tableOf } from "./test-support.ts";
import type { Action, Table } from "./types.ts";

/** Plays actions in the order given. A number raises to that amount. */
function play(table: Table, ...moves: [string, Action["type"] | number][]) {
  return moves.reduce((t, [id, move]) => {
    expect(waitingOn(t)).toContain(id);
    const to = bettingOptions(t, id)?.callTo ?? 0;
    const action: Action =
      typeof move === "number"
        ? { type: "raise", to: move }
        : move === "call"
          ? { type: "call", to }
          : ({ type: move } as Action);
    return apply(t, act(t, id, action)).table;
  }, table);
}

const stacks = (t: Table) => Object.fromEntries(t.players.map((p) => [p.id, p.stack]));
const chips = (t: Table) => t.players.reduce((sum, p) => sum + p.stack, 0) + potInPlay(t);

describe("dealing", () => {
  test("posts blinds, then anyone may go", () => {
    const t = run(tableOf({ a: 1000, b: 1000, c: 1000, d: 1000 }), { type: "deal" });
    expect(t.hand).toMatchObject({ button: "a", bets: { b: 5, c: 10 } });
    expect(waitingOn(t).toSorted()).toEqual(["a", "b", "c", "d"]);
  });

  test("heads-up, the button is the small blind", () => {
    let t = run(tableOf({ a: 1000, b: 1000 }), { type: "deal" });
    expect(t.hand).toMatchObject({ button: "a", bets: { a: 5, b: 10 } });
    t = play(t, ["a", "call"], ["b", "check"]);
    expect(t.hand?.street).toBe("flop");
  });

  test("moves the button and skips people sitting out or broke", () => {
    let t = tableOf({ a: 1000, b: 0, c: 1000, d: 1000 });
    t = run(t, { type: "sitOut", playerId: "d", value: true }, { type: "deal" });
    t = play(t, ["a", "fold"]);
    expect(run(t, { type: "deal" }).hand).toMatchObject({ button: "c", order: ["a", "c"] });
  });

  test("needs two players with chips", () => {
    expect(() => run(tableOf({ a: 1000, b: 0 }), { type: "deal" })).toThrow(RuleError);
  });
});

describe("betting", () => {
  test("the big blind gets the option", () => {
    const t = play(
      run(tableOf({ a: 1000, b: 1000, c: 1000 }), { type: "deal" }),
      ["a", "call"],
      ["b", "call"],
    );
    expect(t.hand?.street).toBe("preflop");
    expect(waitingOn(t)).toEqual(["c"]);
    expect(play(t, ["c", "check"]).hand?.street).toBe("flop");
  });

  test("everyone folding gives the pot to the last player, who gets the unmatched part back", () => {
    const t = play(
      run(tableOf({ a: 1000, b: 1000, c: 1000 }), { type: "deal" }),
      ["a", 500],
      ["b", "fold"],
      ["c", "fold"],
    );
    expect(t.hand?.street).toBe("done");
    expect(stacks(t)).toEqual({ a: 1015, b: 995, c: 990 });
  });

  test("a raise must be at least the size of the last one", () => {
    const t = play(run(tableOf({ a: 1000, b: 1000, c: 1000 }), { type: "deal" }), ["a", 40]);
    expect(bettingOptions(t, "b")?.raise).toEqual({ min: 70, max: 1000 });
    expect(() => play(t, ["b", 69])).toThrow("The minimum is 70.");
  });

  test("a short all-in doesn't reopen betting for someone who already acted", () => {
    const t = play(
      run(tableOf({ a: 1000, b: 150, c: 1000 }), { type: "deal" }),
      ["a", 100],
      ["b", 150],
      ["c", "call"],
    );
    expect(bettingOptions(t, "a")).toEqual({ canCheck: false, call: 50, callTo: 150, raise: null });
  });

  test("two short all-ins that add up to a full raise do reopen it", () => {
    const t = play(
      run(tableOf({ a: 1000, b: 150, c: 200 }), { type: "deal" }),
      ["a", 100],
      ["b", 150],
      ["c", 200],
    );
    // Nobody else has chips, so there is still nothing to raise.
    expect(bettingOptions(t, "a")?.raise).toBeNull();
    const four = play(
      run(tableOf({ a: 1000, b: 150, c: 200, d: 1000 }), { type: "deal" }),
      ["d", 100],
      ["a", "call"],
      ["b", 150],
      ["c", 200],
    );
    expect(bettingOptions(four, "d")?.raise).toEqual({ min: 290, max: 1000 });
  });

  test("never asks for more than an all-in opponent can match", () => {
    const t = run(tableOf({ a: 1000, b: 3 }), { type: "deal" });
    expect(t.hand?.street).toBe("showdown");
    expect(potInPlay(t)).toBe(6);
  });

  test("people act in any order, and a raise asks everyone again", () => {
    let t = run(tableOf({ a: 1000, b: 1000, c: 1000, d: 1000 }), { type: "deal" });
    t = play(t, ["c", "check"], ["a", "call"], ["d", 60]);
    expect(waitingOn(t).toSorted()).toEqual(["a", "b", "c"]);
    t = play(t, ["b", "fold"], ["c", "call"], ["a", "call"]);
    expect(t.hand).toMatchObject({ street: "flop", startedStreet: ["c", "d", "a"] });
  });

  test("a call made as someone raises pays only what was agreed to", () => {
    let t = run(tableOf({ a: 1000, b: 1000, c: 1000 }), { type: "deal" });
    t = play(t, ["b", 40]);
    // Ann saw the big blind's 10 when she tapped.
    t = apply(t, act(t, "a", { type: "call", to: 10 })).table;
    expect(t.hand?.bets.a).toBe(10);
    expect(bettingOptions(t, "a")).toMatchObject({ call: 30, raise: { min: 70 } });
  });

  test("refuses a second move, and a tap meant for the last round", () => {
    const t = play(run(tableOf({ a: 1000, b: 1000, c: 1000 }), { type: "deal" }), ["a", "call"]);
    expect(() => apply(t, act(t, "a", { type: "check" }))).toThrow("You’re already in");
    const flop = play(t, ["b", "call"], ["c", "check"]);
    expect(() => apply(flop, act(t, "c", { type: "check" }))).toThrow("The round has moved on");
  });
});

describe("showdown", () => {
  const allIn = () =>
    play(
      run(tableOf({ a: 1000, b: 100, c: 300 }), { type: "deal" }),
      ["a", 1000],
      ["b", "call"],
      ["c", "call"],
    );

  test("builds side pots and returns the uncalled bet", () => {
    const t = allIn();
    expect(t.hand?.pots).toMatchObject([
      { amount: 300, eligible: ["b", "c", "a"] },
      { amount: 400, eligible: ["c", "a"] },
    ]);
    expect(stacks(t)).toEqual({ a: 700, b: 0, c: 0 });
  });

  test("pays each pot to its own winner", () => {
    const t = run(
      allIn(),
      { type: "award", potIndex: 0, winners: ["b"] },
      { type: "award", potIndex: 1, winners: ["c"] },
    );
    expect(stacks(t)).toEqual({ a: 700, b: 300, c: 400 });
    expect(t.hand?.street).toBe("done");
  });

  test("won't pay someone who isn't in the pot, or pay twice", () => {
    expect(() => run(allIn(), { type: "award", potIndex: 1, winners: ["b"] })).toThrow(RuleError);
    const once = run(allIn(), { type: "award", potIndex: 0, winners: ["b"] });
    expect(() => run(once, { type: "award", potIndex: 0, winners: ["a"] })).toThrow(RuleError);
  });

  test("odd chips go to the first winner left of the button", () => {
    let t = play(
      run(tableOf({ a: 1000, b: 1000, c: 1000 }), { type: "deal" }),
      ["a", 25],
      ["b", "fold"],
      ["c", "call"],
      ["c", "check"],
      ["a", "check"],
      ["c", "check"],
      ["a", "check"],
      ["c", "check"],
      ["a", "check"],
    );
    t = run(t, { type: "award", potIndex: 0, winners: ["a", "c"] });
    expect(stacks(t)).toEqual({ a: 1002, b: 995, c: 1003 });
  });
});

describe("leaving", () => {
  test("folds the hand and passes on the host role", () => {
    const t = run(
      tableOf({ a: 1000, b: 1000, c: 1000 }),
      { type: "deal" },
      { type: "leave", playerId: "a" },
    );
    expect(t.hostId).toBe("b");
    expect(t.hand?.folded).toEqual(["a"]);
    expect(waitingOn(t)).toEqual(["b", "c"]);
  });

  test("coming back restores the same chips", () => {
    let t = tableOf({ a: 640, b: 1000 });
    t = run(t, { type: "leave", playerId: "a" }, { type: "seat", playerId: "a", name: "Al" });
    expect(t.players[0]).toMatchObject({ name: "Al", stack: 640, left: false });
  });
});

// About 3 seconds in CI, too close to the 5-second default on a slow runner.
test("2,000 random games never create, lose or strand a chip", { timeout: 20_000 }, () => {
  let seed = 7;
  const random = (n: number) => {
    seed = (seed * 48271) % 2147483647;
    return seed % n;
  };
  for (let game = 0; game < 2000; game++) {
    const ids = "abcdefghij".slice(0, 2 + random(9)).split("");
    let t = tableOf(Object.fromEntries(ids.map((id) => [id, 1 + random(400)])));
    const start = chips(t);
    for (let n = 0; n < 4; n++) {
      if (t.players.filter((p) => p.stack > 0 && !p.left).length < 2) break;
      t = apply(t, { type: "deal" }).table;
      for (let step = 0; t.hand && t.hand.street !== "done"; step++) {
        expect(step).toBeLessThan(400);
        const { hand } = t;
        if (hand.street === "showdown") {
          const potIndex = hand.pots.findIndex((p) => p.winners.length === 0);
          const eligible = hand.pots[potIndex]?.eligible ?? [];
          const winners = eligible.filter((_, i) => i === 0 || random(3) === 0);
          t = apply(t, { type: "award", potIndex, winners }).table;
        } else if (random(40) === 0) {
          const here = t.players.filter((p) => !p.left);
          t = apply(t, { type: "leave", playerId: here[random(here.length)]?.id ?? "" }).table;
        } else {
          const waiting = waitingOn(t);
          const id = waiting[random(waiting.length)] ?? "";
          const options = bettingOptions(t, id);
          expect(options).not.toBeNull();
          if (!options) return;
          const { raise } = options;
          const roll = random(10);
          const action: Action =
            raise && roll < 3
              ? { type: "raise", to: raise.min + random(raise.max - raise.min + 1) }
              : roll === 3
                ? { type: "fold" }
                : options.canCheck
                  ? { type: "check" }
                  : { type: "call", to: options.callTo };
          t = apply(t, act(t, id, action)).table;
        }
        expect(chips(t)).toBe(start);
        expect(t.players.every((p) => p.stack >= 0)).toBe(true);
      }
    }
  }
});
