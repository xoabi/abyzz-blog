export function logLabel(number: number): string {
  return `Log ${String(number).padStart(3, "0")}`;
}

export function observationTime(source: string): string {
  const words = source
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word));
  const minutes = Math.max(1, Math.ceil(words.length / 220));

  return `Observation time: ${minutes} min`;
}
