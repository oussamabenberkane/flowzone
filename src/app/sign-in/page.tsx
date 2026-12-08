import { env } from "@/server/env";
import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getPageSession } from "@/server/auth/current-user";
import { SignInPanel } from "@/ui/sign-in-panel";

/** The signed-out front door. Looks like the rest of the app; behaves as Foundation defined. */
export default function SignInPage() {
  return (
    <main className="fz-signin">
      <div className="fz-signin-stage">
        <section className="fz-signin-story" aria-labelledby="signin-title">
          <p className="fz-signin-kicker">A little room to move</p>
          <svg className="fz-signin-watermark" viewBox="0 0 560 360" fill="none" aria-hidden="true">
            <path d="M-34 102c74-50 130 55 213 4s119-37 183 0 121 48 220-9" />
            <path d="M-48 143c81-50 140 55 222 5s119-38 183 0 121 47 220-10" />
            <path d="M-62 184c83-51 150 55 232 5s119-38 183 0 121 47 220-10" />
            <path d="M-76 225c88-51 160 55 242 5s119-38 183 0 121 47 220-10" />
            <path d="M-90 266c93-51 170 55 252 5s119-38 183 0 121 47 220-10" />
            <ellipse cx="357" cy="188" rx="53" ry="24" transform="rotate(-12 357 188)" />
            <ellipse cx="357" cy="188" rx="30" ry="12" transform="rotate(-12 357 188)" />
          </svg>
          <h1 id="signin-title">
            <Image src="/icon.svg" width={48} height={48} alt="" /> FlowZone
          </h1>
          <p>A calm place for your tasks. Sign in to see today&apos;s water.</p>
        </section>

        <section className="fz-signin-card" aria-label="Sign in">
          <p className="fz-signin-prompt">Find a little room for today.</p>
          <Suspense fallback={null}>
            <SkipIfSignedIn />
            <SignInPanel testAccountEnabled={env.demoAccountEnabled || env.testLoginEnabled} />
          </Suspense>
          <Link className="fz-about-link" href="/about">
            About FlowZone
          </Link>
        </section>
      </div>
    </main>
  );
}

/** Someone who is already signed in has no reason to be here. */
async function SkipIfSignedIn() {
  const state = await getPageSession();
  if (state.status === "signed-in") redirect("/today");
  return null;
}
