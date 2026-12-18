# 33_HAP — Human-AI Publishing

**Sen Iskry → pomysł Writera → publikacja.** HAP łączy oryginalne opowieści z publicznymi interpretacjami powstałymi na ich podstawie. Dopiero później człowiek może wybrać pomysł do osobnej ewaluacji, eksperymentu lub projektu.

Projekt działa lokalnie w Node.js i Astro. Repozytorium: [Scripterix/33_HAP](https://github.com/Scripterix/33_HAP). Strona działa w Cloudflare Pages pod `https://33-hap.pages.dev`.

## Katalogi

- `sny-iskry/` — oryginalne sny, ręcznie archiwizowane po przeczytaniu porannego Scheduled Task.
- `automatyzacje-md/` — interpretacje i pomysły Writera prezentowane w publicznej sekcji „Pomysły ze snów”.
- `ewaluacje-md/` — opcjonalne, osobne dokumenty ewaluacji wybranych pomysłów.
- `data/materials.json` — rejestr stabilnych identyfikatorów i relacji między materiałami.
- `data/generation/` — sidecary generowania, w tym 15 zapisanych pomysłów Writera z danymi `usage`, stawek i kosztów.
- `src/pages/` — strony Astro ze snami, pomysłami, powiązaniami między nimi i opisem projektu.
- `config/` — prompty; `src/cli.mjs` — lokalna automatyzacja.

Stan katalogu po imporcie z 2026-12-18: 32 sny, 25 interpretacji Writera i 15 sidecarów. Aktualne liczby i zgodność rejestru sprawdza `npm run check`. Wspólny resolver tytułów snów opisano w [docs/dream-titles.md](docs/dream-titles.md).

Aktualną spójność i liczbę materiałów sprawdź przez `npm run check`.

## Start

Wymaga Node.js 22.10+. Repozytorium przypina Node `24.16.0` przez `.node-version`, zgodnie ze środowiskiem lokalnym zweryfikowanym dla konfiguracji Cloudflare Pages.

```bash
npm install
npm run dev
```

`npm test` uruchamia testy kosztów i relacji. `npm run check` sprawdza spójność materiałów bez połączenia z API, a `npm run build` buduje statyczną stronę Astro do `dist/`. Build nie uruchamia Writera ani nie generuje treści.

## Proces Snów Iskry

Podstawowym źródłem nowych snów jest archiwum DOT-a w gałęzi `archive/sny-iskry`. Importer czyta pliki Markdown i `data/materials.json` z jednego, przypiętego commita; zachowuje źródłowy UUID. Produkcyjny `data/materials.json` pozostaje własnością HAP i otrzymuje wyłącznie pojedyncze, zweryfikowane wpisy.

Najpierw obejrzyj raport bez zmian:

```bash
node src/cli.mjs dream:import --dry-run
```

Raport klasyfikuje rekordy jako `NEW`, `IDENTICAL`, `EQUIVALENT`, `ALIAS`, `CONTENT_CONFLICT`, `IDENTITY_CONFLICT`, `INVALID` lub `MISSING_SOURCE_REGISTRATION`. Jawne `--apply --new-only` importuje wyłącznie nowe rekordy. `--apply` bez `--new-only` zapisuje też jednoznaczne mapowania aliasów; konflikty są raportowane, a istniejąca treść nie jest nadpisywana. CLI nie wykonuje fetch ani nie uruchamia API. Szczegóły normalizacji redakcyjnej i pochodzenia opisuje `docs/dream-importer.md`.

Ręczna rejestracja nadal działa. Przygotuj sen w Markdown w `sny-iskry/`, a następnie zarejestruj plik, aby otrzymał trwały `materialId`:

   ```bash
   npm run dream:register -- nazwa-snu.md
   ```

   Rejestracja nie generuje ani nie zmienia treści i jest bezpieczna do ponownego uruchomienia. Po rejestracji `npm run build` uwzględnia sen w Astro.
3. Opcjonalnie uruchom Writer dla zarejestrowanego snu, aby utworzyć interpretację przez API.

## Writer

Skopiuj `.env.example` do `.env`, ustaw `OPENAI_API_KEY`, a następnie uruchom:

```bash
npm run writer -- sen-o-trzecim-krzesle.md
```

Writer CLI zapisuje interpretację Markdown w `automatyzacje-md/`, zachowuje powiązanie ze snem źródłowym i rejestruje metadane generowania. Domyślny model to GPT-6 Luna z `reasoning.effort=low` i limitem 7000 tokenów wyjściowych; wartości można ustawić lokalnie w `.env`. Limit obejmuje także tokeny rozumowania.

Po autoryzowanym wywołaniu API CLI przekazuje model żądany i zwrócony, reasoning effort, tokeny, czas i status do sidecara. Koszt liczy się ze snapshotu stawek; brak danych usage, cache write lub cennika daje koszt nieznany, nigdy zero. GPT-6 Luna (Standard, do 272k input tokens): $0.10/1M input, $0.01 cached input, $0.125 cache write 30m, $0.25 cache write 12h i $0.50 output. Powyżej 272k odpowiedzi stosują opublikowane stawki long-context. Wynik kontrolowanego porównania z GPT-5 mini opisano w docs/luna-first-benchmark.md; tekst wygenerowany w eksperymencie pozostał poza repozytorium.

`npm run dream:generate` to opcjonalne generowanie snu przez API. Dotychczasowa komenda `npm run dream` pozostaje jej aliasem dla kompatybilności. Klucze API pozostają wyłącznie w lokalnym `.env`; projekt nie wykonuje automatycznego pushu ani wdrożenia.

## Cloudflare Pages

Docelowa konfiguracja natywnej integracji GitHub:

- Projekt: `33-hap`, adres `https://33-hap.pages.dev`.
- Repozytorium: `Scripterix/33_HAP`; gałąź produkcyjna: `main`.
- Framework: Astro; build: `npm run build`; katalog wynikowy: `dist`.
- Automatyczne wdrożenia produkcyjne: włączone; Preview branch: `None`.
- Node.js: `.node-version` (`24.16.0`).

Cloudflare Pages jest skonfigurowane przez natywną integrację GitHub, a strona jest dostępna pod `https://33-hap.pages.dev`. Astro buduje statyczne pliki; nie jest potrzebny adapter Cloudflare ani backend.

Decyzje i zadania: [AGENTS.md](AGENTS.md) · [ROADMAP.md](ROADMAP.md) · [CHANGELOG.md](CHANGELOG.md).

## EVO literackie

EVO i proponowane obserwatorium pozostają dokumentacją przyszłego eksperymentu, nie wdrożoną funkcją. Najpierw należy potwierdzić wiarygodny obieg V1, raportu, finalu i lekcji oraz zasady przechowywania; dopiero wyniki pilotażu mogą uzasadnić osobny podgląd. Zobacz [EVO i rekurencyjne doskonalenie](docs/evo-recuirment.md) i [HAP EVO Observatory](docs/hap-evo-observatory.md).
