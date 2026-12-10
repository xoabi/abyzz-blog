import { stanceLabels, type Stance } from "@/lib/takes";

export function StanceStamp({ stance }: { stance: Stance }) {
  return (
    <span className="stance-stamp scoop" data-stance={stance}>
      {stanceLabels[stance]}
    </span>
  );
}
