import { copy } from "@/lib/copy";
import { percent } from "@/lib/format";

export function Glance({
  buckets,
  total,
}: {
  buckets: { id: string; label: string; count: number; color: string }[];
  total: number;
}) {
  let cursor = 0;
  const safe = Math.max(total, 1);
  const stops =
    total === 0
      ? "#e7e1d6 0% 100%"
      : buckets
          .map((bucket) => {
            const start = (cursor / safe) * 100;
            cursor += bucket.count;
            const end = (cursor / safe) * 100;
            return `${bucket.color} ${start}% ${end}%`;
          })
          .join(", ");

  return (
    <section className="card p-4" aria-labelledby="glance-title">
      <h2 id="glance-title" className="font-display text-2xl">
        {copy.glance}
      </h2>
      <div className="mt-4 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <div className="donut" style={{ background: `conic-gradient(${stops})` }} aria-hidden>
          <div className="donut-hole">
            <span className="nums font-display text-3xl">{total}</span>
            <span className="text-xs text-[var(--ink-soft)]">{copy.glanceTotal}</span>
          </div>
        </div>
        <ul className="w-full space-y-2 text-sm">
          {buckets.map((bucket) => (
            <li key={bucket.id} className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: bucket.color }} aria-hidden />
              <span className="flex-1">{bucket.label}</span>
              <span className="nums">{bucket.count}</span>
              <span className="nums w-10 text-right text-[var(--ink-soft)]">{percent(bucket.count, total)}%</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
