# Import nowych materiałów z DOT — wykonanie 02D

Plan przygotowano na podstawie refa `origin/archive/sny-iskry` z commita `3f358c749fe1a07aaee50a94f6b82cb016b098ce`. W Iteracji 02D ponowny preflight potwierdził wszystkie sześć UUID jako `NEW`; wykonano `npm run dream:import -- --apply --new-only`.

| Plik | UUID DOT-a |
|---|---|
| `basen-bez-wody.md` | `631e327e-541d-5367-987e-b6f4d3b67dc9` |
| `hotel-ktory-wyplynal.md` | `18362d3d-d88f-56b0-9ae0-a90c0eb77221` |
| `magazyn-zapasowych-grawitacji.md` | `5b7000ed-21f0-582a-95c1-bbf634771034` |
| `miasto-po-przecinku.md` | `0fce45d8-1a1a-589f-a2a6-6aa99056e4a3` |
| `piec-do-wypalania-kierunkow.md` | `1a598b89-a182-5bab-8033-636eb654fa7d` |
| `zapach-miejsca-ktorego-jeszcze-nie-ma.md` | `27a15ecb-b20c-5ca9-a572-2008b5eec1d9` |

## Wynik

- Zaimportowano wszystkie sześć plików i zachowano powyższe UUID DOT-a.
- Ponowny dry-run zgłasza `NEW=0`, `IDENTICAL=6`, `EQUIVALENT=14`, `ALIAS=1`, brak konfliktów treści/tożsamości i jeden `MISSING_SOURCE_REGISTRATION` dla „Miasta o stałym ziarnie”.
- Import nie zmienił istniejącej treści ani aliasu „Nić przyczyny”. Brakująca rejestracja i mapowanie aliasu pozostają do osobnego uzgodnienia.
- Nie zmieniano archiwalnego rejestru DOT-a.

Tryb `--new-only` pominął alias „Nić przyczyny”, nie zapisał mapowania UUID i nie dotknął równoważnych materiałów. „Miasto o stałym ziarnie” pozostało bez zmian. Import został lokalnie zweryfikowany; publikacja zależy od commitów i pushu `main`.
