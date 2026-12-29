# Changelog

## 2026-12-29 — Rejestracja DOT CLI i Writer Actions

- CLI rejestracji snu przyjmuje zewnętrzny UUID przez `--material-id`, korzystając ze wspólnej walidacji HAP.
- Dodano workflow dla nowych snów na `main`: uruchamia Writer CLI, sprawdza wyniki i zapisuje interpretację, rejestr oraz sidecar w jednym commicie.
- Daty pomysłów dziedziczą datę źródłowego snu, a powiązania i trasy pomysłów korzystają z rejestru także dla wariantów slugów.
- Karty pomijają powtórzony tytuł snu; tytuł interpretacji jest prezentowany jako podtytuł. Instrukcja Writera zabrania separatorów poziomych między akapitami.
- Sekret `OPENAI_API_KEY` i pierwszy rzeczywisty przebieg end-to-end wymagają konfiguracji i weryfikacji na GitHubie.

## 2026-12-28 — Import snów DOT-a i interpretacje Writera

- Z gałęzi `archive/sny-iskry` dodano 11 nowych snów z zachowaniem źródłowych treści i UUID.
- Writer wygenerował 11 interpretacji w `automatyzacje-md/`, zarejestrowano je i zapisano sidecary. Pierwsze wywołanie dla „Nieba pod chodnikiem” zwróciło `invalid_prompt`; jedno ponowienie z doprecyzowaniem fikcyjnego, literackiego kontekstu zakończyło się powodzeniem. Treści snu nie zmieniano.
- Poprawiono przypadkowe fragmenty cyrylicy w pięciu wygenerowanych interpretacjach.
- Regresja tytułów obejmuje 43 sny. Weryfikacja: 54 testy, 43 sny, 36 pomysłów, 26 sidecarów i build 81 stron zaliczone.

## 2026-12-18 — Import siedmiu snów i zamknięcie sesji HAP

- Zaimportowano siedem snów DOT-a i siedem interpretacji Writera Luna; uzupełniono rejestr i zapisano sidecary. Nie uruchamiano kolejnych generowań podczas zamknięcia.
- Ujednolicono tytuły w kartach, szczegółach i relacjach źródłowych; dodano regresje dla wszystkich 32 snów i siedmiu nowych formatów tytułów.
- Zapisano propozycje przyszłego EVO Observatory. Pilot, Scheduled Tasks i UI nie zostały wdrożone.
- Weryfikacja zamknięcia: 32 sny, 25 pomysłów, 15 sidecarów; 54 testy, walidacja i build zaliczone.

## 2026-12-18 — Tytuły snów z treści źródłowej

- Dodano wspólny resolver tytułów z frontmatter, nagłówków Markdown i pogrubionego wiersza; prezentacja usuwa opcjonalny prefiks `Sen Iskry:`.
- Karty, strony szczegółowe i relacje pomysłów korzystają z tytułu źródłowego, bez zgadywania ze sluga.
- Test regresji sprawdza komplet 32 snów i siedem nowych tytułów DOT-a.

## 2026-12-09 — Iteracja 02D: import produkcyjny

- Zaimportowano sześć nowych snów z niezmienionymi UUID DOT-a; ponowny dry-run wykrywa je jako `IDENTICAL`.
- Rejestr HAP zawiera 25 snów, 18 pomysłów i 8 sidecarów. Alias „Nić przyczyny” oraz brak wpisu źródłowego „Miasta o stałym ziarnie” pozostają jawne do uzgodnienia.
- Audyt `dist` nie wykrył sekretów ani danych rejestrowych; sześć nowych tras jest zbudowanych.

## Registry Reconciliation Refinement — 2026-12-09
- Dopuszczono wąską normalizację redakcyjną dla prefiksu H1, powtarzających się pustych linii poza code fence oraz wskazanego tytułu sekcji; bez zmiany oryginalnych plików.
- Raport pokazuje surowe, techniczne i redakcyjne hashe oraz osobno rozpoznaje brak źródłowej rejestracji „Miasta o stałym ziarnie”.
- Po świeżym dry-run: 6 NEW, 14 EQUIVALENT (3 techniczne, 11 redakcyjnych), 1 ALIAS, 0 konfliktów treści/tożsamości, 1 brakująca rejestracja.
- Dodano `--new-only` do jawnego apply oraz testy regresji chroniące interpunkcję, tytuły, akapity i fenced code.
- Przygotowano plan importu 6 nowych materiałów; bez rzeczywistego importu.

## Registry Reconciliation Engine — 2026-12-09
- Po autoryzowanym fetchu odświeżono `main` i `archive/sny-iskry`; refy nie zmieniły SHA względem lokalnego stanu.
- Importer klasyfikuje tożsamość i treść, rozpoznaje równoważność LF/CRLF, zachowuje konflikty treści/metadanych i zapisuje jawne mapowania aliasów w `data/registry/reconciliation.json` tylko przy `--apply`.
- Dry-run: 6 NEW, 3 EQUIVALENT, 1 ALIAS, 11 CONTENT_CONFLICT, 1 INVALID; bez rzeczywistego importu i bez zapisu ledgeru.
- Uzupełniono testy scalania, mapowań, idempotencji, zachowania relacji oraz izolacji konfliktów.

