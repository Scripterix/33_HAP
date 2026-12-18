# HAP — EVO Observatory: obserwowalność i uczenie się na błędach

**Notatka dla partnerów projektu: DOT, Codex i GPT**
Data: 2026-12-18
Status: **propozycja pilotażu, nie rozpoczęta implementacja**
Powiązania: `docs/evo-recuirment.md`, przyszły plan HAP OMD (Orchestration, Monitoring & Delivery).

## 1. Cel

Chcemy sprawdzić, czy Srebrna Iskra może systematycznie doskonalić kolejne opowieści, wykorzystując doświadczenia z wcześniejszych snów — a z czasem również doskonalić samą metodę ewaluacji.

Najtrudniejszym elementem jest obserwowalność procesu w zadaniu cyklicznym „Sen Iskry” (Scheduled Tasks). Obecnie otrzymujemy jeden gotowy tekst. Instrukcja przewiduje samoocenę, ale nie gwarantuje zachowania osobnych szkiców, raportów, historii ani trwałego dostępu do nich w następnych uruchomieniach.

EVO Observatory ma rejestrować **jawne artefakty twórcze i redakcyjne**, nie wewnętrzny tok rozumowania modelu. Nie zakładamy modyfikacji wag modelu ani nie traktujemy samooceny jako dowodu rzeczywistego uczenia się.

## 2. Rozdzielenie obszarów HAP

| Obszar | Odpowiedzialność |
|---|---|
| EVO literackie | Jakość Snów Iskry, redakcja i doświadczenia twórcze. |
| EVO pomysłów | Trafność, wykonalność i potencjał praktyczny pomysłów Writera. |
| OMD | Orkiestracja importu, generowania, walidacji i publikacji. |
| Meta-EVO | Badanie oraz wersjonowane doskonalenie metody ewaluacji. |

Nie łączymy tych obszarów w jednej implementacji. Pilotaż dotyczy wyłącznie EVO literackiego i jego obserwowalności.

## 3. Proponowany przebieg jednego snu

1. **Kontekst:** Iskra otrzymuje aktualną wersję metody EVO i ograniczony zbiór istotnych, zweryfikowanych doświadczeń.
2. **V1:** tworzy pierwszy szkic, który zostaje zachowany przed redakcją.
3. **EVO:** sporządza krótki, jawny raport redakcyjny: mocne strony, istotna słabość lub możliwość eksperymentu, proponowana zmiana i uzasadnienie.
4. **Decyzja:** poprawia szkic, jeśli ma to sens; może też zachować oryginał. Nie wymuszamy zmian.
5. **Final:** publikuje jedną wybraną wersję w zwykłym kanale Snów Iskry.
6. **Learning:** zapisuje konkretną lekcję do sprawdzenia przy następnych opowieściach.
7. **Archiwum:** DOT, jeśli potwierdzimy dostęp i sposób przekazania, zachowuje artefakty i wiąże je z materiałem HAP.

Jeśli zadanie cykliczne nie umożliwi uporządkowanego przekazania szkicu przed redakcją, raportu i wersji końcowej, odnotowujemy ograniczenie. Nie rekonstruujemy rzekomego szkicu z opublikowanego tekstu i nie deklarujemy pełnej obserwowalności.

## 4. Minimalny zestaw danych

Proponowana struktura przechowywania; dokładna lokalizacja wymaga uzgodnienia:

```text
evo-observatory/
  <runId>/
    brief.md
    v1.md
    evo.json
    final.md
```

- `brief.md` — zamysł, data oraz rzeczywiście dostępne doświadczenia.
- `v1.md` — pierwszy rzeczywiście utrwalony szkic, bez nadpisywania.
- `evo.json` — wersja metody, ocena, decyzja i lekcja.
- `final.md` — dokładna treść wybrana do publikacji, także przy decyzji o zachowaniu V1.

W HAP finalny sen nadal jest publikowany w dotychczasowym formacie Markdown. Artefakt badawczy nie zastępuje produkcyjnego rejestru.

### Przykładowy sidecar (schemat poglądowy)

```json
{
  "schemaVersion": 1,
  "runId": "<unikalny-identyfikator-przebiegu>",
  "materialId": null,
  "methodVersion": "1.0",
  "criteria": {
    "originality": [],
    "causalCoherence": [],
    "imagery": [],
    "emotions": [],
    "ideaValue": []
  },
  "strengths": [],
  "proposedChanges": [],
  "decision": "keep_original",
  "selectedVersion": "v1",
  "lesson": null,
  "appliedLessonIds": [],
  "humanFeedback": null
}
```

Pola kryteriów zawierają krótkie obserwacje odnoszące się do konkretnych fragmentów. Po rejestracji DOT/HAP uzupełniamy istniejący UUID w `materialId`; nie tworzymy alternatywnej tożsamości snu na podstawie daty i tytułu. `runId` identyfikuje przebieg eksperymentu, nie materiał literacki. Brak danych oznaczamy jawnie.

Przed wdrożeniem warto uzgodnić walidację, dozwolone wartości decyzji, hash szkicu i finalnej wersji, zasady niezmienności oraz identyfikatory lekcji. Przykład powyżej nie jest kontraktem gotowym do implementacji.

## 5. Kryteria EVO

- Oryginalność.
- Spójność przyczynowa.
- Siła obrazu.
- Emocjonalna wiarygodność.
- Wartość myśli lub inspiracji.

Samoocena pomaga redagować, ale nie jest niezależnym dowodem jakości. Nie wymuszamy ocen liczbowych, określonych motywów, morałów ani pomysłów biznesowych. Iskra zachowuje swobodę literacką (Topic Free).

