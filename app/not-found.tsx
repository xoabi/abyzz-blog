import { DivergenceMeter } from "@/components/ui/divergence-meter";
import Link from "next/link";

export default function NotFound() {
  return (
    <main
      data-not-found
      id="main-content"
      tabIndex={-1}
      className="page-shell lost-page"
    >
      <DivergenceMeter value="0.000000" size="large" />
      <h1 id="lost" data-spine="Page not found" className="page-heading">
        This worldline doesn&apos;t exist.
      </h1>
      <Link
        href="/"
        prefetch={false}
        className="button button-primary cursor-target"
      >
        Return to 1.048596
      </Link>
    </main>
  );
}
