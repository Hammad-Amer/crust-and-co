"use client";

import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { motion, useReducedMotion } from "motion/react";
import DealBadge from "@/components/builder/DealBadge";
import CartSummary from "@/components/cart/CartSummary";
import { DEALS, DELIVERY_FEE_CENTS, FREE_DELIVERY_FROM_CENTS } from "@/lib/catalog";
import {
  FIELD_ORDER,
  ORDER_NUMBER,
  fieldErrorsFromIssues,
  validateCheckout,
  type CheckoutDraft,
  type CheckoutField,
  type FieldErrors,
  type Fulfilment,
} from "@/lib/checkout";
import { itemName } from "@/lib/item-name";
import { describe, formatPrice, orderTotals } from "@/lib/pricing";
import { uuid } from "@/lib/uuid";
import { cartLines, useCart, useCartHydrated } from "@/store/cart";

const EMPTY: CheckoutDraft = { name: "", phone: "", fulfilment: "pickup", address: "", note: "" };
const FAILED = "Couldn't place your order — please try again.";
const TIMEOUT_MS = 15_000;

type FieldEl = HTMLInputElement | HTMLTextAreaElement;

function timeoutSignal(ms: number): AbortSignal | undefined {
  return typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
    ? AbortSignal.timeout(ms)
    : undefined;
}

/**
 * Checkout: details, pickup or delivery, note, and the order with its total. Validates with the server's schema,
 * posts once (a ref guards double taps; one clientOrderId per visit makes retries idempotent) and moves to the
 * confirmation. Cache Components keeps this page mounted but hidden after leaving, so the per-visit refs reset
 * when it is shown again and the transient state resets when it is hidden.
 */
