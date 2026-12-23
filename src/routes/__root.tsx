import font from "@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2?url";
import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";

import { MessagePage } from "~/components/ui/message-page.tsx";

import styles from "~/styles.css?url";

const title = "Chip: poker night without the chips";
const description =
  "Bring the cards and let everyone's phone hold their chips. Bets, blinds, side pots and stacks, live at your table.";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title },
      { name: "description", content: description },
      { name: "theme-color", content: "#201f22" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
    links: [
      { rel: "preload", href: font, as: "font", type: "font/woff2", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: styles },
      { rel: "icon", href: "/icon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/icon-180.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
    ],
  }),
  component: Root,
  notFoundComponent: () => (
    <MessagePage body="Check the link, or start somewhere new." title="There's nothing here" />
  ),
  errorComponent: () => (
    <MessagePage
      body="Reload the page. Your table and chips are safe."
      title="Something went wrong"
    />
  ),
});

function Root() {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <Outlet />
        <Scripts />
      </body>
    </html>
  );
}
