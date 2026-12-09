# Changelog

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