export default function CheckoutPage() {
  const router = useRouter();
  const hydrated = useCartHydrated();
  const items = useCart((s) => s.items);
  const clear = useCart((s) => s.clear);

  const [draft, setDraft] = useState<CheckoutDraft>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [placed, setPlaced] = useState<string | null>(null);

  const idRef = useRef<string | null>(null);
  const inFlightRef = useRef(false);
  const placedRef = useRef(false);
  const fields = useRef<Partial<Record<CheckoutField, FieldEl | null>>>({});

  // A new visit gets a new order id and a clean slate; leaving clears the spinner, failure and "placed" states.
  // Both ends reset, because a request can finish after the page was hidden (and set "placed" while hidden).
  useLayoutEffect(() => {
    if (!inFlightRef.current) {
      idRef.current = null;
      placedRef.current = false;
      setPending(false);
      setFailure(null);
      setPlaced(null);
    }
    return () => {
      if (inFlightRef.current) return;
      setPending(false);
      setFailure(null);
      setPlaced(null);
    };
  }, []);

  const empty = items.length === 0;
  // Only once the saved cart has loaded, and never during the success navigation (the cart was just cleared).
  useEffect(() => {
    if (hydrated && empty && !placedRef.current) router.replace("/cart");
  }, [hydrated, empty, router]);

  const update = <K extends keyof CheckoutDraft>(key: K, value: CheckoutDraft[K]) => {
    const next = { ...draft, [key]: value };
    setDraft(next);
    const shown = FIELD_ORDER.filter((f) => errors[f]);
    if (shown.length === 0) return;
    const result = validateCheckout(next, items);
    const fresh: FieldErrors = result.ok ? {} : result.errors;
    setErrors((prev) => {
      const out = { ...prev };
      for (const f of shown) {
        if (fresh[f]) out[f] = fresh[f];
        else delete out[f];
      }
      return out;
    });
  };

  const showErrors = (errs: FieldErrors) => {
    const { form, ...byField } = errs;
    flushSync(() => {
      setErrors(byField);
      setFailure(form ?? null);
    });
    const first = FIELD_ORDER.find((f) => byField[f]);
    if (first) fields.current[first]?.focus();
  };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Synchronous guard: a second tap in the same frame sees this before any re-render disables the button.
    if (inFlightRef.current || placedRef.current) return;
    inFlightRef.current = true;

    idRef.current ??= uuid();
    const result = validateCheckout(draft, items, idRef.current);
    if (!result.ok) {
      inFlightRef.current = false;
      showErrors(result.errors);
      return;
    }

    setPending(true);
    setFailure(null);
    setErrors({});
    let serverErrors: FieldErrors | null = null;
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(result.data),
        signal: timeoutSignal(TIMEOUT_MS),
      });
      const body: unknown = await res.json().catch(() => null);
      const record = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
      if (res.status === 201 && typeof record.number === "string" && ORDER_NUMBER.test(record.number)) {
        const number = record.number;
        placedRef.current = true; // before clear(): the empty cart must not redirect to /cart
        inFlightRef.current = false;
        flushSync(() => setPlaced(number));
        clear();
        router.replace(`/order/${number}`);
        return;
      }
      if (res.status === 400) serverErrors = fieldErrorsFromIssues(record.issues);
    } catch {
      // Network failure or timeout: the same clientOrderId is reused on retry, so it can't order twice.
    }

    inFlightRef.current = false;
    setPending(false);
    if (serverErrors && FIELD_ORDER.some((f) => serverErrors[f])) showErrors(serverErrors);
    else setFailure(serverErrors?.form ?? FAILED);
  };

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 pb-[calc(9rem+env(safe-area-inset-bottom))] pt-2 lg:px-8 lg:pb-12 lg:pt-6">
      <h1 className="font-display text-[2.25rem] italic leading-tight text-espresso md:text-[2.75rem]">Checkout</h1>
      {placed ? (
        <PlacedNotice number={placed} />
      ) : !hydrated || empty ? (
        <CheckoutSkeleton />
      ) : (
        <form
          noValidate
          onSubmit={onSubmit}
          className="mt-4 lg:grid lg:grid-cols-[minmax(0,1fr)_23rem] lg:items-start lg:gap-14"
        >
          <div>
            <TestOrderBanner />

            <div className="mt-6 grid gap-5">
              <TextField
                label="Name"
                error={errors.name}
                render={(props) => (
                  <input
                    {...props}
                    ref={(el) => {
                      fields.current.name = el;
                    }}
                    type="text"
                    autoComplete="name"
                    maxLength={60}
                    value={draft.name}
                    onChange={(e) => update("name", e.target.value)}
                  />
                )}
              />
              <TextField
                label="Phone"
                hint="Only used if we need to reach you about this order."
                error={errors.phone}
                render={(props) => (
                  <input
                    {...props}
                    ref={(el) => {
                      fields.current.phone = el;
                    }}
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    maxLength={20}
                    value={draft.phone}
                    onChange={(e) => update("phone", e.target.value)}
                  />
                )}
              />

              <FulfilmentToggle value={draft.fulfilment} onChange={(v) => update("fulfilment", v)} />

              {draft.fulfilment === "delivery" && (
                <Reveal>
                  <TextField
                    label="Delivery address"
                    error={errors.address}
                    render={(props) => (
                      <textarea
                        {...props}
                        ref={(el) => {
                          fields.current.address = el;
                        }}
                        rows={3}
                        autoComplete="street-address"
                        maxLength={200}
                        value={draft.address}
                        onChange={(e) => update("address", e.target.value)}
                      />
                    )}
                  />
                </Reveal>
              )}

              <TextField
                label="Note for the kitchen"
                optional
                error={errors.note}
                render={(props) => (
                  <textarea
                    {...props}
                    ref={(el) => {
                      fields.current.note = el;
                    }}
                    rows={2}
                    maxLength={300}
                    placeholder="Allergies, extra napkins"
                    value={draft.note}
                    onChange={(e) => update("note", e.target.value)}
                  />
                )}
              />
            </div>
          </div>

          <aside
            aria-label="Your order"
            className="mt-8 rounded-[1.75rem] bg-surface/55 p-5 lg:sticky lg:top-16 lg:mt-0 lg:p-6"
          >
            <h2 className="font-display text-[1.5rem] italic leading-tight text-espresso">Your order</h2>
            <OrderLines />
            <div className="mt-4 border-t border-espresso/12 pt-4">
              <CartSummary fulfilment={draft.fulfilment} />
            </div>
            <PlaceOrderBar fulfilment={draft.fulfilment} pending={pending} failure={failure} />
          </aside>
        </form>
      )}
    </main>
  );
}

