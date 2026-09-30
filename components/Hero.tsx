import Image from "next/image";
import { organizations, profile } from "@/lib/portfolio";
import { cn } from "@/lib/utils";
import { ExternalIcon } from "./icons";

export default function Hero() {
  const initials = profile.name
    .split(" ")
    .map((w) => w[0])
    .join("");

  return (
    <section id="home" aria-labelledby="hero-heading" className="pb-8 pt-8 lg:pb-12 lg:pt-40">
      <div className="mb-12 grid items-center gap-8 lg:grid-cols-[1fr_400px] lg:gap-24">
        <div className="max-w-[600px]">
          <p className="mb-4 font-bold text-muted">{profile.greeting}</p>
          <h1
            id="hero-heading"
            className="mb-8 text-[clamp(3.5rem,6vw,4.5rem)] font-bold leading-[1.1] tracking-[-0.03em] text-fg"
          >
            <span className="name-reveal relative inline-block font-extrabold">
              {profile.firstName}
              <span aria-hidden className="name-accent absolute bottom-0 left-0 h-1 w-full rounded-sm bg-accent" />
            </span>
          </h1>
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.08em] text-accent">{profile.role}</p>
          <p className="mb-8 text-lg leading-[1.7] text-muted">{profile.tagline}</p>

          <div className="flex flex-wrap gap-4">
            <a
              href={`mailto:${profile.email}`}
              className="inline-block rounded-lg bg-fg px-8 py-4 text-center text-[0.9375rem] font-semibold text-bg transition-all hover:-translate-y-0.5 hover:bg-accent hover:shadow-[0_4px_12px_rgba(0,0,0,0.15)]"
            >
              Get in Touch
            </a>
            {profile.resumeUrl && (
              <a
                href={profile.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border-2 border-line px-8 py-4 text-[0.9375rem] font-semibold text-fg transition-all hover:-translate-y-0.5 hover:border-accent"
              >
                Résumé <ExternalIcon className="h-3 w-3 text-accent" />
              </a>
            )}
            {!profile.resumeUrl && (
              <a
                href="#projects"
                className="inline-flex items-center gap-2 rounded-lg border-2 border-line px-8 py-4 text-[0.9375rem] font-semibold text-fg transition-all hover:-translate-y-0.5 hover:border-accent"
              >
                See my work
              </a>
            )}
          </div>
        </div>

        <div className="order-first flex items-center justify-center lg:order-none">
          {profile.avatar.light ? (
            <div className="relative w-full max-w-[320px] lg:max-w-[400px]">
              <Blob className="absolute left-1/2 top-1/2 w-[92%] -translate-x-1/2 -translate-y-[54%]" />
              <Image
                src={profile.avatar.light}
                alt={profile.name}
                width={1303}
                height={1207}
                priority
                sizes="(min-width: 1024px) 400px, 320px"
                className={cn("relative h-auto w-full", profile.avatar.dark && "dark:hidden")}
              />
              {profile.avatar.dark && (
                <Image
                  src={profile.avatar.dark}
                  alt={profile.name}
                  width={1303}
                  height={1207}
                  priority
                  sizes="(min-width: 1024px) 400px, 320px"
                  className="relative hidden h-auto w-full dark:block"
                />
              )}
            </div>
          ) : (
            <Monogram initials={initials} />
          )}
        </div>
      </div>

      <div className="border-t border-line pt-16 text-center">
        <p className="mb-8 text-[0.8125rem] font-medium uppercase tracking-[0.05em] text-muted">
          Where I&apos;ve contributed
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-5 lg:gap-x-12">
          {organizations.map((org) =>
            org.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={org.name}
                src={org.logo}
                alt={org.name}
                className="h-7 w-auto object-contain opacity-50 grayscale transition hover:opacity-80 hover:grayscale-0 dark:invert"
              />
            ) : (
              <span
                key={org.name}
                className="text-lg font-bold tracking-tight text-fg opacity-40 transition-opacity hover:opacity-80"
              >
                {org.name}
              </span>
            ),
          )}
        </div>
      </div>
    </section>
  );
}

// Organic grey shape behind the avatar; colour follows the theme via --color-blob
function Blob({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" aria-hidden className={className}>
      <path
        fill="var(--color-blob)"
        d="M143.5 22.6c21.8 9.4 32.4 34.7 31.6 57.4-.7 18.2-12.2 25.7-9.8 43.9 2.6 19.6 7.9 38.9-6.4 51.4-16.2 14.2-43.6 6.5-60.3 1.8-19.2-5.4-24.2-25.9-41.5-35.6-18.5-10.4-37.7-19.6-35.2-43.4C24.2 76.5 40.3 58 61.6 55.6c17.2-2 22.6-10.4 33.7-22.6 12.6-13.8 28.1-18.4 48.2-10.4z"
      />
    </svg>
  );
}

// Placeholder until a photo is added in lib/portfolio.ts
function Monogram({ initials }: { initials: string }) {
  return (
    <div className="relative aspect-square w-full max-w-[260px] lg:max-w-[330px]">
      <div className="absolute inset-0 rotate-3 rounded-2xl border border-line bg-subtle" />
      <div className="absolute inset-0 flex items-center justify-center rounded-2xl border border-line bg-bg">
        <span className="text-[clamp(5rem,12vw,8rem)] font-extrabold tracking-[-0.06em] text-fg">
          {initials}
          <span className="text-accent">.</span>
        </span>
      </div>
    </div>
  );
}
