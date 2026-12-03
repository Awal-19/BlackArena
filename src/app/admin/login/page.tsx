"use client";

import React, { Suspense, useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/admin";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error?.message || "Invalid credentials.");
        setLoading(false);
        return;
      }

      router.push(nextPath.startsWith("/admin") ? nextPath : "/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex items-center justify-center bg-transparent px-4">
      <div className="w-full max-w-md liquid-glass rounded-3xl p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 mx-auto rounded-full overflow-hidden border border-gold/40 bg-obsidian">
            <Image
              src="/logo.jpg"
              alt="BlackArena logo"
              width={64}
              height={64}
              priority
              className="w-full h-full object-cover"
            />
          </div>
          <h1 className="font-display text-2xl font-bold tracking-[0.15em]">
            BLACK<span className="text-gold">ARENA</span>
          </h1>
          <p className="text-xs uppercase tracking-widest text-ash">
            Owner Administration Sign In
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3 bg-red-500/10 border border-red-500/40 text-xs text-red-300"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs font-semibold uppercase tracking-wider text-ash mb-1.5"
            >
              Owner Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@blackarena.gh"
              className="w-full min-h-[46px] px-3.5 bg-obsidian border border-borderline text-alabaster focus:outline-none focus:border-gold"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold uppercase tracking-wider text-ash mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[46px] pl-3.5 pr-11 bg-obsidian border border-borderline text-alabaster focus:outline-none focus:border-gold"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 px-3 flex items-center justify-center text-ash hover:text-alabaster transition-colors cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] rounded-full liquid-btn-primary text-alabaster font-bold text-xs uppercase tracking-wider disabled:opacity-60 cursor-pointer transition-all duration-300"
          >
            {loading ? "Signing In..." : "Sign In to Admin"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh flex items-center justify-center bg-transparent" />
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}

