"use client";

import { useState } from "react";
import { profile, socials } from "@/lib/portfolio";
import { cn } from "@/lib/utils";
import { CheckIcon, CopyIcon, FileIcon, GitHubIcon, LinkedInIcon, MailIcon, MediumIcon, XIcon } from "./icons";
import Section from "./Section";

const iconCls =
  "tip flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-subtle hover:text-fg";

const links = [
  { href: socials.github, label: "GitHub", Icon: GitHubIcon },
  { href: socials.linkedin, label: "LinkedIn", Icon: LinkedInIcon },
  { href: socials.x, label: "X / Twitter", Icon: XIcon },
  { href: socials.medium, label: "Blog", Icon: MediumIcon },
].filter((l) => l.href);

export default function Connect() {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <Section id="find-me-online" title="Find Me Online" className="pb-16">
      <p className="mb-6 max-w-xl text-[0.9375rem] leading-relaxed text-muted">
        Open to compiler engineering, Rust systems work, backend roles and open-source collaboration.
      </p>
      <div className="flex flex-wrap items-center gap-4">
        {links.map(({ href, label, Icon }) => (
          <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} data-tip={label} className={iconCls}>
            <Icon className="h-5 w-5" />
          </a>
        ))}

        <div aria-hidden className="h-6 w-px shrink-0 bg-line" />

        <a href={`mailto:${profile.email}`} aria-label="Email" data-tip="Email me" className={iconCls}>
          <MailIcon className="h-5 w-5" />
        </a>
        <button
          type="button"
          onClick={copy}
          aria-label={copied ? "Copied!" : "Copy email address"}
          data-tip={copied ? "Copied!" : "Copy email"}
          className={iconCls}
        >
          {copied ? (
            <CheckIcon className="pop-in h-3.5 w-3.5 text-green-600" />
          ) : (
            <CopyIcon className="h-3.5 w-3.5" />
          )}
        </button>

        {profile.resumeUrl && (
          <>
            <div aria-hidden className="h-6 w-px shrink-0 bg-line" />
            <a
              href={profile.resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                iconCls,
                "w-auto gap-1.5 border-[1.5px] border-accent px-4 text-[0.8125rem] font-semibold text-accent hover:bg-accent hover:text-white",
              )}
              data-tip="View résumé"
            >
              <FileIcon className="h-4 w-4" />
              Résumé
            </a>
          </>
        )}
      </div>
    </Section>
  );
}
