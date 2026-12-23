import { expect, test } from "vite-plus/test";

import { RuleError } from "~/engine/rules.ts";
import { tableOf } from "~/engine/test-support.ts";
import type { Command } from "~/engine/types.ts";

import { authorize } from "./authorize.ts";

const table = tableOf({ host: 1000, ben: 1000, cat: 1000 });

// Seat membership is checked by TableRoom before these command permissions.
const permissions = {
  deal: { command: { type: "deal" }, access: "everyone" },
  award: { command: { type: "award", potIndex: 0, winners: ["cat"] }, access: "everyone" },
  act: {
    command: { type: "act", playerId: "ben", street: "preflop", action: { type: "fold" } },
    access: "self",
  },
  buyIn: { command: { type: "buyIn", playerId: "ben", amount: 1000 }, access: "self" },
  sitOut: { command: { type: "sitOut", playerId: "ben", value: true }, access: "self" },
  leave: { command: { type: "leave", playerId: "ben" }, access: "self" },
  move: { command: { type: "move", playerId: "ben", by: 1 }, access: "host" },
  blinds: { command: { type: "blinds", smallBlind: 1, bigBlind: 2 }, access: "host" },
  end: { command: { type: "end", value: true }, access: "host" },
} satisfies {
  [K in Command["type"]]: {
    command: Extract<Command, { type: K }>;
    access: "everyone" | "self" | "host";
  };
};

for (const { command, access } of Object.values(permissions)) {
  test(`${command.type} access: ${access} or host`, () => {
    expect(() => authorize(table, "host", command)).not.toThrow();
    for (const actor of ["ben", "cat"]) {
      const attempt = () => authorize(table, actor, command);
      if (access === "everyone" || (access === "self" && actor === "ben"))
        expect(attempt).not.toThrow();
      else expect(attempt).toThrow(RuleError);
    }
  });
}
