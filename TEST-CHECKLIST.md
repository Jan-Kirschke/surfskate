# Surfskate – manueller iPhone-Test

Pro Test abhaken oder Fehler notieren. Gerät/iOS: __________ · TestFlight-Build: __________ · Datum: __________

Nur im Stand bedienen. Für Veröffentlichung und Löschtests Testdaten verwenden; keine Route direkt an der Privatadresse starten/stoppen. Start und Ende werden mitveröffentlicht. Konto-Löschung nur mit einem entbehrlichen Testkonto prüfen.

## 1. Installation und Oberfläche (5 Minuten)
- [ ] Neuesten Build aus TestFlight installieren; Buildnummer notieren. Das neue Logo ist erst in einem Build nach der Logo-Änderung enthalten.
- [ ] Auf dem Homescreen erscheint das neue Bild als Icon; App-Name ist „Surfskate“.
- [ ] Kaltstart: Startbildschirm zeigt das neue Logo, danach erscheint die Karte ohne dauerhaft weißen Bildschirm.
- [ ] Karte füllt das Display; keine abgeschnittenen Buttons an Notch, Statusleiste oder Home-Indikator.
- [ ] Mit offenem Menü/Formular zwischen Hoch- und Querformat wechseln: kein seitliches Scrollen, Karte passt sich an, Schließen bleibt erreichbar.
- [ ] Bildschirmtastatur öffnen/schließen: aktives Feld sichtbar, Formularaktionen durch Scrollen erreichbar, Eingaben bleiben erhalten.
- [ ] Optional am Rechner: Browserfenster von schmal bis Desktop vergrößern; Liste und Dialoge passen sich an.
- [ ] Karte verschieben/zoomen, Tour antippen und Liste öffnen/schließen. Keine festhängende Oberfläche.
- [ ] Menü, Hilfe, Impressum und Datenschutz öffnen; danach zurück zur Karte.
- [ ] DE/EN umschalten; Auswahl bleibt nach erneutem Start erhalten.

## 2. Standort, Suche und Filter (5 Minuten)
- [ ] Standort zunächst verweigern: verständlicher Fehler, Karte und Menü bleiben bedienbar.
- [ ] Standort in iOS erlauben und „Genauer Standort“ einschalten: „Mein Standort“ zentriert plausibel.
- [ ] Vorhandene Tour/Region suchen; Ergebnis in Karte und Liste öffnen.
- [ ] Tour-Typ, glatter Asphalt, Regensicherheit und Beleuchtung einzeln filtern und zurücksetzen.
- [ ] Kartenausschnitt ohne Touren testen: verständlicher Leerzustand statt Fehler.
- [ ] Shops ein-/ausblenden und einen vorhandenen Shop öffnen.

## 3. Echte GPS-Aufnahme draußen (10–15 Minuten) – wichtigster Test
- [ ] Ohne Anmeldung REC starten: Datenschutzhinweis bestätigen; erst nach GPS-Empfang losgehen/fahren.
- [ ] Etwa 200–500 Meter auf bekanntem Weg zurücklegen. Linie folgt ungefähr dem Weg, Distanz und Zeit steigen plausibel.
- [ ] Etwa eine Minute stillstehen: keine großen Streckensprünge oder unrealistische Geschwindigkeit.
- [ ] PAUSE drücken, ein Stück weitergehen: pausierte Strecke und Zeit zählen nicht mit.
- [ ] WEITER drücken und weitergehen: keine direkte Verbindung quer über die Pause.
- [ ] Quick Pin setzen und Foto hinzufügen: richtiger Punkt und Foto erscheinen später in der Tour.
- [ ] Während aktiver Aufnahme Display 3–5 Minuten sperren und weitergehen: nach Entsperren ist die Strecke auch während der Sperre enthalten.
- [ ] Zu einer anderen App wechseln und zurückkommen: Aufnahme bleibt erhalten, keine doppelte Strecke.
- [ ] STOP drücken: Aufnahme endet und kann gespeichert werden; weitere Bewegung verändert sie nicht.

