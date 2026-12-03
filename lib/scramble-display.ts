export function instantScrambleValue(
  target: string,
  reducedMotion: boolean,
  duration: number
): string | undefined {
  return reducedMotion || duration <= 0 ? target : undefined;
}

export function alignScrambleStart(target: string, previous: string): string {
  const digits = previous.replace(/\D/g, "");
  let index = 0;
  return target.replace(/\d/g, () => digits.charAt(index++) || "0");
}