function TestOrderBanner() {
  return (
    <p className="flex items-start gap-3 rounded-2xl border border-basil/25 bg-basil/8 px-4 py-3 font-body text-[0.9375rem] leading-snug text-basil">
      <svg aria-hidden viewBox="0 0 20 20" className="mt-0.5 size-4.5 shrink-0 fill-none stroke-current" strokeWidth={1.7}>
        <circle cx="10" cy="10" r="7.5" />
        <path d="M10 9v5M10 6.2v.1" strokeLinecap="round" />
      </svg>
      <span>
        <strong className="font-semibold">Test order — no payment is taken.</strong> Your order is saved so you
        can see it confirmed, and nothing is charged.
      </span>
    </p>
  );
}

const INPUT =
  "block w-full rounded-2xl border bg-cream px-4 py-3 font-body text-base text-espresso placeholder:text-espresso/45 transition-colors focus:outline-2 focus:outline-offset-2 focus:outline-tomato motion-reduce:transition-none";

interface FieldProps {
  id: string;
  className: string;
  "aria-invalid": true | undefined;
  "aria-describedby": string | undefined;
}

/** A labelled input or textarea with its hint and, after a failed submit, its error in tomato. */
function TextField({
  label,
  hint,
  optional,
  error,
  render,
}: {
  label: string;
  hint?: string;
  optional?: boolean;
  error?: string;
  render: (props: FieldProps) => ReactNode;
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : "", error ? errorId : ""].filter(Boolean).join(" ") || undefined;

  return (
    <div>
      <label htmlFor={id} className="block font-body text-[0.9375rem] font-medium text-espresso">
        {label}
        {optional && <span className="font-normal text-espresso/60"> (optional)</span>}
      </label>
      {hint && (
        <p id={hintId} className="mt-0.5 font-body text-[0.8125rem] text-espresso/65">
          {hint}
        </p>
      )}
      <div className="mt-2">
        {render({
          id,
          className: `${INPUT} ${error ? "border-tomato" : "border-espresso/20 hover:border-espresso/40"}`,
          "aria-invalid": error ? true : undefined,
          "aria-describedby": describedBy,
        })}
      </div>
      {error && (
        <p id={errorId} className="mt-1.5 flex items-center gap-1.5 font-body text-sm font-medium text-tomato">
          <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 shrink-0 fill-current">
            <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm-.75 3.5h1.5v4.75h-1.5V4.5Zm0 6h1.5V12h-1.5v-1.5Z" />
          </svg>
          {error}
        </p>
      )}
    </div>
  );
}

