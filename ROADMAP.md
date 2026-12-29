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
- [x] 0.5A — Model migration: GPT-6 Luna First.
  - [x] Ustawiono model domyślny, `REASONING_EFFORT`, limit wyjścia i przykład `.env`.
  - [x] Dodano aktualne stawki Luna oraz obsługę tokenów/cache write bez zmiany historycznych snapshotów.
  - [x] Rozszerzono sidecary o zwrócony model, model żądany, effort, tokeny, czas i status; nie uzupełniano brakujących danych historycznych.
  - [x] Dodano testy parametrów Responses API i odpowiedzi niekompletnych; bez wywołania płatnego API.
  - [x] Zaproponowano porównanie Writera na śnie „Ocean na liściu”; generowanie wymaga osobnej zgody.
- [x] 0.5B — Jednorazowy benchmark Luna First.
  - [x] Wykonano jedno wywołanie przez Writer CLI w tymczasowym katalogu; zebrano usage, cache write 30m/12h, czas, status i koszt USD/PLN.
  - [x] Porównano wynik z historyczną interpretacją GPT-5 mini i zapisano ograniczenia eksperymentu w docs/luna-first-benchmark.md.
  - [x] Nie zmieniono rejestru produkcyjnego, istniejącej interpretacji ani strony; bez pushu.
- [ ] 0.6 — Autonomous Dream Importer.
  - [x] 0.6A — Rdzeń lokalnego importera DOT: snapshot z jednego commita, walidacja UUID/slugów, dry-run, konflikty i idempotentna rejestracja z zachowaniem źródłowego ID.
  - [x] 0.6B — Uzgadnianie rejestrów: klasyfikacja `NEW`/`IDENTICAL`/`EQUIVALENT`/`ALIAS`/konflikty/`INVALID`, bezpieczne porównanie Markdown i ledger mapowań UUID.
  - [x] 0.6C — Ograniczona normalizacja redakcyjna, surowe i znormalizowane hashe oraz wykrycie brakującej rejestracji źródłowej bez generowania UUID.
  - [x] 0.6D — Zaimportowano sześć nowych materiałów z zachowaniem UUID DOT-a; ponowny dry-run jest idempotentny.
  - [x] 0.6E — Zaimportowano kolejnych siedem snów DOT-a oraz siedem interpretacji Writera Luna z UUID, relacjami i sidecarami.
  - [x] 0.6F — Ujednolicono tytuły z frontmatter i nagłówków Markdown na kartach, stronach snów i relacjach pomysłów; zweryfikowano 32 sny.
  - [ ] Potwierdzić mapowanie UUID aliasu „Nić przyczyny” oraz brakującą rejestrację „Miasta o stałym ziarnie”.
  - [ ] DOT powinien dodać brakujący wpis dla `miasto-o-stalym-ziarnie.md`; nie dopisywać go jednostronnie do archiwum HAP.
  - [x] Przed apply odświeżono dry-run; import wykonano w zakresie `--new-only`.
  - [ ] Dodać integrację CI i bezpieczny PR dopiero w osobnej iteracji; nie scalać gałęzi archiwalnej.
- [ ] 0.7 — Writer workflow po rejestracji snu na `main`.
  - [x] Udostępnić zewnętrzny UUID przez `npm run dream:register -- PLIK.md --material-id UUID`.
  - [x] Dodać workflow reagujący na nowy plik snu i rejestr, uruchamiający Writer CLI oraz zapisujący wynik, rejestr i sidecar w jednym commicie.
  - [x] Ograniczyć token workflow do `contents: write`, uruchamiać workflow sekwencyjnie i pomijać puste commity.
  - [ ] Dodać sekret `OPENAI_API_KEY` do repozytorium i potwierdzić, że commit Writera uruchamia Cloudflare Pages.
  - [ ] Przejść rzeczywisty cykl Iskra o 07:00 → DOT o 08:15 i sprawdzić UUID, interpretację, metryki, build i publikację.
- [ ] 0.8 — Autonomous Supervisor.
  - [ ] Monitorować procesy, klasyfikować błędy, ponawiać kontrolowanie, analizować anomalie i eskalować decyzje.
  - [ ] Agent nie może zmieniać własnych uprawnień, limitów kosztów ani zabezpieczeń.
- [ ] 0.9 — Agent Observatory.
  - [ ] Oprzeć panel o istniejące metryki i sidecary; pokazać czasy, tokeny, koszty USD/PLN, skuteczność, błędy, ponowienia, wersje, decyzje i udział człowieka.
- [ ] 1.0 — Ocenić potrzebę serwerowego API po doświadczeniach z orkiestracją; poza bieżącym zakresem.

Dane `usage` i snapshoty stawek są już zapisywane w sidecarach. Prawdziwe dane kosztowe zbierać przy kolejnych autoryzowanych generowaniach.

## EVO literackie — propozycja, bez implementacji

- [ ] Potwierdzić, czy Scheduled Tasks i DOT mogą niezawodnie przekazać osobno V1, raport EVO i final oraz zachować pochodzenie.
- [ ] Uzgodnić miejsce, dostęp i zasady retencji artefaktów przed rozpoczęciem pilotażu.
- [ ] Po osobnej akceptacji przeprowadzić 10-run pilot; odnotować braki, zachowanie V1 i kompletność danych.
- [ ] Ocenić dowody oraz nakład pracy przed decyzją o rozszerzeniu do około 30 snów lub budowie podglądu.
- [ ] Meta-EVO i UI obserwatorium pozostają poza zakresem do czasu przeglądu pilotażu.

Specyfikacje: [docs/evo-recuirment.md](docs/evo-recuirment.md) i [docs/hap-evo-observatory.md](docs/hap-evo-observatory.md).
