import { attractorFieldHref, getAttractorFields } from "@/lib/attractor-fields";
import Link from "next/link";
import styles from "./reading.module.css";

export function AttractorFieldLinks({
  tags,
  catalogue,
}: {
  tags: unknown;
  catalogue?: "/notes" | "/experiments";
}) {
  const fields = getAttractorFields(tags);
  if (!fields.length) return null;

  return (
    <ul className={styles.tags} aria-label="Attractor fields" role="list">
      {fields.map(({ name, slug }) => (
        <li key={slug}>
          <Link
            href={
              catalogue
                ? catalogue + "?tag=" + encodeURIComponent(slug)
                : attractorFieldHref(slug)
            }
            prefetch={false}
            scroll={false}
            className={`${styles.tag} scoop`}
          >
            {name}
          </Link>
        </li>
      ))}
    </ul>
  );
}
