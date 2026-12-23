import { createServerFn } from "@tanstack/react-start";
import { exports } from "cloudflare:workers";
import { z } from "zod";

import { CODE_ALPHABET, CODE_LENGTH, normalizeCode } from "~/shared/code.ts";
import { newTableSchema, type Snapshot } from "~/shared/protocol.ts";

const randomCode = () =>
  Array.from(
    crypto.getRandomValues(new Uint32Array(CODE_LENGTH)),
    (n) => CODE_ALPHABET[n % CODE_ALPHABET.length],
  ).join("");

export const createRoom = createServerFn({ method: "POST" })
  .validator(newTableSchema)
  .handler(async ({ data }) => {
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = randomCode();
      // One at a time: each attempt claims its code.
      // oxlint-disable-next-line no-await-in-loop
      if (await exports.TableRoom.getByName(code).create(data)) return code;
    }
    throw new Error("Couldn’t find a free table code. Try again.");
  });

export const getRoom = createServerFn()
  .validator(z.string().max(20).transform(normalizeCode))
  .handler(async ({ data: code }): Promise<Snapshot | null> => {
    if (code.length !== CODE_LENGTH) return null;
    // Rebuilt field by field: results of a call to a Durable Object carry a disposer
    // that can't be sent on to the browser.
    const snapshot = await exports.TableRoom.getByName(code).snapshot();
    if (!snapshot) return null;
    const { table, log, online, lastMoveBy, canTakeBack } = snapshot;
    return { table, log, online, lastMoveBy, canTakeBack };
  });
