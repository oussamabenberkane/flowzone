import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { getPageSession } from "@/server/auth/current-user";
import { SIGN_IN_PATH } from "@/shared/auth";
import { AppShell } from "@/ui/shell/app-shell";
import { LoadingLine } from "@/ui/primitives";
import { CachedTodayFallback } from "@/ui/offline/cached-today-fallback";

/**
 * Every signed-in screen. The session is checked inside Suspense, as Cache Components requires
 * for request data. If storage is unavailable, the layout offers a device-cached Today view.
 */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="fz-main">
          <LoadingLine label="Opening FlowZone…" />
        </div>
      }
    >
      <Gate>{children}</Gate>
    </Suspense>
  );
}

async function Gate({ children }: { children: ReactNode }) {
  const session = await getPageSession();
  if (session.status === "unavailable") return <CachedTodayFallback />;
  if (session.status === "signed-out") redirect(SIGN_IN_PATH);
  if (session.status === "not-allowed") redirect(`${SIGN_IN_PATH}?error=not_allowed`);
  return <AppShell userId={session.user.userId}>{children}</AppShell>;
}
