import { renderSVG } from "uqr";

export function QrCode({ url, className = "" }: { url: string; className?: string }) {
  const svg = renderSVG(url, { border: 0, blackColor: "#201f22", whiteColor: "transparent" });
  return (
    <div
      aria-label="QR code to join this table"
      className={`rounded-2xl bg-fg p-3 [&>svg]:size-full ${className}`}
      // The markup is generated from our own URL by the QR library.
      // oxlint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: svg }}
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- inline SVG, so there is no src
      role="img"
    />
  );
}
