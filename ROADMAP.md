# Roadmap

- [x] 0.1 — CLI i katalog snów.
- [x] 0.2 — Astro: lista i widok snów (lokalny build zweryfikowany).
- [x] 0.2.4 — Strona projektu, stabilne identyfikatory, ewaluacje i fundament rejestrowania kosztów.
- [ ] 0.3 — Writer + Critic, ocena sensowności automatyzacji.
  - [ ] Poprawić `config/writer.md`, aby koncepcje były bardziej oryginalne, konkretne i możliwe do wdrożenia.
  - [ ] Ponowić test Writera na wskazanym śnie.
- [x] 0.4 — Publiczna prezentacja interpretacji Writera obok Snów Iskry.
- [ ] 0.4.1 — Wybór pomysłu do osobnej ewaluacji i ewentualnego eksperymentu.
  - [ ] Przed implementacją przejrzeć i zabezpieczyć bieżący lokalny diff, a następnie uzgodnić integrację commita `8ec6035` z `origin/main` bez nadpisania pracy.
  - [ ] Wybrać pierwszy pomysł: rekomendowana „Godzina, której nikt nie przeżył”; alternatywa „Latarnia — strona jutra”.
  - [ ] Dodać jeden ręczny rekord w `ewaluacje-md/` z nowym `evaluationId`, istniejącym `ideaId`, statusem `Nowy` i jawnym brakiem decyzji człowieka.
  - [ ] Oddzielić w rekordzie fakty, przesłanki, hipotezy i szacunki oraz opisać minimalny, lokalny i odwracalny eksperyment z kryterium powodzenia i przerwania.
  - [ ] Nie zmieniać walidatora ani widoków, o ile próbny rekord nie wykaże konkretnej luki w istniejącym kontrakcie.
  - [ ] Zweryfikować relacje sen–pomysł–ewaluacja, warunkowy link na stronie pomysłu, statystyki, desktop/mobile, `npm test`, `npm run check` i `npm run build`.
  - [ ] Po przeglądzie człowieka zapisać jego decyzję osobno od statusu technicznego ewaluacji.
- [ ] 0.4.2 — Po ocenie Etapu A rozważyć `npm run evaluate -- <idea-slug>` generujące propozycję, bez automatycznej decyzji.
- [ ] 0.4.3 — Później rozważyć wersjonowany loop ponownej ewaluacji bez niszczenia historii.
- [x] 0.5 — Cloudflare Pages (konfiguracja i weryfikacja publicznej strony).
  - [x] Astro buduje statyczną stronę do `dist`; Node.js 24.16.0 przypięty przez `.node-version`.
  - [x] Użytkownik potwierdził natywną integrację GitHub dla `Scripterix/33_HAP`, projektu `33-hap`, produkcji z `main` i włączonych wdrożeń produkcyjnych.
  - [x] Użytkownik potwierdził wyłączenie wszystkich Preview Deployments.
  - [x] Publiczna strona i wszystkie 38 tras z lokalnego buildu zweryfikowane; widok sprawdzony przy szerokości 1038 px i 390 px.
- [ ] 0.6 — Autonomous Dream Importer.
  - [ ] Wykrywać i pobierać nowe pliki MD z `archive/sny-iskry` bez scalania gałęzi.
  - [ ] Zachowywać oryginalną treść; wykrywać duplikaty również przy różnych nazwach i raportować konflikty.
  - [ ] Zaprojektować idempotentną rejestrację ze stabilnymi ID i jawnym właścicielem produkcyjnego `data/materials.json`.
- [ ] 0.7 — HAP Orchestrator Agent (rozważyć GitHub Actions).
  - [ ] Import, rejestracja, Writer, metryki/koszty, walidacja, testy, build i Pull Request; publikacja po ludzkiej akceptacji.
  - [ ] Ograniczyć uprawnienia, współbieżność i sekrety; zapobiec ponownemu generowaniu tej samej interpretacji.
- [ ] 0.8 — Autonomous Supervisor.
  - [ ] Monitorować procesy, klasyfikować błędy, ponawiać kontrolowanie, analizować anomalie i eskalować decyzje.
  - [ ] Agent nie może zmieniać własnych uprawnień, limitów kosztów ani zabezpieczeń.
- [ ] 0.9 — Agent Observatory.
  - [ ] Oprzeć panel o istniejące metryki i sidecary; pokazać czasy, tokeny, koszty USD/PLN, skuteczność, błędy, ponowienia, wersje, decyzje i udział człowieka.
- [ ] 1.0 — Ocenić potrzebę serwerowego API po doświadczeniach z orkiestracją; poza bieżącym zakresem.

Dane `usage` i snapshoty stawek są już zapisywane w sidecarach. Prawdziwe dane kosztowe zbierać przy kolejnych autoryzowanych generowaniach.
