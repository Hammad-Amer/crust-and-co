const STEPS = [
  { title: "Choose", body: "Pick a pizza or a burger, then the size, sauce, cheese and toppings you want." },
  { title: "Watch it build", body: "Every choice lands on the preview as you make it, so you see exactly what you'll get." },
  { title: "Order", body: "Add it to your cart and check out for pickup or delivery." },
];

/** Three-step strip under the deals. A real sequence, so the steps are numbered. */
export default function HowItWorks() {
  return (
    <section aria-labelledby="how-it-works" className="mx-auto w-full max-w-6xl px-6 pb-16 pt-14 lg:px-10 lg:pb-24">
      <h2 id="how-it-works" className="font-display text-[2rem] italic leading-tight text-espresso md:text-[2.5rem]">
        How it works
      </h2>
      <ol className="mt-6 grid gap-6 md:mt-8 md:grid-cols-3 md:gap-10">
        {STEPS.map((step, i) => (
          <li key={step.title} className="flex gap-4 md:flex-col md:gap-3">
            <span
              aria-hidden
              className="grid size-11 shrink-0 place-items-center rounded-full bg-surface font-display text-2xl italic text-tomato"
            >
              {i + 1}
            </span>
            <div>
              <h3 className="font-body text-lg font-semibold text-espresso">{step.title}</h3>
              <p className="mt-1 max-w-[34ch] font-body text-[0.9375rem] leading-relaxed text-espresso/75">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
