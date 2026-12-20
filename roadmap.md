# H!Outz Roadmap

## Offen / Warteschlange
- [ ] **Date-Link nachschärfen** – Ersteller benachrichtigen, sobald das Date geantwortet hat (bisher nur Karte auf der Startseite); Date-Link in der Datenschutzerklärung erwähnen (Vorname + Auswahl des Dates, 7 Tage gültig).
- [ ] **Weltweiter Venue-Import vorbereiten** – Top-100-Europa-Welle als nächste Ausbaustufe nach DACH; Städteliste, Länder-Handling, Budget/Kostenabschätzung und schrittweises Rollout planen.
- [ ] **Google-Fotos für US-Venues (NYC & LA)** – Zurückgestellt: USA-Import auf Nutzerwunsch pausiert; vor einer USA-Erweiterung erneut freigeben lassen.

- [ ] **Speisekarten aktuell halten** – Hinweis auf veraltete Menüdaten (>90 Tage) und Nutzer-Meldungen sind live; offen: Meldungen im Admin auswerten, Partner automatisch zur Aktualisierung anstupsen.

## In Arbeit
- [ ] **Sicherheits-Tiefenscan (20.12.2026): 61 von 77 Befunden behoben, 16 offen** – offen und jeweils Entscheidung nötig:
  - Pro-Funktionen für Partner (Berichte, Auswertungen, Rangliste) werden nur in der Oberfläche gesperrt (3) – wartet auf die Entscheidung, was „Pro" serverseitig bedeutet.
  - Gutschein-Einlösung per Scan: Partner nennt die Nutzer-Kennung selbst (3) – braucht einen vom Nutzer bestätigten Einlöse-Code.
  - Vom Gerät gespeicherte Werte, die Nutzer verfälschen können: Match- und Orts-Bewertungen (3), „Besuch bestätigt" (1) – braucht Berechnung auf dem Server.
  - Bewusst so gebaut, ggf. als akzeptiert markieren: Ortssuche speichert gefundene Orte (3), Fotos für Orte ohne Bild (1), Aufrufzähler geteilter Boards (1), Admin-Login-Link per E-Mail anfordern (1).
  - App veröffentlichen, damit Punkte-Vergabe und Mitarbeiter-QR-Code mit dem neuen Server-Stand zusammenpassen.
- [ ] **Städte-Import abschließen** – Von zuletzt 597 offenen Aufträgen sind die 14 für New York und Los Angeles jetzt pausiert; bestehende US-Orte bleiben erhalten. Die übrigen Importe warten auf erreichbare Overpass-Quellen; der stündliche Lauf setzt automatisch fort. Danach: Abschluss und übersprungene Ortstypen (`tag_skipped`) im Admin prüfen.
- [ ] **Verlässliche OSM-Quelle** – öffentliche Overpass-Server sind für automatisierte Abfragen nur eingeschränkt gedacht; Alternative prüfen (z. B. Geofabrik-Auszüge oder eigener Overpass-Server).
- [ ] **Wikimedia-Foto-Fallback auswerten** (Check in ein paar Tagen, ~Mitte nächster Woche): Trefferquote in `venue_photo_attempts` (Startwert 16.09.: 3 Treffer / 21 Fehlschläge). Falls Quote zu niedrig: Namenserkennung im Worker lockern.

## Erledigt (zur Referenz)
- [x] Date-Link: Ersteller wählt Stimmung, Date wählt ohne Konto über `/d/<code>`, beide sehen bis zu drei gemeinsame Vorschläge
- [x] Fokussierter Kern-Flow: direkter Login/Home-Einstieg, Duo prominent, drei begründete Ergebnisse nach dem kurzen Solo-Flow, Nebenfunktionen optional unter Einstellungen
- [x] DACH-Import für Essen, Kultur, Aktivität, Nightlife abgeschlossen (50 Städte, 65.348 aktive Orte)
- [x] Neue Kategorien Wellness, Natur & Outdoor, Sport & Action importiert, gescored und in den Plan-a-Date-Flow integriert
- [x] Passkey-Anmeldung repariert und Passkey-Liste in den Einstellungen ergänzt
- [x] Login-Redirect-Logik + automatisierte Tests + E2E-Tests
- [x] Error-Boundary/Cache-Reload nach Deploy-Problemen
