import { LinkButton } from "@/components/ui";
import { PublicCard } from "@/components/PublicCard";

// A page that called notFound() with nothing nearer to catch it: a link-in-bio page that was deleted or renamed, a
// record that's gone. In the app's own look, in place of Next.js's plain black-and-white page.
export default function NotFound() {
  return (
    <PublicCard figure="query" title="This page doesn’t exist" line="The link may be old or mistyped.">
      <div className="mt-6 flex flex-col [&>*]:w-full max-sm:[&>*]:h-11">
        <LinkButton href="/" variant="ghost">
          Open Capybaroar
        </LinkButton>
      </div>
    </PublicCard>
  );
}
