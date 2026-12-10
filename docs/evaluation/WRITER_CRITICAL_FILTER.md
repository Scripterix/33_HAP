# Writer Critical Evaluation Filter

Data: 2026-12-10
Status: do implementacji
Projekt: HAP

## Cel
Oddzielić kreatywną interpretację snu od oceny zasadności projektu technologicznego. Nie każdy sen musi prowadzić do projektu. Wykonalność techniczna nie uzasadnia sama w sobie implementacji.

## Obowiązkowy filtr przed architekturą i MVP
1. Czy problem rzeczywiście istnieje? Jakie są dowody i kto go doświadcza?
2. Czy rozwiązanie daje mierzalną przewagę nad istniejącymi metodami, w tym najprostszą alternatywą?
3. Czy oczekiwany rezultat nastąpiłby również bez proponowanego rozwiązania? Rozważyć scenariusz kontrfaktyczny, nie przedstawiając go jako dowiedzionego faktu.
4. Czy korzyści uzasadniają koszt, złożoność i ryzyko?
5. Jakie dowody mogłyby obalić hipotezę o wartości pomysłu?

## Decyzja
- ACCEPT: uzasadniona wartość dodana; można przejść do architektury i MVP.
- RESEARCH: brakuje dowodów; wskazać pytania i sposób weryfikacji.
- REJECT: brak uzasadnionej przewagi; zakończyć analizę technologiczną bez wymuszania MVP lub modelu biznesowego.

Oddzielać fakty, interpretacje, hipotezy i szacunki. Zachować oryginalny sen i jego wartość literacką niezależnie od decyzji. Nie wymuszać pozytywnej oceny ani nie zastępować odrzuconego pomysłu innym bez wyraźnego oznaczenia.

## Przypadek testowy: Latarnia po drugiej stronie jutra
Writer zaproponował szyfrowane, warunkowo ujawniane pomysły dla przyszłych pokoleń. Kontrargument Scripterixa: GPT-3 powstał w 2020 r. bez specjalnego sygnału z 1985 r.; rozwój technologii może sam doprowadzić do podobnych lub lepszych rozwiązań. To nie dowodzi, że dawne idee nigdy nie pomagają, lecz podważa konieczność mechanizmu latarni.

Porównać z otwartą publikacją, archiwizacją i zwykłym wyszukiwaniem wiedzy. Nie wykazano dodatkowej wartości szyfrowania ani częściowego ujawniania. Oczekiwany wynik: REJECT dla przedstawionej koncepcji, chyba że pojawią się nowe dowody. Automatyczna reewaluacja odłożonych projektów jest odrębną hipotezą.

## Kryteria akceptacji implementacji
- Filtr działa przed generowaniem architektury, MVP i modelu biznesowego.
- Wynik zawiera odpowiedzi na pytania, uzasadnienie decyzji oraz niepewności.
- REJECT nie generuje wymuszonego projektu; RESEARCH wskazuje brakujące dowody.
- Test regresji Latarnia oraz przypadki pozytywny i niejednoznaczny.
- Oryginalny sen pozostaje niezmieniony.

## Zakres
Ten dokument jest specyfikacją zadania, nie implementacją. Sposób integracji z promptem lub osobnym etapem pipeline'u pozostaje do ustalenia po przeglądzie kodu Writera.
