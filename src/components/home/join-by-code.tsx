import { useHydrated, useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { Button } from "~/components/ui/button.tsx";
import { inputClass } from "~/components/ui/field.tsx";
import { CODE_LENGTH, normalizeCode } from "~/shared/code.ts";

export function JoinByCode() {
  const navigate = useNavigate();
  const hydrated = useHydrated();
  const [code, setCode] = useState("");
  const ready = code.length === CODE_LENGTH;
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) void navigate({ to: "/t/$code", params: { code } });
      }}
    >
      <input
        aria-label="Table code"
        disabled={!hydrated}
        autoCapitalize="characters"
        autoComplete="off"
        className={`${inputClass} h-14! text-lg! font-semibold uppercase placeholder:font-normal placeholder:normal-case`}
        onChange={(e) => setCode(normalizeCode(e.target.value))}
        placeholder="Table code"
        spellCheck={false}
        value={code}
      />
      <Button disabled={!ready} size="lg" type="submit">
        Join
      </Button>
    </form>
  );
}
