import { Link } from "@tanstack/react-router";

import { buttonClass } from "./button.tsx";

/** A full page with one thing to say and a way back. */
export function MessagePage({ title, body }: { title: string; body: string }) {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center bg-ground">
      <div className="space-y-4">
        <h1 className="text-4xl text-balance display">{title}</h1>
        <p className="text-lg text-dim">{body}</p>
        <Link className={buttonClass("primary", "lg")} to="/">
          Go to the start
        </Link>
      </div>
    </main>
  );
}
