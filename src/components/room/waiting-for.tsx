import { formatList } from "~/lib/format.ts";

export function WaitingFor({ names }: { names: string[] }) {
  return (
    <p className="flex h-14 items-center text-[17px] text-dim">
      Waiting for {names.length > 3 ? `${names.length} players` : formatList(names)}
    </p>
  );
}
