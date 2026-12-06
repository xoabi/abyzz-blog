import { DivergenceMeter } from "@/components/ui/divergence-meter";
import { StubLink } from "@/components/ui/stub-link";

export default function NotFound() {
  return (
    <main
      data-not-found
      id="main-content"
      tabIndex={-1}
      className="editorial-page editorial-lost"
    >
      <DivergenceMeter value="0.000000" size="large" />
      <h1 className="editorial-title">This worldline doesn&apos;t exist.</h1>
      <StubLink href="/" prefetch={false}>
        Return home
      </StubLink>
    </main>
  );
}
