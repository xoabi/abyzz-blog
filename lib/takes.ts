import { formatDate } from "./format-date.ts";

export const stanceLabels = {
  alpha: "Alpha",
  beta: "Beta",
  mixed: "Mixed",
} as const;
export type Stance = keyof typeof stanceLabels;
export type TakeFields = {
  subject: string;
  verdict: string;
  stance: Stance;
  released?: string;
};

export function parseTake(
  data: Record<string, unknown>,
  draft = false
): TakeFields {
  const subject = typeof data.subject === "string" ? data.subject.trim() : "";
  const verdict = typeof data.verdict === "string" ? data.verdict.trim() : "";
  const stance = data.stance;
  if (
    (!draft && (!subject || !verdict)) ||
    /[\r\n]/.test(subject) ||
    /[\r\n]/.test(verdict) ||
    Array.from(verdict).length > 140 ||
    typeof stance !== "string" ||
    !Object.hasOwn(stanceLabels, stance)
  ) {
    throw new Error(
      "A Take needs a subject, a one-line verdict of up to 140 characters, and a valid stance."
    );
  }
  const released =
    data.released instanceof Date && Number.isFinite(data.released.getTime())
      ? data.released.toISOString().slice(0, 10)
      : typeof data.released === "string"
        ? data.released.trim()
        : "";
  if (
    released &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(released) || !formatDate(released))
  )
    throw new Error("A Take release date must use YYYY-MM-DD.");
  return {
    subject,
    verdict,
    stance: stance as Stance,
    ...(released && { released }),
  };
}
