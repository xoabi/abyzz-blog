"use client";

import { LAUNCH_DATE } from "@/lib/config";
import { formatLabTime, formatLog } from "@/lib/meter";
import { usePathname } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { DivergenceMeter } from "./divergence-meter";

type LastReading = { current: string | undefined };
const MeterHistory = createContext<LastReading | null>(null);

export function MeterHistoryProvider({ children }: { children: ReactNode }) {
  const reading = useRef<string>(undefined);
  return (
    <MeterHistory.Provider value={reading}>{children}</MeterHistory.Provider>
  );
}

type Mode = "Log" | "Worldline" | "Lab time";
const nextModes: Record<Mode, Mode> = {
  Log: "Worldline",
  Worldline: "Lab time",
  "Lab time": "Log",
};
const captions: Record<Mode, string> = {
  Log: "Log, entries . days since launch",
  Worldline: "Worldline, derived from SHA-256",
  "Lab time": "Lab time, India Standard Time",
};

type EvidenceProps = {
  worldline: string;
  count: number;
  builtAt: number;
  home?: boolean;
};

export function EvidenceMeter(props: EvidenceProps) {
  const pathname = usePathname();
  return <EvidenceReading key={pathname} {...props} />;
}

function EvidenceReading({
  worldline,
  count,
  builtAt,
  home = false,
}: EvidenceProps) {
  const [mode, setMode] = useState<Mode>(home ? "Log" : "Worldline");
  const [now, setNow] = useState(builtAt);
  const [from, setFrom] = useState<string>();
  const previousReadingRef = useContext(MeterHistory);
  const value =
    mode === "Lab time"
      ? formatLabTime(now)
      : mode === "Log"
        ? formatLog(count, now, LAUNCH_DATE)
        : worldline;
  const [initialValue] = useState(value);

  useLayoutEffect(() => {
    const previous = previousReadingRef?.current;
    if (previous === undefined) return;
    // A route still rolls when its reading happens to match the previous one.
    const start =
      previous === initialValue
        ? previous.replace(/\d$/, (digit) => (digit === "0" ? "1" : "0"))
        : previous;
    const frame = window.requestAnimationFrame(() => setFrom(start));
    return () => window.cancelAnimationFrame(frame);
  }, [previousReadingRef, initialValue]);

  useEffect(() => {
    if (previousReadingRef) previousReadingRef.current = value;
  }, [previousReadingRef, value]);

  useEffect(() => {
    if (mode === "Worldline") return;
    let timer: number;
    const step = mode === "Lab time" ? 1000 : 60_000;
    function update() {
      const time = Date.now();
      setNow(time);
      timer = window.setTimeout(update, step - (time % step));
    }
    timer = window.setTimeout(update, 0);
    return () => window.clearTimeout(timer);
  }, [mode]);

  const nextMode = nextModes[mode];
  return (
    <div className={home ? "tag-paper scoop" : "record-meter"}>
      {home && <h2 className="caps">Evidence tag</h2>}
      <DivergenceMeter
        mode={mode}
        value={value}
        from={from}
        size={home ? "large" : "small"}
        sound
        live={mode === "Lab time"}
      />
      <p className="tag-caption" aria-live="polite">
        Mode: {captions[mode]}
      </p>
      {home && (
        <p>
          Case: abyzz
          <br />
          Examiner: Abijith Anna
          <br />
          Status: open
        </p>
      )}
      <button
        className="meter-cycle"
        type="button"
        aria-label={`Switch meter to ${nextMode}`}
        data-sfx="custom"
        onClick={() => {
          setFrom(undefined);
          setNow(Date.now());
          setMode(nextMode);
        }}
      />
    </div>
  );
}
