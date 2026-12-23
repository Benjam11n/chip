import { Button } from "~/components/ui/button.tsx";
import { QrCode } from "~/components/ui/qr-code.tsx";
import { useShare } from "~/hooks/use-share.ts";

export function Invite({ code, url }: { code: string; url: string }) {
  const share = useShare();
  return (
    <div className="flex flex-col items-center gap-5 py-2">
      <QrCode className="size-56" url={url} />
      <div className="text-center">
        <p className="text-sm text-dim">Scan to join, or enter this code</p>
        <p className="text-4xl tracking-[0.12em] display">{code}</p>
      </div>
      <Button
        className="w-full"
        onClick={() => share({ title: "Join my poker table", url })}
        size="lg"
        variant="primary"
      >
        Share link
      </Button>
      <a
        className="text-sm text-dim underline-offset-4 hover:text-fg hover:underline"
        href={`/t/${code}/display`}
        rel="noreferrer"
        target="_blank"
      >
        Show the table on a TV or tablet
      </a>
    </div>
  );
}
