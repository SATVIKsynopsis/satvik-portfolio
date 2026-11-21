import type { Metadata } from "next";
import { Suspense } from "react";
import LoginForm from "@/components/blog/admin/LoginForm";
import { authConfigured } from "@/lib/blog/auth";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-subtle px-5">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-bg p-8 shadow-lift">
        <p className="text-xl font-bold tracking-tight text-fg">
          Notes<span className="text-accent">.</span> <span className="font-normal text-muted">admin</span>
        </p>
        <p className="mt-1 text-sm text-muted">Sign in to write and publish.</p>
        {authConfigured() ? (
          <Suspense>
            <LoginForm />
          </Suspense>
        ) : (
          <div className="mt-6 rounded-lg border border-accent p-4 text-sm leading-relaxed text-fg">
            Admin access isn’t configured. Set <code className="font-mono text-accent">ADMIN_PASSWORD</code> in your environment (see{" "}
            <code className="font-mono">.env.example</code>) and restart the server.
          </div>
        )}
      </div>
    </div>
  );
}