/** Fades the address in when delivery is picked (transform and opacity only; instant with reduced motion). */
function Reveal({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion() ?? false;
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

const FULFILMENT_OPTIONS: { id: Fulfilment; label: string; hint: string }[] = [
  { id: "pickup", label: "Pickup", hint: "Free" },
  {
    id: "delivery",
    label: "Delivery",
    hint: `${formatPrice(DELIVERY_FEE_CENTS)}, free from ${formatPrice(FREE_DELIVERY_FROM_CENTS)}`,
  },
];

/** Pickup or delivery as a two-segment radio group; the dark pill slides to the chosen one. */
function FulfilmentToggle({ value, onChange }: { value: Fulfilment; onChange: (v: Fulfilment) => void }) {
  const id = useId();
  const reduce = useReducedMotion() ?? false;

  return (
    <fieldset>
      <legend className="font-body text-[0.9375rem] font-medium text-espresso">Pickup or delivery</legend>
      <div className="mt-2 grid grid-cols-2 gap-1 rounded-[1.375rem] bg-surface p-1">
        {FULFILMENT_OPTIONS.map((o) => {
          const selected = value === o.id;
          return (
            <label
              key={o.id}
              className="relative flex min-h-14 cursor-pointer flex-col items-center justify-center rounded-[1.125rem] px-2 py-2 text-center has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-tomato"
            >
              <input
                type="radio"
                name={`${id}-fulfilment`}
                value={o.id}
                checked={selected}
                onChange={() => onChange(o.id)}
                className="sr-only"
              />
              {selected && (
                <motion.span
                  aria-hidden
                  layoutId={`${id}-pill`}
                  transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 40 }}
                  className="absolute inset-0 rounded-[1.125rem] bg-espresso shadow-[0_8px_18px_-12px_rgb(42_26_18/0.9)]"
                />
              )}
              <span
                className={`relative font-body text-base font-semibold transition-colors motion-reduce:transition-none ${selected ? "text-cream" : "text-espresso"}`}
              >
                {o.label}
              </span>
              <span
                className={`relative font-body text-xs transition-colors motion-reduce:transition-none ${selected ? "text-cream/75" : "text-espresso/65"}`}
              >
                {o.hint}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** The cart, read-only: name, quantity, summary, deal and line total. */
function OrderLines() {
  const items = useCart((s) => s.items);
  return (
    <ul className="mt-3 divide-y divide-espresso/10">
      {cartLines(items).map((line) => {
        const each = line.unitCents - line.discountCents;
        return (
          <li key={line.id} className="py-3">
            <div className="flex items-baseline justify-between gap-3 font-body text-[0.9375rem]">
              <p className="font-medium text-espresso">
                {itemName(line.config)}
                {line.quantity > 1 && <span className="tabular-nums text-espresso/65"> × {line.quantity}</span>}
              </p>
              <p className="shrink-0 tabular-nums">{formatPrice(each * line.quantity)}</p>
            </div>
            <p className="mt-0.5 font-body text-[0.8125rem] leading-snug text-espresso/70">{describe(line.config)}</p>
            {line.dealApplied && line.dealId && (
              <div className="mt-2">
                <DealBadge title={DEALS[line.dealId].title} savingsCents={line.discountCents * line.quantity} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Place order. On phones it is pinned to the bottom with the total; from 1024 px it sits in the summary
 * (which shows the total itself).
 */
function PlaceOrderBar({
  fulfilment,
  pending,
  failure,
}: {
  fulfilment: Fulfilment;
  pending: boolean;
  failure: string | null;
}) {
  const items = useCart((s) => s.items);
  const { totalCents } = orderTotals(cartLines(items), fulfilment);

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-espresso/10 bg-cream/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:static lg:mt-5 lg:border-0 lg:bg-transparent lg:pb-0 lg:backdrop-blur-none">
      <div className="mx-auto max-w-5xl px-5 py-3 lg:p-0">
        {failure && (
          <p role="alert" className="mb-2.5 font-body text-sm font-medium text-tomato">
            {failure}
          </p>
        )}
        <div className="flex items-center gap-4">
          <div className="min-w-0 font-body lg:hidden">
            <p className="text-xs text-espresso/70">Total</p>
            <p className="font-display text-2xl italic leading-tight tabular-nums text-espresso">
              {formatPrice(totalCents)}
            </p>
          </div>
          <button
            type="submit"
            disabled={pending}
            aria-busy={pending || undefined}
            className="ml-auto inline-flex h-12 min-w-40 shrink-0 items-center justify-center gap-2 rounded-full bg-tomato px-6 font-body text-base font-semibold text-cream shadow-[0_10px_24px_-12px_rgb(200_54_31/0.9)] transition-[transform,background-color] duration-150 hover:bg-[#b02f1b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-espresso active:scale-[0.97] disabled:cursor-wait disabled:opacity-70 disabled:hover:bg-tomato motion-reduce:transition-none motion-reduce:active:scale-100 lg:ml-0 lg:w-full"
          >
            {pending && (
              <span
                aria-hidden
                className="size-4 animate-spin rounded-full border-2 border-cream/40 border-t-cream motion-reduce:animate-none"
              />
            )}
            {pending ? "Placing…" : "Place order"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Shown for the moment between a placed order and its confirmation page. */
function PlacedNotice({ number }: { number: string }) {
  return (
    <div role="status" className="mt-10 flex flex-col items-center text-center">
      <p className="font-display text-[1.75rem] italic leading-tight text-espresso">Order {number} placed</p>
      <p className="mt-1.5 font-body text-[0.9375rem] text-espresso/70">Opening your order…</p>
    </div>
  );
}

/** Neutral placeholder while the saved cart loads (and while an empty cart is sent back to /cart). */
function CheckoutSkeleton() {
  return (
    <div aria-busy="true" className="mt-4 lg:grid lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-14">
      <span className="sr-only">Loading checkout</span>
      <div aria-hidden>
        <div className="h-14 rounded-2xl bg-surface/70" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="mt-6">
            <div className="h-4 w-24 rounded-full bg-surface" />
            <div className="mt-2.5 h-12 rounded-2xl bg-surface/70" />
          </div>
        ))}
      </div>
      <div aria-hidden className="mt-8 h-64 rounded-[1.75rem] bg-surface/55 lg:mt-0" />
    </div>
  );
}
