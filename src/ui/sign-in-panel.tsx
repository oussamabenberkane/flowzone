"use client";

import { useSearchParams } from "next/navigation";
import { ConnectionButton } from "./connection-transition";
import { NOT_ALLOWED_ERROR_CODES, SIGN_IN_PATH } from "@/shared/auth";
import { authClient } from "./auth-client";
import { Button, Notice } from "./primitives";

/** Google sign-in is available; ChatGPT stays visible as a keyboard-discoverable future option. */
export function SignInPanel() {
  const errorCode = useSearchParams().get("error");

  const notAllowed =
    errorCode !== null && (NOT_ALLOWED_ERROR_CODES as readonly string[]).includes(errorCode);
  const otherError = errorCode !== null && !notAllowed;

  async function signIn() {
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: "/arrival",
      errorCallbackURL: SIGN_IN_PATH,
    });
    // On success the browser is redirected to Google, so we only get here on a problem.
    if (error) throw new Error("Google sign-in failed");
  }

  return (
    <div className="fz-stack" style={{ gap: "var(--space-4)" }}>
      {notAllowed ? (
        <Notice role="alert">
          That Google account isn&apos;t on the invite list yet. FlowZone is private for now. You
          can try a different Google account.
        </Notice>
      ) : null}
      {otherError && !notAllowed ? (
        <Notice role="alert">
          We couldn&apos;t sign you in just now. Please try again in a moment.
        </Notice>
      ) : null}
      <ConnectionButton
        className="fz-provider-button"
        connect={signIn}
        provider="Google"
        data-testid="sign-in-google"
      >
        <span className="fz-provider-mark fz-provider-mark--google" aria-hidden="true" />
        <span className="fz-provider-label">Continue with Google</span>
      </ConnectionButton>
      <Button
        variant="line"
        className="fz-provider-button fz-provider-button--pending"
        aria-disabled="true"
        aria-label="Continue with ChatGPT. Coming soon."
        data-testid="sign-in-chatgpt"
      >
        <span className="fz-provider-mark fz-provider-mark--chatgpt" aria-hidden="true" />
        <span className="fz-provider-label">Continue with ChatGPT</span>
        <span className="fz-coming-soon" aria-hidden="true">
          Coming soon
        </span>
      </Button>
    </div>
  );
}
