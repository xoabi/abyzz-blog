import styles from "./loading.module.css";

export default function Loading() {
  return (
    <main id="main-content" tabIndex={-1} className="page-shell">
      <p
        className="text-caption text-ink-dim inline-flex items-baseline gap-2 font-mono"
        role="status"
      >
        Observing…
        <span className={styles.digit} aria-hidden="true">
          0
        </span>
      </p>
    </main>
  );
}
