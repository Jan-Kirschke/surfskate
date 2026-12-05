import Link from "next/link";

export default function ImpressumPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10 text-slate-200">
      <Link href="/" className="text-sm text-sky-400 hover:underline">
        ← Zurück zur Karte / Back to map
      </Link>
      <h1 className="mt-4 text-2xl font-bold text-white">Impressum</h1>
      <p className="mt-3 text-sm text-slate-400">
        Angaben gemäß § 5 DDG (Platzhalter — vor öffentlichem Launch mit realen Betreiberdaten
        ausfüllen):
      </p>
      <div className="mt-4 space-y-2 rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-sm">
        <p>[Vorname Nachname / Betreiber]</p>
        <p>[Straße Hausnummer, PLZ Köln]</p>
        <p>E-Mail: [kontakt@example.de]</p>
      </div>
    </main>
  );
}
