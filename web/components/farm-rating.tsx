import { Star } from "lucide-react";

type FarmRatingProps = {
  averageRating?: number | null;
  reviewCount?: number;
};

/** Public farm/operator rating shown on batch cards (no user data). */
export function FarmRating({ averageRating, reviewCount }: FarmRatingProps) {
  const count = Number(reviewCount ?? 0);
  const average = typeof averageRating === "number" ? averageRating : null;

  if (count <= 0 || average === null) {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F7F6F1] px-2 py-0.5 text-[11px] font-medium text-[#7A6A52]">
        <Star className="size-3" aria-hidden />
        No reviews yet
      </span>
    );
  }

  return (
    <span
      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FFF8EE] px-2 py-0.5 text-[11px] font-medium text-[#A16207]"
      title={`${average.toFixed(1)} out of 5 from ${count} review${count === 1 ? "" : "s"}`}
    >
      <Star className="size-3 fill-[#D9A441] text-[#D9A441]" aria-hidden />
      <span className="font-semibold text-[#7A4E0B]">{average.toFixed(1)}</span>
      <span className="text-[#A16207]/80">({count})</span>
    </span>
  );
}
