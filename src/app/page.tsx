import { redirect } from "next/navigation";

// This route only redirects; it has no UI for instant-navigation validation.
export const instant = false;

/** The front door of a signed-in person is Today. The proxy sends signed-out visitors to sign-in. */
export default function HomePage() {
  redirect("/today");
}