## DOT Dream Importer Core — 2026-12-09
- Rozszerzono rejestrację o zewnętrzny `materialId` z zachowaniem kompatybilności ręcznego CLI.
- Dodano lokalny importer z jednego commita archiwum, dry-run domyślny, walidację, wykrywanie duplikatów/konfliktów i import pojedynczych rekordów bez nadpisywania.
- Opisano własność rejestru HAP, bieżące konflikty i przyszły przebieg CI w `docs/dream-importer.md`; nie wykonano importu rzeczywistych materiałów.

## Model Migration — 2026-12-09
- Przeniesiono domyślny model Writera na GPT-6 Luna z `reasoning.effort=low` i `max_output_tokens=7000`.
- Dodano aktualny cennik Luna, z cache write 30m/12h i stawkami dla kontekstu ponad 272k; historyczne sidecary i stawki pozostawiono bez zmian.
- Nowe sidecary mogą przechowywać żądany i zwrócony model, reasoning effort, szczegółowe tokeny, czas i status odpowiedzi.
- Odpowiedź niekompletna lub bez tekstu jest odrzucana; częściowy wynik nie jest zapisywany. Nie uruchomiono generowania API.

## Luna First Benchmark — 2026-12-09
- Wykonano jedno autoryzowane wywołanie Writera dla „Oceanu na liściu”; wynik i sidecar zapisano wyłącznie w katalogu tymczasowym poza repozytorium.
- Zapisano hash promptu, metryki API, koszt USD/PLN oraz jakościowe porównanie z wcześniejszym GPT-5 mini w docs/luna-first-benchmark.md.
- Nie zmieniono istniejącej interpretacji ani produkcyjnego rejestru; nie publikowano wyniku.

## Cloudflare Pages — 2026-12-09
- Przygotowano statyczny build Astro do Cloudflare Pages i przypięto Node.js 24.16.0 w `.node-version`.
- Opisano docelową natywną integrację GitHub: projekt `33-hap`, produkcja z `main`, build `npm run build`, katalog `dist`, Preview wyłączone.
- Rozpisano roadmapę importera, orkiestracji, nadzoru i obserwowalności; tych etapów nie implementowano.
- Użytkownik skonfigurował produkcję; publiczna strona i wszystkie 38 tras buildu zweryfikowane przez HTTP.

## 0.2.5 — 2026-11-10
- Ujednolicono nazwę projektu jako „33_HAP — Human-AI Publishing”.
- Rozdzielono publiczną prezentację interpretacji Writera od późniejszej, opcjonalnej ewaluacji pomysłu.
- Nowe wyniki Writer CLI zachowują wskazanie snu źródłowego bez automatycznego oznaczenia `DRAFT`.
- Dodano daty wyrównane do prawej strony dolnego wiersza kart snów i pomysłów.
- Dodano wspólny link do repozytorium GitHub po prawej stronie stopek.

## 0.2.4 — 2026-11-09
- Dodano stronę „Projekt HAP”, wspólne karty z line-clamp oraz dyskretny panel informacji na stronach materiałów.
- Wprowadzono stabilne `materialId`, osobne ewaluacje i atomowo zapisywane sidecary metadanych generowania.
- Dodano wersjonowany cennik, obliczanie kosztów z `usage` i testy stanów niepełnych bez tworzenia fikcyjnych danych.

## 0.2.3 — 2026-11-09
- Ujednolicono hierarchię i zachowanie kafli „Snów” oraz „Pomysłów” przez wspólny komponent wizualny.
- Wydłużono zajawki snów do trzech zdań, poprawiono zawijanie wprowadzeń i zastosowano mieszany krój serif/sans-serif.
- Uproszczono wybór motywu do jednej aktywnej ikony z obsługą klawiatury i pamięcią ustawienia oraz zmieniono znak brandu na `◆`.

## 0.2.2 — 2026-11-02
- Ujednolicono listę „Sny Iskry” z widokiem „Pomysłów” przez wspólny system kafelków.
- Dodano wspólny jasny i ciemny motyw z przełącznikiem słońce–księżyc oraz zapamiętywaniem wyboru.
- Dodano zajawki na kafelkach snów i czytelniejszą strukturę Markdown opowieści.

## 0.2.1 — 2026-10-27
- Podłączono OpenAI API przez lokalny plik `.env`; test wykonano na modelu `gpt-4o-mini`.
- Potwierdzono działanie Writer CLI dla wskazanego snu.
- Pierwszy test utworzył prywatny szkic `sen-o-trzecim-krzesle-automatyzacja.md` ze statusem `DRAFT`.
- Technicznie test zakończył się sukcesem, ale wygenerowana koncepcja okazała się zbyt ogólna i mało oryginalna.

## 0.2.0 — 2026-10-25
- Dodano szkic strony Astro: lista snów i strony pojedynczych opowieści.
- Dodano AGENTS.md i ROADMAP.md.
- Zachowano CLI Writer oraz rozdzielenie snów od szkiców automatyzacji.

## 0.1.0 — 2026-10-25
- Lokalny CLI: `dream`, `writer`, `list`, `check`.
- Trzy przykładowe sny i szablony promptów.
