# H!Outz Roadmap

## Offen / Warteschlange
- [ ] **Weltweiter Venue-Import vorbereiten** – Top-100-Europa-Welle als nächste Ausbaustufe nach DACH; Städteliste, Länder-Handling, Budget/Kostenabschätzung und schrittweises Rollout planen.
- [ ] **Google-Fotos für US-Venues (NYC & LA)** – Nach dem kostenlosen OSM-Import echte Fotos über Google Places nachziehen; Kosten steuern: nur Top-bewertete Orte (z. B. Rating ≥ 4,0) anreichern.

- [ ] **Speisekarten aktuell halten** – Hinweis auf veraltete Menüdaten (>90 Tage) und Nutzer-Meldungen sind live; offen: Meldungen im Admin auswerten, Partner automatisch zur Aktualisierung anstupsen.

## In Arbeit
- [ ] **Städte-Import abschließen (597 Aufträge)** – 287 neue Aufträge (41 deutsche Großstädte) plus 310 Wiederholungen für DE/AT/US, die leere Antworten der Schweizer Quelle erhalten hatten. Wartet darauf, dass die freien Overpass-Quellen wieder antworten (15.12. alle gestört); stündlicher Lauf setzt automatisch fort. Danach: Abschluss und übersprungene Ortstypen (`tag_skipped`) im Admin prüfen.
- [ ] **Verlässliche OSM-Quelle** – öffentliche Overpass-Server sind für automatisierte Abfragen nur eingeschränkt gedacht; Alternative prüfen (z. B. Geofabrik-Auszüge oder eigener Overpass-Server).
- [ ] **Wikimedia-Foto-Fallback auswerten** (Check in ein paar Tagen, ~Mitte nächster Woche): Trefferquote in `venue_photo_attempts` (Startwert 16.09.: 3 Treffer / 21 Fehlschläge). Falls Quote zu niedrig: Namenserkennung im Worker lockern.

## Erledigt (zur Referenz)
- [x] Fokussierter Kern-Flow: direkter Login/Home-Einstieg, Duo prominent, drei begründete Ergebnisse nach dem kurzen Solo-Flow, Nebenfunktionen optional unter Einstellungen
- [x] DACH-Import für Essen, Kultur, Aktivität, Nightlife abgeschlossen (50 Städte, 65.348 aktive Orte)
- [x] Neue Kategorien Wellness, Natur & Outdoor, Sport & Action importiert, gescored und in den Plan-a-Date-Flow integriert
- [x] Passkey-Anmeldung repariert und Passkey-Liste in den Einstellungen ergänzt
- [x] Login-Redirect-Logik + automatisierte Tests + E2E-Tests
- [x] Error-Boundary/Cache-Reload nach Deploy-Problemen
