"use client";

import { LAUNCH_DATE } from "@/lib/config";
import { afterPaint } from "@/lib/after-paint";
import {
  formatLabTime,
  formatLog,
  liveLabTime,
  nextMeterMode,
  type MeterMode,
} from "@/lib/meter";
import { usePathname } from "next/navigation";
import {
  createContext,
  useContext,
  useCallback,
  useEffect,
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

const captions: Record<MeterMode, string> = {
  Log: "Log, entries . days since launch",
  Worldline: "Worldline, derived from SHA-256",
  "Lab time": "Lab time, India Standard Time",
};

type EvidenceProps = {
  worldline: string;
  count: number;
  builtAt: number;
  home?: boolean;
  record?: boolean;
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
  record = false,
}: EvidenceProps) {
  const [{ mode, sequence, clockRolling }, setMode] = useState<
    ReturnType<typeof nextMeterMode>
  >({
    mode: home ? "Log" : "Worldline",
    sequence: 0,
    clockRolling: false,
  });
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

  useEffect(() => {
    const previous = previousReadingRef?.current;
    if (previous === undefined) return;
    // A route still rolls when its reading happens to match the previous one.
    const start =
      previous === initialValue
        ? previous.replace(/\d$/, (digit) => (digit === "0" ? "1" : "0"))
        : previous;
    return afterPaint(() => setFrom(start));
  }, [previousReadingRef, initialValue]);

  useEffect(() => {
    if (previousReadingRef) previousReadingRef.current = value;
  }, [previousReadingRef, value]);

  useEffect(() => {
    if (mode === "Worldline" || clockRolling) return;
    let timer: number;
    const step = mode === "Lab time" ? 1000 : 60_000;
    function update() {
      const time = Date.now();
      setNow(time);
      timer = window.setTimeout(update, step - (time % step));
    }
    timer = window.setTimeout(update, 0);
    return () => window.clearTimeout(timer);
  }, [mode, clockRolling]);

  const next = nextMeterMode(mode, sequence);
  const settleClock = useCallback(() => {
    setNow(Date.now());
    setMode((current) =>
      current.clockRolling ? { ...current, clockRolling: false } : current
    );
  }, []);
  return (
    <div className={home ? "tag-paper" : "record-meter"}>
      {home && (
        <>
          <span className="tag-stock scoop" aria-hidden="true" />
          <h2 className="caps">Evidence tag</h2>
        </>
      )}
      <DivergenceMeter
        mode={mode}
        value={value}
        from={from}
        size={home ? "large" : "small"}
        sound
        live={mode === "Lab time" && !clockRolling}
        sequence={sequence}
        liveTarget={clockRolling ? liveLabTime : undefined}
        onSettled={clockRolling ? settleClock : undefined}
      />
      <p className="tag-caption" aria-live="polite">
        {record && mode === "Worldline"
          ? "Worldline of this record"
          : "Mode: " + captions[mode]}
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
        aria-label={`Switch meter to ${next.mode}`}
        data-sfx="custom"
        onClick={() => {
          setFrom(undefined);
          setNow(Date.now());
          setMode(next);
        }}
      />
    </div>
  );
}
