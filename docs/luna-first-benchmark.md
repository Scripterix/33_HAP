# Luna First — benchmark kontrolowany

**Data:** 2026-12-09

**Zakres:** jedna generacja Writera dla „Ocean na liściu”; bez ponowień, fallbacku, rejestracji produkcyjnej i publikacji.

## Metoda i odtwarzalność

Wywołano istniejące `writer()` i `src/openai.mjs`, kierując `projectRoot` do nowego katalogu w systemowym `%TEMP%`. Tymczasowy rejestr zawierał wyłącznie rekord źródłowego snu, więc produkcyjne `data/materials.json` nie było zapisywane. Wynik Markdown i sidecar pozostały poza repozytorium:

- Wynik: `C:\Users\mujlo\AppData\Local\Temp\hap-luna-01b-vxn4td\automatyzacje-md\ocean-na-lisciu-automatyzacja.md`
- Sidecar: `C:\Users\mujlo\AppData\Local\Temp\hap-luna-01b-vxn4td\data\generation\idea\5e52a877-2ad6-486c-906c-c07278d12bcc.json`
- Prompt Writera: dokładny `config/writer.md` z commitów dostępnych przed historycznym generowaniem; SHA-256 `8f0c636cc1e995484d1061669aca4c103720eb67e813a6f2758fe7c529d1173b`.
- Sen źródłowy: wersja z `02d5aa0`, taka sama w `2928733`; SHA-256 `d1d761f4d21785c5f92e50b3a56ca10c334c5afe1f40d08fafe42c0369324f13`. Ta wersja zawiera nagłówek „Sen Iskry:”, który usunięto z obecnego pliku.
- Wejście Writera miało postać `Sen źródłowy: ocean-na-lisciu.md`, pusty wiersz i treść powyższego pliku. SHA-256 wejścia: `a43e877b40d4b45402fa105b908d7850dbd7a5a1d411d031be730f344c47ed27`.
- SHA-256 połączonych instrukcji i wejścia (`instructions + NUL + input`): `468251ae83864e27769aa464ea433b7c6a0cc06f8d0a6de393b713b3410ca66a`.

Dokładna wersja promptu jest zachowana w historii lokalnego Git i nie zmieniła się. Historyczny sidecar nie zawiera hashy promptu ani źródła, więc odtworzenie opiera się na lokalnej historii i historycznym szablonie Writera, a nie na hashach zapisanych w chwili pierwotnego wywołania. Zakładamy, że generowanie z 2026-11-11 użyło treści źródła z ostatniego wcześniejszego commita `02d5aa0`.

## Fakty techniczne

| Metryka | GPT-5 mini — historyczny run | GPT-6 Luna — kontrolowany run |
|---|---:|---:|
| Requested model | brak osobnego pola; zwrócony `gpt-5-mini-2025-08-07` | `gpt-6-luna` |
| Returned model | `gpt-5-mini-2025-08-07` | `gpt-6-luna` |
| Reasoning effort | nie zapisano | `low` |
| Input tokens | 2 796 | 2 793 |
| Cached input tokens | 0 | 0 |
| Cache write | brak danych historycznych | 2 790 tokenów, TTL 30m; 12h: 0 |
| Output tokens | 4 049 | 1 894 |
| Reasoning tokens | brak danych historycznych | 86 (wliczone w output tokens) |
| Total tokens | API nie zapisało pola; suma input + output: 6 845 | 4 687 (wartość zwrócona przez API) |
| Czas | brak danych historycznych | 15 785 ms |
| Status | brak danych historycznych | `completed` |
| Koszt USD | $0.008797, zapisany historycznie | $0.00129605, przeliczony ze usage i snapshotu |
| Koszt PLN | brak danych historycznych | 0.005302529365 PLN |
| Snapshot cen | wersja `2026-11-09`, GPT-5 mini | Luna Standard `2026-12-09` |
| Hash promptu | nie zapisano wówczas | hash połączonego wejścia podany wyżej |

