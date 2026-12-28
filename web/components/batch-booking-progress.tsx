type BatchBookingProgressProps = {
  totalKg?: number;
  availableKg?: number;
};

function formatKg(value: number): string {
  return Number(value).toLocaleString("en-BD");
}

export function BatchBookingProgress({ totalKg, availableKg }: BatchBookingProgressProps) {
  const total = Number.isFinite(Number(totalKg)) ? Number(totalKg) : 0;
  const availableRaw = Number.isFinite(Number(availableKg)) ? Number(availableKg) : 0;
  const available = Math.max(0, Math.min(availableRaw, total > 0 ? total : availableRaw));
  const booked = total > 0 ? Math.max(0, total - available) : 0;
  const isSoldOut = total > 0 && available <= 0;
  const progress = total > 0 ? Math.min(100, Math.max(0, (booked / total) * 100)) : 0;
  const shownProgress = isSoldOut ? 100 : progress;

  return (
    <div className="mt-3">
      <div className="flex items-center justify-between gap-3 text-[11px]">
        <span className="font-medium text-[#7A5A2A]">
          {formatKg(booked)} kg booked
        </span>
        <span className={isSoldOut ? "font-semibold text-[#B42318]" : "font-medium text-[#5F7A67]"}>
          {isSoldOut ? "0 kg left" : `${formatKg(available)} kg left`}
        </span>
      </div>

      <div
        className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#DCEADF] ring-1 ring-inset ring-[#C9DACA]"
        role="progressbar"
        aria-label="Batch booking progress"
        aria-valuenow={Math.round(shownProgress)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-[linear-gradient(90deg,#D9A441_0%,#C88A2B_100%)] transition-[width] duration-300"
          style={{ width: `${shownProgress}%` }}
        />
      </div>
    </div>
  );
}
