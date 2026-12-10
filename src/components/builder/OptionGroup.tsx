import { useId, type ReactNode } from "react";

export default function OptionGroup({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section role="group" aria-labelledby={id} className="py-4">
      <div className="mb-3 flex items-baseline gap-3">
        <h2 id={id} className="font-display text-[1.375rem] italic leading-none text-espresso">
          {title}
        </h2>
        {hint && <p className="font-body text-sm text-espresso/70">{hint}</p>}
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  );
}