PLN przeliczono po kursie średnim NBP **1 USD = 4,0913 PLN**, tabela A z datą publikacji 2026-12-08 (ostatnia dostępna przy eksperymencie). Luna użyła zwykłych input: $0.10/1M, cache write 30m: $0.125/1M, cache write 12h: $0.25/1M, cached input: $0.01/1M, output: $0.50/1M. Cache write są częścią input tokens, nie dodatkowymi tokenami. Reasoning tokens są częścią output tokens i nie zostały policzone drugi raz.

## Ocena jakości

Punktacja to subiektywna ocena redakcyjna 1–5, bez dodatkowego wywołania API. Teksty oceniono jako A/B przed ujawnieniem mapowania, ale oceniający znał kontekst powstania obu materiałów; nie jest to w pełni niezależna ślepa ewaluacja.

| Kryterium | GPT-5 mini | GPT-6 Luna |
|---|---:|---:|
| Jakość interpretacji | 3 — rozwija wyrazistą wizję, lecz miejscami opiera się na spekulatywnych twierdzeniach technicznych. | 4 — spójna teza o zachowaniu zdolności do życia i sprawczości; dobrze prowadzi od snu do konsekwencji społecznych. |
| Trafność pomysłu | 3 — wychwytuje ruch przez mikroświaty, ale zawęża go do akustycznego transportu biologicznego w roślinach. | 4 — trafnie rozwija motyw migracji i utraty dawnej formy; przełożenie na ciągłość społeczności jest interpretacją, nie dosłownym odtworzeniem mechaniki snu. |
| Oryginalność | 4 — akustyczny transfer mikrozawartości jest nietypowym kierunkiem, choć jego wykonalność pozostaje niepewna. | 3 — „zestaw ciągłości” i planowanie kryzysowe są bardziej znanymi zastosowaniami, z ciekawym ujęciem sprawczości. |
| Użyteczność praktyczna | 2 — proponowany test na agarze nie weryfikuje głównego twierdzenia o transferze do tkanek rośliny. | 4 — ćwiczenie ciągłości dla zespołu jest wykonalne i ma czytelne kryterium sprawdzenia. |
| Zgodność z formatem HAP | 3 — spełnia wiele punktów instrukcji, lecz liczne sekcje i listy nadają tekstowi formę raportu. | 4 — płynniejszy artykuł, wyraźne oddzielenie faktu od hipotezy i konkretne pytanie na koniec. |
| **Średnia opisowa** | **3.0** | **3.8** |

## Wnioski

- **Czy Luna wystarcza jako domyślny Writer?** Ten przykład uzasadnia pozostawienie Luny jako domyślnego modelu próbnego. Nie przesądza o jakości na innych snach.
- **Czy effort `low` wystarcza?** W tym jednym zadaniu tekst jest spójny i użyteczny. To sygnał pozytywny, nie dowód porównawczy dla innych poziomów effort.
- **Czy 7000 tokenów wystarcza?** Tak dla tego runu: wygenerowano 1 894 tokeny, a odpowiedź zakończyła się poprawnie. Nie testowano dłuższych tekstów ani zachowania przy wyczerpaniu limitu.
- **Czy koszt spadł?** Zapisany koszt Luna jest o 85,27% niższy od historycznego kosztu GPT-5 mini. To porównanie dwóch rzeczywistych runów i ich zapisanych snapshotów cen; nie jest to eksperyment powtórzony na wielu próbkach.
- **Czy zużycie tokenów spadło?** Tak: suma historycznych input/output to 6 845, a API Luna zwróciło 4 687 total tokens, czyli o 31,53% mniej. Luna wygenerowała o 53,22% mniej output tokens; input tokeny różnią się o 3, m.in. z powodu tokenizacji modelu.
- **Czy czas spadł?** Nie wiadomo — historyczny run nie zawiera czasu.

## Ograniczenia

Porównanie obejmuje jedną parę tekstów, nie było w pełni zaślepione, a historyczny sidecar nie zawiera reasoning effort, cache-write, czasu, statusu, kosztu PLN ani hashy. Koszt GPT-5 mini jest wartością historyczną ze snapshotu zapisanego przy tamtym runie. Nie wykonano ewaluacji ludzkiej ani dodatkowych wywołań modelu. Wynik Luna nie został dodany do repozytorium, rejestru produkcyjnego ani strony.
