import handler from "@tanstack/react-start/server-entry";
import { exports } from "cloudflare:workers";

import { CODE_LENGTH, normalizeCode } from "./shared/code.ts";

export { TableRoom } from "./server/table-room.ts";

export default {
  fetch(request): Response | Promise<Response> {
    const socket = /^\/ws\/(\w+)$/.exec(new URL(request.url).pathname);
    if (socket?.[1]) {
      const code = normalizeCode(socket[1]);
      if (code.length !== CODE_LENGTH) return new Response("Not found", { status: 404 });
      return exports.TableRoom.getByName(code).fetch(request);
    }
    return handler.fetch(request);
  },
} satisfies ExportedHandler;
