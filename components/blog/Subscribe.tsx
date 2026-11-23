"use client";

import { forwardRef, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { I } from "./icons";
import { Spinner } from "./ui";

type Status = "idle" | "loading" | "success" | "already" | "invalid" | "error";

type Props = {
  /** Where the form lives; recorded (as a count, never with the email) for Insights. */
  source: "article" | "home" | "footer";
  postId?: string;
  heading?: string;
  blurb?: string;
  /** "card" = boxed block (article end, homepage); "compact" = single row without heading. */
  variant?: "card" | "compact";
  className?: string;
};

const BLURB = "Get new posts on compilers and systems in your inbox. No spam, unsubscribe anytime.";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Newsletter signup (Buttondown, via /api/blog/subscribe so the API key stays on the server). */
export default function Subscribe({ source, postId, heading = "Get the next post by email", blurb = BLURB, variant = "card", className }: Props) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const honeypot = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);

  const fail = (s: "invalid" | "error", text: string) => {
    setStatus(s);
    setMessage(text);
    if (s === "invalid") input.current?.focus();
  };

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (status === "loading") return;
    const value = email.trim();
    if (!EMAIL.test(value)) return fail("invalid", "Please enter a valid email address.");
    setStatus("loading");
    setMessage("");
    try {
      const res = await fetch("/api/blog/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: value, source, postId, company: honeypot.current?.value ?? "" }),
      });
      const data = (await res.json().catch(() => ({}))) as { status?: string; error?: string };
      if (data.status === "pending") {
        setStatus("success");
        setMessage("Check your inbox to confirm your subscription.");
        setEmail("");
      } else if (data.status === "already") {
        setStatus("already");
        setMessage("You’re already subscribed. If you haven’t confirmed yet, look for the confirmation email in your inbox.");
      } else if (data.status === "invalid") fail("invalid", data.error || "Please enter a valid email address.");
      else fail("error", data.error || "Something went wrong. Please try again.");
    } catch {
      fail("error", "Couldn’t reach the server. Check your connection and try again.");
    }
  }

  const done = status === "success" || status === "already";
  // The form (and its focused button) is replaced on success: move focus to the confirmation.
  useEffect(() => {
    if (done) doneRef.current?.focus();
  }, [done]);
  const invalid = status === "invalid";
  const msgId = `${id}-msg`;

  const form = (
    <form onSubmit={onSubmit} noValidate className={cn("w-full", variant === "card" && "mt-5")}>
      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor={`${id}-email`} className="sr-only">
          Email address
        </label>
        <input
          ref={input}
          id={`${id}-email`}
          type="email"
          name="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          placeholder="you@example.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (status === "invalid" || status === "error") setStatus("idle");
          }}
          aria-invalid={invalid || undefined}
          aria-describedby={msgId}
          disabled={status === "loading"}
          className={cn(
            "h-11 w-full min-w-0 shrink-0 rounded-lg sm:w-auto sm:flex-1 sm:shrink border bg-bg px-3.5 text-[0.9375rem] text-fg placeholder:text-muted transition-colors focus:border-fg focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] disabled:opacity-60",
            invalid ? "border-accent" : "border-line",
          )}
        />
        {/* Honeypot: hidden from people and assistive tech; bots that fill every field get ignored. */}
        <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>
            Company
            <input ref={honeypot} type="text" name="company" tabIndex={-1} autoComplete="off" defaultValue="" />
          </label>
        </div>
        <button
          type="submit"
          disabled={status === "loading"}
          aria-disabled={status === "loading"}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-fg px-5 text-[0.9375rem] font-semibold text-bg transition-colors hover:bg-accent disabled:cursor-wait disabled:opacity-70"
        >
          {status === "loading" ? <Spinner /> : <I.Mail className="h-4 w-4" />}
          {status === "loading" ? "Subscribing…" : "Subscribe"}
        </button>
      </div>
      <p
        id={msgId}
        aria-live="polite"
        aria-atomic="true"
        className={cn("mt-2 min-h-[1.25rem] text-[0.8125rem] leading-snug", invalid || status === "error" ? "font-medium text-accent" : "text-muted")}
      >
        {message}
      </p>
    </form>
  );

  if (variant === "compact") {
    return (
      <div className={cn("relative", className)}>
        <p className="mb-2 text-sm text-muted">{blurb}</p>
        {done ? <Done ref={doneRef} status={status} message={message} /> : form}
        <Announce text={done ? message : ""} />
      </div>
    );
  }

  return (
    <section aria-labelledby={`${id}-title`} className={cn("relative rounded-xl border border-line bg-subtle p-5 sm:p-7", className)}>
      <div className="flex items-start gap-3">
        <span aria-hidden className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bg text-accent ring-1 ring-inset ring-line">
          <I.Mail className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="font-serif text-xl font-semibold leading-snug tracking-tight text-fg sm:text-[1.375rem]">
            {heading}
          </h2>
          <p className="mt-1 text-[0.9375rem] leading-relaxed text-muted">{blurb}</p>
        </div>
      </div>
      {done ? <Done ref={doneRef} status={status} message={message} className="mt-5" /> : form}
      <Announce text={done ? message : ""} />
    </section>
  );
}

/** Always mounted, so screen readers announce the confirmation when it appears. */
const Announce = ({ text }: { text: string }) => (
  <p className="sr-only" role="status" aria-live="polite">
    {text}
  </p>
);

const Done = forwardRef<HTMLDivElement, { status: Status; message: string; className?: string }>(function Done({ status, message, className }, ref) {
  return (
    <div ref={ref} tabIndex={-1} className={cn("flex items-start gap-2.5 rounded-lg border border-line bg-bg px-4 py-3 focus:outline-none", className)}>
      <I.Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--st-pub)]" />
      <p className="text-[0.9375rem] leading-snug text-fg">
        <strong className="font-semibold">{status === "success" ? "Almost there!" : "You’re on the list."}</strong> {message}
      </p>
    </div>
  );
});
