export function worldlineFromHash(sha256: string): string {
  const first = Number.parseInt(sha256.slice(0, 2), 16) & 1;
  const decimal = Array.from({ length: 6 }, (_, index) => {
    const offset = (index + 1) * 2;
    return Number.parseInt(sha256.slice(offset, offset + 2), 16) % 10;
  }).join("");
  return first + "." + decimal;
}

export function formatLog(
  count: number,
  now: number,
  launchDate: string
): string {
  const days = Math.max(
    0,
    Math.floor((now - Date.parse(launchDate)) / 86_400_000)
  );
  return count + "." + String(days).padStart(6, "0");
}

const labClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  hourCycle: "h23",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

export function formatLabTime(now: number): string {
  const [hours, minutes, seconds] = labClock.format(now).split(":");
  return hours + "." + minutes + seconds;
}

export type MeterMode = "Log" | "Worldline" | "Lab time";
const nextModes: Record<MeterMode, MeterMode> = {
  Log: "Worldline",
  Worldline: "Lab time",
  "Lab time": "Log",
};

export function nextMeterMode(mode: MeterMode, sequence: number) {
  const next = nextModes[mode];
  return {
    mode: next,
    sequence: sequence + 1,
    clockRolling: next === "Lab time",
  };
}

export function liveLabTime() {
  return formatLabTime(Date.now());
}
