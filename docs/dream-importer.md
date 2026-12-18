# DOT Dream Importer

## Zakres i własność danych

DOT jest źródłem snów i ich początkowych `materialId` w `archive/sny-iskry`. HAP pozostaje właścicielem produkcyjnego `data/materials.json`: importer nigdy nie kopiuje całego archiwalnego rejestru ani nie scala gałęzi. Istniejące ręczne rejestrowanie przez `dream:register` zachowuje dotychczasowe zachowanie i UUID.

`readDreamArchiveSnapshot()` rozwiązuje wskazany Git ref do jednego commit SHA i pobiera z niego zarówno `data/materials.json`, jak i pliki `sny-iskry/*.md`. Wynik planowania jest więc spójny w obrębie jednego commita. Domyślny ref to lokalny `origin/archive/sny-iskry`; importer nie odświeża go i nie wykonuje fetch.

## Uruchomienie lokalne

```bash
node src/cli.mjs dream:import --dry-run
node src/cli.mjs dream:import --dry-run --source-ref=<ref>
node src/cli.mjs dream:import --apply --new-only --source-ref=<ref>
```

Dry-run jest domyślny. `--apply` jest jawny i importuje pojedynczo wyłącznie rekordy `ready`. Raport JSON zawiera ref, SHA commita oraz status i uzasadnienie dla każdego pliku. Konflikty lub błędy dają kod wyjścia 1. Moduł nie wywołuje Writera, API ani sieci.

## Uzgadnianie i klasyfikacja

- Wymagany jest bezpieczny plik `.md`, poprawny UTF-8, tekst o minimalnej długości, odpowiadający mu rekord `dream`, zgodny slug i UUID.
- Brakujący rekord, osierocony rekord, niepoprawne UUID/metadane, powtórzona treść i niezgodność slugów są raportowane.
- Raport klasyfikuje każdy rekord jako `NEW`, `IDENTICAL`, `EQUIVALENT`, `ALIAS`, `CONTENT_CONFLICT`, `IDENTITY_CONFLICT` albo `INVALID`; osobny `status` zachowuje wynik operacji CLI.
- Pliki i rejestr zachowują oryginalną treść. Raport ma SHA-256 oryginału, technicznie znormalizowanej treści i kanonicznej treści redakcyjnej.
- Normalizacja techniczna obejmuje LF/CRLF, BOM, Unicode NFC i jeden końcowy EOL. Normalizacja redakcyjna poza fenced code blocks obejmuje wyłącznie dokładny prefiks `Sen Iskry:` w pierwszym H1, powtarzające się puste wiersze oraz dokładny wiersz `**Zajezdnia Pogód Odroczonych**` jako równoważny `## Zajezdnia Pogód Odroczonych`.
- Normalizacja nie usuwa interpunkcji, nie łączy akapitów, nie modyfikuje innych nagłówków, metadanych, treści kodu ani spacji w niepustych wierszach. Każda zmiana metadanych Markdown wymaga przeglądu.
- Zgodne slug, UUID i surowy plik dają `IDENTICAL`; różnica techniczna daje `EQUIVALENT` z `equivalenceKind=technical`, a zatwierdzona różnica redakcyjna `EQUIVALENT` z `equivalenceKind=editorial`. Jednoznaczny ten sam materiał pod innym slugiem lub UUID daje `ALIAS`; raport wskazuje produkcyjne ID.
- Rzeczywista różnica treści przy tym samym UUID daje `CONTENT_CONFLICT`. Niejednoznaczne UUID/slug, różne treści przy różnej tożsamości albo różne metadane dają `IDENTITY_CONFLICT`. Błędne lub niekompletne wejście to `INVALID`.
- Konflikty pojedynczych rekordów nie blokują pozostałych. Rejestry nie są zastępowane: nowe materiały zachowują UUID DOT-a, a `materials.json` dostaje wyłącznie nowe rekordy. Istniejące ID i relacje pozostają bez zmian.
- `data/registry/reconciliation.json` jest tworzony dopiero przy jawnym `--apply`, gdy alias/odpowiednik ma inne źródłowe i produkcyjne UUID. Zapisuje mapowanie, slug, źródłowy ref/SHA oraz oryginalny i znormalizowany hash. Jeden UUID źródłowy może wskazywać tylko jeden cel; powtórzenie nie tworzy duplikatu mapowania. `--new-only` zapisuje wyłącznie nowe rekordy i pomija mapowania aliasów.
- Import pliku i rejestracja nowego materiału używają atomowego zapisu oraz wycofania nowego pliku przy błędzie. Tryb dry-run nie zapisuje rejestru ani plików.
- `registerDream()` przy imporcie tworzy plik bez nadpisywania, rejestruje przekazany UUID, a w razie błędu usuwa nowo utworzony plik. Dotychczasowe wywołanie CLI pozostaje kompatybilne i generuje UUID przez `randomUUID()`.

## Stan rejestru — 2026-12-09

Dry-run świeżo pobranego `origin/archive/sny-iskry` (`8ca30ecc52948c40eb148d917d13bcc9c983c975`) zwrócił: `NEW=0`, `IDENTICAL=6`, `EQUIVALENT=15` (4 techniczne, 11 redakcyjnych), `ALIAS=1`, `CONTENT_CONFLICT=0`, `IDENTITY_CONFLICT=0`, `MISSING_SOURCE_REGISTRATION=0`, `INVALID=0`. DOT uzupełnił wpis „Miasta o stałym ziarnie”; jego rekord jest równoważny istniejącemu materiałowi HAP.

Ledger `data/registry/reconciliation.json` mapuje archiwalne ID „Nici przyczyny” `4d5fe2ed-f2bd-559f-9c10-6897f3f4a73e` na produkcyjne `14603461-f12d-45c4-92a0-7c2c2e265db3`. Materiał, produkcyjny UUID i `materials.json` pozostają bez zmian. Plan sześciu materiałów z 02C oraz wynik importu opisuje [iteration-02c-import-plan.md](iteration-02c-import-plan.md).

## Przygotowanie do uruchomienia w chmurze

Przyszły workflow może wywołać ten sam moduł na checkoutach HAP i archiwalnego refa, zapisać raport, a następnie otworzyć PR zawierający tylko nowe pliki, wpisy rejestru i potwierdzone mapowania. Wymaga to osobnej decyzji o workflow, uprawnieniach i strategii aktualizacji refa. Produkcyjny `main` powinien być jedynym źródłem rejestru publikowanego przez Pages; import powinien przechodzić przez walidację, testy i ludzką akceptację. Ta iteracja nie konfiguruje Actions ani nie importuje rzeczywistych materiałów.
