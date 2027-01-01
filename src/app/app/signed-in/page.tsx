import type { Metadata } from "next";
import { PublicCard } from "@/components/PublicCard";

export const metadata: Metadata = { referrer: "no-referrer", robots: { index: false } };

// Where the iPhone app's sign-in ends. The phone hands this address to the app, so people see it only when that fails.
export default function SignedIn() {
  return <PublicCard title="Go back to the app" line="Open Capybaroar on your iPhone. If it still asks you to sign in, try once more from there." />;
}
