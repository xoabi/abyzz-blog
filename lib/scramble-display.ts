export function instantScrambleValue(
  target: string,
  reducedMotion: boolean,
  duration: number
): string | undefined {
  return reducedMotion || duration <= 0 ? target : undefined;
}