## 4. Speichern und Wiederherstellung
- [ ] Ohne Login lokal speichern: Titel, Region, Tour-Typ, Asphalt, Regen, Verkehr, Licht, Tags und Notiz setzen.
- [ ] Formular mit geöffneter Tastatur prüfen: Eingabefelder und Speichern bleiben erreichbar; Auswahlen klar erkennbar.
- [ ] Gespeicherte Tour nach vollständigem Schließen und Neustart wieder öffnen: Strecke, Werte, Pins und Foto vorhanden.
- [ ] Flugmodus einschalten (GPS/Standort anlassen), draußen kurz aufnehmen und lokal speichern: kein Datenverlust. Eine vollständig offline verfügbare Karte wird nicht vorausgesetzt.
- [ ] Internet wieder einschalten: lokale Tour bleibt vorhanden und lässt sich nach Login veröffentlichen.
- [ ] Separate Testaufnahme beginnen, App absichtlich wegwischen und neu öffnen: vorhandene Punkte werden wiederhergestellt. Eine lückenlose Weiteraufnahme nach erzwungenem Beenden wird nicht garantiert.
- [ ] VERWERFEN zunächst abbrechen: Aufnahme bleibt. Danach bestätigen: nur diese Testaufnahme verschwindet.

## 5. Login, Veröffentlichung und Teilen
- [ ] Per E-Mail anmelden: Link auf demselben iPhone öffnen; Rückkehr in die App und angemeldeter Zustand funktionieren.
- [ ] App neu starten: Anmeldung bleibt erhalten.
- [ ] Testtour „NUR MIT LINK“ veröffentlichen: Erfolgsmeldung, Tourdaten und Foto korrekt.
- [ ] Teilen öffnen und Link in einem nicht angemeldeten Browser/zweiten Gerät testen: genau diese Tour sichtbar.
- [ ] Link-only-Tour erscheint nicht in der öffentlichen Suche/Liste. Der Link selbst ist weitergebbar, also nicht geheim halten wie ein Passwort.
- [ ] Separate Testtour „ÖFFENTLICH“ veröffentlichen: auf zweitem Gerät ohne Login auffindbar.
- [ ] Eigene veröffentlichte Tour bearbeiten: Änderungen nach erneutem Laden weiterhin vorhanden.
- [ ] Abmelden: keine Bearbeiten-/Löschen-Aktionen für vorherige eigene Online-Touren mehr verfügbar.

## 6. Tourdetails und Aufräumen
- [ ] FOLLOW starten: Route und aktuelle Position sichtbar; FOLLOW BEENDEN funktioniert.
- [ ] Pins öffnen, Foto vergrößern und schließen: richtige Inhalte, Rückkehr zur Tour möglich.
- [ ] GPX und GeoJSON exportieren: Datei lässt sich speichern/teilen und enthält die erwartete Strecke.
- [ ] Fremde Testtour mit zweitem Testkonto melden und Beitragende blockieren; blockierte Inhalte verschwinden nach Laden.
- [ ] Eigene Testtour löschen: Bestätigung erforderlich; danach auch auf zweitem Gerät/über den alten Link nicht mehr abrufbar.
- [ ] Optional zum Schluss: entbehrliches Testkonto löschen. Konto und dessen veröffentlichte Testtouren sind danach nicht mehr verfügbar.

## Fehler melden

- Build, iPhone-Modell, iOS-Version:
- Schritte ab App-Start:
- Erwartet / tatsächlich passiert:
- Screenshot oder Bildschirmaufnahme:
- WLAN/Mobilfunk/Flugmodus, Standortberechtigung, Display gesperrt?:
- Uhrzeit und ungefähre Dauer (besonders bei GPS-Problemen):

Keine privaten Routendaten oder vollständigen Anmelde-/Freigabelinks öffentlich posten.
