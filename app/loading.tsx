import styles from "./loading.module.css";

export default function Loading() {
  return (
    <main id="main-content" tabIndex={-1} className="editorial-page">
      <p
        className="ticket-status inline-flex items-baseline gap-2"
        role="status"
      >
        Observing…
        <span className={`${styles.digit} index-number`} aria-hidden="true">
          0
        </span>
      </p>
    </main>
  );
}
