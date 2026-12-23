import { createFileRoute, Link } from "@tanstack/react-router";

import { JoinByCode } from "~/components/home/join-by-code.tsx";
import { LivePhones } from "~/components/home/live-phones.tsx";
import { Reasons } from "~/components/home/reasons.tsx";
import { Skyline } from "~/components/home/skyline.tsx";
import { buttonClass } from "~/components/ui/button.tsx";
import { Logo } from "~/components/ui/logo.tsx";

export const Route = createFileRoute("/")({ component: HomePage });

function Hero() {
  return (
    // Never shorter than the tallest stack, however wide the window is.
    <div className="relative flex min-h-[94dvh] overflow-x-clip flex-col lg:min-h-[max(94dvh,46vw)]">
      <div className="px-5 pt-5 sm:px-8 lg:px-12 lg:pt-8">
        <Logo />
      </div>
      <div className="px-5 pt-10 pb-12 short:pt-5 short:pb-5 sm:px-8 lg:px-12 lg:pt-[9vh] lg:pb-0">
        <h1 className="display max-w-[7.6em] text-[clamp(3.25rem,7.6vw,8rem)] short:text-[2.6rem] leading-[0.95] tracking-[-0.045em] text-balance">
          You bring the cards. We&rsquo;ll be the chips.
        </h1>
        <p className="mt-5 text-lg text-dim short:mt-3 short:text-base lg:mt-7 lg:text-xl">
          Track everyone&rsquo;s chips from their phones. No app or account needed.
        </p>
      </div>
      <div className="mt-auto lg:absolute lg:inset-x-0 lg:bottom-0">
        <Skyline />
      </div>
      <div className="relative grid gap-2 bg-rise px-5 py-5 sm:px-8 lg:mt-8 lg:flex lg:w-fit lg:bg-transparent lg:px-12 lg:py-0">
        <Link className={buttonClass("primary", "lg")} to="/new">
          Start a table
        </Link>
        <JoinByCode />
      </div>
    </div>
  );
}

function HomePage() {
  return (
    <div className="bg-ground">
      <main>
        <Hero />
        <section className="bg-rise pt-16 lg:pt-24">
          <div className="mx-auto max-w-2xl px-5 text-center">
            <h2 className="display text-4xl leading-tight text-balance lg:text-6xl">
              One hand, on everyone&rsquo;s phone
            </h2>
            <p className="mt-4 text-lg text-pretty text-dim lg:text-xl">
              Every bet shows up for the whole table instantly.
            </p>
          </div>
          <LivePhones />
        </section>
        <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-32">
          <h2 className="sr-only">Why play with Chip</h2>
          <Reasons />
        </section>
        <section className="border-t border-line px-5 py-20 text-center lg:py-32">
          <h2 className="display text-4xl leading-tight text-balance lg:text-6xl">
            Got a deck of cards?
          </h2>
          <Link className={`${buttonClass("primary", "lg")} mt-8`} to="/new">
            Start a table
          </Link>
        </section>
      </main>
      <footer className="px-5 pb-8 text-center text-sm text-dim">
        Chip stores player names and game history. Tables are deleted after a week without play.
      </footer>
    </div>
  );
}
