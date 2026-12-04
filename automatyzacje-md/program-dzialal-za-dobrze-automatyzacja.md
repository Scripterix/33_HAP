<!-- SOURCE: sny-iskry/program-dzialal-za-dobrze.md -->

Zacznijmy od prostego obrazu: siedzisz przed interaktywną lekcją programowania. Naciskasz "Uruchom" i kod… działa. Za każdym razem. System sam poprawia błędy, domyka nawiasy, dopisuje średniki i podaje wynik. Statystyki kursu błyszczą — ukończenia rosną, błędy spadają do zera. I wtedy orientujesz się, że nikt z twoich uczniów nie potrafi już samodzielnie zacząć.

To nie jest tylko opowieść o złym UX. To sen o systemie edukacyjnym, który naprawia trudności zamiast je precyzyjnie dobierać i prowadzić przez nie. Po drugiej stronie tej historii pojawia się idea, którą chciałbym rozwinąć: Tryb Uczciwego Oporu — interfejs, który celowo zostawia uczącemu się pewien opór, rozpoznaje, które problemy uczą, a które tylko przeszkadzają, i daje dokładnie tyle poręczy, by odważył się zrobić pierwszy krok.

Co to znaczy w praktyce?

Wyobraźmy sobie edytor, który działa trochę jak trener wspinaczki. Nie zdejmuje całej drogi, ale stawia poręcze, podpowiada jeden pierwszy chwyt i łapie cię liną, jeśli polecisz. Gdy napotykasz błąd, system nie od razu go naprawia; najpierw próbuje zrozumieć, jaki typ trudności stoi przed tobą: czy to banalny błąd składniowy, literówka, brakujący średnik (co nie uczy koncepcji), czy raczej brak zrozumienia zależności między zmiennymi, błędne założenie o pętli, albo niepewność „od czego zacząć” (to uczy). W pierwszym przypadku system wygładza przeszkodę — bo to strata czasu i demotywuje. W drugim pozostawia przeszkodę, daje minimalną, jednozadaniową wskazówkę (pierwszy bezpieczny krok), prosi ucznia o przewidzenie wyniku albo sformułowanie krótkiego wyjaśnienia, a dopiero potem ujawnia więcej.

Technologie i organizacja, które to umożliwiają

Nic magicznego — większość fundamentów już istnieje: edytory webowe (Monaco, CodeMirror), statyczna analiza błędów, telemetryka, proste reguły heurystyczne, a także modele językowe, które potrafią generować pytania i podpowiedzi. Tu jednak kluczowe jest połączenie: systemu klasyfikacji trudności, mechanik stopniowanych wskazówek i interfejsu egzekwującego aktywne zaangażowanie (np. „napisz własne wyjaśnienie, aby odblokować kolejny poziom”). Firmy mogą budować to w swoich platformach kursowych, zespoły dydaktyczne — opracowywać banki „pierwszych kroków”, a community — tworzyć poręcze i testy transferu wiedzy.

Konsekwencje — mikro, mezo, makro

Mikro: dla pojedynczego ucznia Tryb Uczciwego Oporu zmienia doświadczenie nauki. Zamiast natychmiastowego sukcesu i iluzji kompetencji, dostajemy krótkie, kontrolowane frustracje — błędy, które uczą. Pierwszy bezpieczny krok i wymóg własnego wyjaśnienia budują trwałe ślady pamięci i ułatwiają transfer na nowe zadania. Ryzyko: źle skalibrowana „uczciwość” może zniechęcić użytkownika. Trzeba wyważyć frustrację i ochronę przed porzuceniem.

Mezo: firmy edtech, bootcampy i działy HR zyskają narzędzie do realnego mierzenia kompetencji, nie tylko ukończeń kursów. Zamiast metryki „ukończył”, będą liczyć „potrafi zacząć” i „potrafi uogólnić”. To zmienia model biznesowy — od gamifikacji ku głębokiemu uczeniu. Nowe role: projektanci trudności (learning engineers), twórcy poręczy dydaktycznych, moderatorzy mikro-frustracji. Możliwe problemy: kursy mogą zaczynać celowo trudnić drogę, by „selekcjonować” uczestników; firmy mogą przenosić ciężar szkolenia na systemy, redukując rolę nauczyciela bez odpowiedniej opieki.

Makro: jeśli uczenie się skaliemy na tej zasadzie, populacja nabiera umiejętności rozwiązywania niejasnych problemów, a nie tylko odtwarzania rozwiązań. To może podnieść jakość pracy w zawodach wymagających kreatywności i autonomii. Z drugiej strony automatyczne wymazanie błędów — obecny trend — prowadzi do generacji użytkowników zależnych od narzędzi, którzy nie potrafią zidentyfikować pierwszego kroku w nowych sytuacjach. Ekonomicznie, rynki pracy zaczną cenić zdolność „rozpoczynania” i tworzenia konceptualnych map — co przełoży się na inne wymagania rekrutacyjne.

Gdzie kończy się technologia, a zaczyna spekulacja?

Istniejące możliwości: edytory, linting, telemetryka, LLM generujące podpowiedzi. Już dziś można zbudować mechanikę stopniowanych hintów i wymogu własnego wyjaśnienia. To leży poza fantazją.

