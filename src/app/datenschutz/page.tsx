import Link from "next/link";

export default function DatenschutzPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10 text-slate-200">
      <Link href="/" className="text-sm text-sky-400 hover:underline">
        ← Zurück zur Karte / Back to map
      </Link>
      <h1 className="mt-4 text-2xl font-bold text-white">Datenschutz / Privacy</h1>
      <div className="mt-4 space-y-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-sm leading-relaxed text-slate-300">
        <p>
          <strong>Kartenansicht ohne Login:</strong> Das Ansehen von Spots und Shops erfordert kein
          Benutzerkonto. Standortabfragen („Mein Standort“) erfolgen ausschließlich lokal im Browser
          zur Zentrierung der Karte.
        </p>
        <p>
          <strong>Kartenkacheln:</strong> Die Karte lädt Vektorkacheln von OpenFreeMap /
          OpenStreetMap, wodurch Ihre IP-Adresse technisch bedingt an den Kachel-Server übermittelt
          wird.
        </p>
        <p>
          <strong>Beiträge &amp; Login:</strong> Bei Anmeldung per Magic-Link (Supabase) wird Ihre
          E-Mail-Adresse ausschließlich zur Authentifizierung gespeichert und niemals öffentlich
          angezeigt. Öffentlich sichtbar ist nur Ihr gewählter Nickname.
        </p>
      </div>
    </main>
  );
}
