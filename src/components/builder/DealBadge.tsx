import { formatPrice } from "@/lib/pricing";

export default function DealBadge({ title, savingsCents }: { title: string; savingsCents: number }) {
  return (
    <p className="inline-flex items-center gap-1.5 rounded-full bg-basil px-3 py-1.5 font-body text-sm font-medium text-cream shadow-[0_6px_16px_-8px_rgb(46_107_63/0.8)]">
      <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 fill-current">
        <path d="M8.6 1.2a1.5 1.5 0 0 0-1.1-.45H2.25A1.5 1.5 0 0 0 .75 2.25V7.5c0 .4.16.78.44 1.06l6.25 6.25a1.5 1.5 0 0 0 2.12 0l5.25-5.25a1.5 1.5 0 0 0 0-2.12L8.6 1.2ZM4.5 5.75a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5Z" />
      </svg>
      {title} — save {formatPrice(savingsCents)}
    </p>
  );
}
