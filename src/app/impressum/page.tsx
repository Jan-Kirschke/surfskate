import Link from "next/link";
export default function ImpressumPage(){
 const address=process.env.NEXT_PUBLIC_OPERATOR_ADDRESS;
 return <main className="legal"><Link href="/">← SURFSKATE</Link><h1>Impressum</h1><h2>Angaben gemäß § 5 DDG</h2><p>{process.env.NEXT_PUBLIC_OPERATOR_NAME||"Jan Kirschke"}</p>{address?<p style={{whiteSpace:"pre-line"}}>{address.replace(/\\n/g,"\n")}</p>:<p className="notice">Die ladungsfähige Anschrift ist noch nicht hinterlegt. Diese Entwicklungsfassung ist nicht für einen öffentlichen Launch freigegeben.</p>}<p>E-Mail: <a href={`mailto:${process.env.NEXT_PUBLIC_OPERATOR_EMAIL||"mail@jankirschke.de"}`}>{process.env.NEXT_PUBLIC_OPERATOR_EMAIL||"mail@jankirschke.de"}</a></p><h2>Hinweis zu Touren</h2><p>Touren und Oberflächenangaben stammen von Nutzenden. Zugänglichkeit, Verkehr, Wetter und Belag können sich ändern. Beachte örtliche Regeln und fahre vorausschauend. Surfskate ersetzt keine Prüfung vor Ort.</p></main>;
}
