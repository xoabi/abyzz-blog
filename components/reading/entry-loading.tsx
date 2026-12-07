import styles from "./reading.module.css";

export default function EntryLoading() {
  return (
    <main id="main-content" tabIndex={-1} className={styles.entryPage}>
      <p className="sr-only" role="status">
        Observing…
      </p>
      <div aria-hidden="true" className={styles.loadingEntry}>
        <header className={styles.entryHeader}>
          <div className={styles.entryHeadline}>
            <span className={styles.loadingLine} />
            <span className={styles.loadingTitle} />
          </div>
          <span className={`${styles.loadingMeter} scoop`} />
          <div className={styles.entryMeta}>
            <span className={styles.loadingLine} />
          </div>
        </header>
        <div className={styles.entryColumns}>
          <div className={styles.entryColumn}>
            <span className={styles.loadingProse} />
            <span className={styles.loadingProse} />
            <span className={styles.loadingLine} />
          </div>
        </div>
      </div>
    </main>
  );
}