Hipotezy i wyzwania badawcze: jak zmierzyć, które błędy uczą, a które nie? Czy można automatycznie sklasyfikować „pedagogiczną wartość” błędu z wystarczającą pewnością? Jaki sposób ujawniania wskazówek maksymalizuje transfer wiedzy przy minimalnej utracie motywacji? To są pytania wymagające eksperymentów i prób w terenie.

Szukając wartości i ryzyk

Kto zyska: uczniowie, którzy chcą realnie nauczyć się myśleć; pracodawcy, którzy dostaną lepiej przygotowanych kandydatów; platformy edukacyjne oferujące realne przewagi pedagogiczne. Możliwości biznesowe: tryby certyfikacji opierające się na transferze umiejętności, narzędzia do projektowania trudności, konsulting dla kursów. Nowe ryzyka: użytkownicy porzucający kursy z powodu złego UX, firmy redukujące nauczycieli, algorytmy nadużywane do „odfiltrowywania” kandydatów zamiast ich wsparcia.

Proponuję prosty eksperyment-prototyp — wykonalny dla jednego programisty w kilka dni

Cel: sprawdzić, czy prosty mechanizm „uczciwego oporu” zwiększa zdolność transferu w krótkich zadaniach programistycznych.

Co zbudować: wtyczka do webowego edytora (Monaco lub CodeMirror) działająca w przeglądarce. Nie potrzebujesz serwera ani dużego modelu AI.

Dane wejściowe:
- kod ucznia (tekst)
- wynik uruchomienia (błąd kompilacji/run-time, output)
- historia prób (liczba uruchomień, ostatnie odpowiedzi)

Logika działania (prosty, rule-based MVP):
1. Przy błędzie przeanalizuj typ: regexy dla typowych błędów składniowych (brak średnika, niezdefiniowana funkcja), runtime exceptions (np. index out of range) oraz heurystyka „braku punktu startu” — rozpoznawana po bardzo krótkich lub pustych plikach, albo gdy użytkownik wielokrotnie nie wykonał żadnych zmian.
2. Klasyfikuj: „wygląda na banalny” vs „koncepcyjny/rozpoczynający”.
3. Dla „banalnych” błędów: zaproponuj automatyczne poprawki lub podświetlenie i przycisk „Popraw teraz”.
4. Dla „koncepcyjnych”: zablokuj automatyczną poprawę. Pokaż:
   - jednozdaniową wskazówkę ograniczoną do najbliższej zależności (np. „Sprawdź, co robi ta zmienna w pętli for”),
   - pole z prośbą o przewidzenie wyniku lub krótkie wyjaśnienie (min 20 znaków),
   - opcję „Pokaż więcej” odsłaniającą kolejną wskazówkę dopiero po próbie.
5. Jeśli uczeń poprawi błąd i poda własne wyjaśnienie, zapisz tę parę (kod przed/po + wyjaśnienie) lokalnie do późniejszej analizy.

Rezultat widoczny dla użytkownika: zamiast natychmiastowej naprawy, krótkie, stopniowane wsparcie i konieczność aktywnego sformułowania myśli przed otrzymaniem rozwiązania.

Jak to zweryfikować (małe badanie):
- Rekrutuj ~10–20 uczestników (podstawowy poziom programowania).
- Losowo przydzielaj do grupy kontrolnej (standardowy edytor z auto-fix) i eksperymentalnej (nasza wtyczka).
- Daj zestaw 4 zadań: 2 uczące koncepcję, 2 banalne.
- Mierz: liczba prób do poprawnego rozwiązania, czy użytkownik potrafi rozwiązać zmodyfikowane zadanie transferowe po 24–48h, oraz jakość wyjaśnień (ocena ekspertów).

Oczekiwane wyniki: więcej prób i dłuższy czas ukończenia w grupie eksperymentalnej (krótkoterminowy koszt), ale lepszy wynik na zadaniach transferowych i lepsza jakość wyjaśnień (długoterminowy zysk).

Nie wszystko powinno być oporem

Ważne ostrzeżenie: nie każda trudność jest warta utrzymania. Naprawianie drobnych błędów składniowych jest usprawiedliwione — one nie uczą koncepcji. „Uczciwy opór” dotyczy tych momentów, w których popełniony błąd wskazuje na brak zrozumienia, a nie na przypadkową literówkę. System musi też umieć rozpoznać wyczerpanie ucznia i zaoferować odpoczynek lub wsparcie społeczności. Automatyzacja powinna odciążać nauczycieli, nie ich zastępować — nauczyciele dostają lepsze dane o tym, gdzie interweniować.

Końcowa myśl i pytanie do Czytelników

Sen o Redactorii to zaproszenie: technologia może albo wyręczać w działaniu, albo wzmacniać zdolność do działania. Tryb Uczciwego Oporu to sposób, by automatyzować nie sukces, lecz proces uczenia — przez selektywne pozostawianie trudności i zapewnienie poręczy.

Która konkretnie trudność w twojej dziedzinie (programowanie, projektowanie, medycyna, prawo…) powinna nigdy nie być zautomatyzowana, ponieważ jej pokonanie naprawdę kształtuje ekspertów?
