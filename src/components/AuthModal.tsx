"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { t } from "@/lib/i18n";
import { isSupabaseConfigured } from "@/lib/supabase";
import { signInDemo, signInMagicLink } from "@/lib/store";
import type { Lang, UserSession } from "@/lib/types";

interface Props {
  lang: Lang;
  onClose: () => void;
  onSignedIn: (user: UserSession) => void;
}

export function AuthModal({ lang, onClose, onSignedIn }: Props) {
  const copy = t(lang);
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!nickname.trim()) return;
    setBusy(true);
    try {
      if (!isSupabaseConfigured) {
        const user = await signInDemo(nickname);
        onSignedIn(user);
        onClose();
      } else {
        await signInMagicLink(email, nickname);
        setSent(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 p-3 sm:items-center">
      <div className="w-full max-w-sm rounded-2xl border border-slate-700/80 bg-slate-900 p-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">{copy.authTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-1.5 text-xs text-slate-400">
          {isSupabaseConfigured ? copy.authSubtitleSupabase : copy.authSubtitleDemo}
        </p>

        {sent ? (
          <div className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-200">
            {copy.magicLinkSent}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-300">
                {copy.nicknameLabel}
              </label>
              <input
                type="text"
                required
                maxLength={24}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder={copy.nicknamePlaceholder}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-sky-400"
              />
            </div>

            {isSupabaseConfigured && (
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  {copy.emailLabel}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.de"
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-sky-400"
                />
              </div>
            )}

            {error && <p className="text-xs text-rose-400">{error}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-sky-500 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-50"
            >
              {isSupabaseConfigured ? copy.sendMagicLink : copy.continueDemo}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
