// Star rating shown as ★★★★☆.
export function Stars({ rating, className = "" }: { rating: number; className?: string }) {
  const full = Math.round(rating);
  return (
    <span className={`text-amber-500 ${className}`} aria-label={`${rating} out of 5 stars`}>
      {"★".repeat(full)}
      <span className="text-zinc-300">{"★".repeat(5 - full)}</span>
    </span>
  );
}