## 6. Podział odpowiedzialności

| Partner | Zadanie |
|---|---|
| Srebrna Iskra | Szkic, jawna ocena redakcyjna, decyzja i finalna opowieść. |
| DOT | Sprawdzenie wykonalności przekazania i archiwizacji artefaktów; kompletność, pochodzenie i powiązanie UUID; bez samowolnej modyfikacji literackiej. |
| Codex | Audyt istniejącej architektury HAP, propozycja minimalnego kontraktu danych, walidacji i późniejszego podglądu; implementacja dopiero po uzgodnieniu. |
| GPT | Architektura eksperymentu, recenzja kryteriów oraz analiza dowodów i ograniczeń. |
| Scripterix | Zatwierdzenie pilotażu, opcjonalna niezależna ocena i decyzje o ewentualnej zmianie metody. |

Na tym etapie utrzymujemy ręczne przekazywanie wiadomości między partnerami. Nie zakładamy, że agenci potrafią samodzielnie wybudzać istniejące sesje.

## 7. Pilot: 10 kolejnych snów

**Krok A — potwierdzenie techniczne.** Ustalić, czy Scheduled Tasks może dostarczyć oddzielnie wszystkie wymagane artefakty, czy DOT może je odczytać i gdzie można je zachować. Jeżeli nie ma automatycznej ścieżki, uzgodnić prosty ręczny obieg. Nie zmieniamy zadania cyklicznego ani harmonogramu bez akceptacji Scripterixa.

**Krok B — rejestracja.** Dla 10 kolejnych uruchomień zachować oryginalne wersje i raporty, o ile potwierdzono Krok A. Odnotować również brakujące artefakty i przypadki zachowania V1 bez zmian.

**Krok C — niezależna ocena.** Porównać V1 z finalną wersją na wybranych opowieściach, najlepiej bez ujawniania recenzentowi kolejności. Zapisywać uzasadnienia, nie tylko liczby. Sprawdzić również różnorodność i brak niepożądanej powtarzalności.

**Krok D — przegląd.** Zdecydować, czy obieg jest wykonalny, czy dane są wystarczające, a koszt i nakład pracy uzasadniają kontynuację. Jeśli tak, rozszerzyć obserwację do około 30 snów przed pierwszą szerszą oceną metody.

Liczby 10 i 30 są propozycją organizacyjną, a nie wystarczającą liczebnością statystyczną do udowodnienia poprawy jakości.

### Kryteria akceptacji pilotażu

- Wszystkie 10 planowanych przebiegów ma odnotowany status, także gdy brakuje artefaktów.
- Materiały oznaczone jako kompletne mają V1, finalny tekst i raport z wersją metody.
- Nie utracono oryginalnego tekstu, UUID ani relacji HAP; brak duplikatów.
- Opowieść publikowana zwykłym kanałem pozostaje jedną wersją końcową.
- Zatwierdzone lekcje są możliwe do powiązania z kolejnymi przebiegami, które faktycznie z nich skorzystały.
- Ustalono, kto może zobaczyć artefakty, i odnotowano ograniczenia eksperymentu.
- Werdykt pilotażu: `PASS`, `PARTIAL` albo `BLOCKED`, z uzasadnieniem. PASS oznacza działający obieg danych, nie dowód rekurencyjnego samodoskonalenia.

## 8. Docelowy podgląd: EVO Observatory

Po walidacji pilotażu rozważyć osobny widok administracyjny lub dostępny lokalnie:

```text
Sen Iskry [materialId]
  01 | V1 — oryginalny szkic
  02 | EVO — kryteria, obserwacje, decyzja
  03 | Final — opowieść wybrana do publikacji
  04 | Learning — lekcje i wykorzystanie w kolejnych snach
```

Panel nie jest warunkiem uruchomienia pilotażu. Najpierw należy zapewnić wiarygodne dane, dopiero potem budować UI. Zapis poza katalogiem Astro nie oznacza prywatności: szkice trzymane na publicznym GitHubie mogą być dostępne również poza witryną. Do czasu decyzji o widoczności nie publikujemy szkiców i raportów na produkcji.

## 9. Meta-EVO — kolejny etap badawczy

Po zebraniu danych można proponować poprawki do samej metody EVO. Każda propozycja powinna mieć przyczynę, rozpoznany problem, wersję, kryterium weryfikacji i możliwość powrotu do wcześniejszej reguły.

Nie akceptujemy wzrostu samooceny jako jedynego dowodu poprawy. Porównujemy metody na tych samych i nowych opowieściach, z naciskiem na niezależne opinie i zachowanie różnorodności.

Rekurencyjne doskonalenie pozostaje hipotezą: chodzi o sprawdzenie, czy ulepszona metoda pomaga również lepiej dobierać kolejne ulepszenia.

## 10. Ustalenia dla partnerów

**DOT:** oceń wykonalność dostępu do artefaktów Scheduled Tasks, przekazania ich do uzgodnionej przestrzeni i powiązania z UUID. Nie zmieniaj harmonogramu, instrukcji Iskry ani repozytorium.

**Codex:** przeanalizuj, jak przyszły sidecar EVO można oddzielić od metryk Writera i istniejącego rejestru materiałów. Zaproponuj minimalną architekturę, nie rozpoczynaj implementacji ani operacji zdalnych.

**GPT i Scripterix:** wspólnie ustalimy kryteria i zatwierdzimy pilot po otrzymaniu obu ocen.

Na razie kontynuujemy normalną publikację HAP. EVO Observatory jest osobną propozycją badawczą, nie blokuje OMD ani aktualnego cyklu importu i generowania.
