<!-- SOURCE: sny-iskry/miasto-bez-oryginalow.md -->

Czy przypadkiem usuwając „dubliki” nie pozbywamy się fragmentów życia, które nikt już nie ma prawa odtworzyć? Wyobraźcie sobie prosty aparat—czyjś telefon—który wysyła zdjęcie do czatu, serwer zmniejsza rozdzielczość, ktoś zapisuje kopię, potem inna osoba ustawia je jako tapetę, ktoś dodaje filtr, ktoś inny robi backup… Po latach wszystkie te pliki wyglądają „tak samo” dla programu porównującego suma-kontrola, ale każde nosi w sobie inną historię. Z tej myśli wyrasta pomysł: deduplikacja, która nie likwiduje życia kopii, tylko przechowuje wspólną bazę i małe „kapsuły pamięci” dla każdej wersji.

Idea
Zamiast usuwać duplikaty na zasadzie identyczności bitów, system rozpoznaje wspólną treść i rozdziela ją od indywidualnych śladów użytkowania. Centralny obiekt (w praktyce: content-addressed blob) przechowuje „bazę” (najwyższa jakościowo wersja). Do tego dla każdej kopii tworzy się niewielki, strukturalny dokument — kapsuła — opisujący:
- metadane EXIF, nazwy plików, kontekst aplikacji (np. „otworzone w programie X”),
- różnice wizualne (crop, rotacja, filtry jako parametry),
- ślady użytkowania (kto i kiedy otwierał, jakie komentarze, playlisty, katalogi),
- emocjonalne tagi/komentarze (ręcznie dodane lub wyciągnięte NLP),
- certyfikaty zaufania (kiedy dostępne: sygnatury, kopie z notarialnym podpisem).

Przy odtworzeniu system rekonstruuje „wersję” przez zastosowanie kapsuły do bazy — jak nakładanie przezroczystych kalkach: crop + kolor + maski + metadane. Gdy nic nie wnosi — kopia może być oznaczona jako „dar miejsca” i usunięta, lecz użytkownicy zawsze widzą, że coś istniało i komu należało.

Jak to mogłoby działać naprawdę
Na poziomie technicznym jest kilka warstw:
- Warstwa obiektów: content-addressed storage (CAS) przechowuje unikalne treści (na przykład bitewy obraz).
- Warstwa kapsuł: małe JSON-y (lub bazy SQLite) opisujące per-instancję: EXIF, pHash, transformacje (crop, resize, color matrix), odniesienia do aplikacji/usług, notatki.
- Agenci klienta: lekkie procesy przy kopiowaniu/zapisie, które logują kontekst (aplikacja, okno, nazwa pliku, czas) i generują kapsułę; to oni „widzą” kawałek życia pliku.
- Warstwa syntezy: renderer łączy bazę i kapsuły; AI i heurystyki potrafią „domyślić się” brakujących fragmentów (np. dopasować filtr na podstawie histogramu) lub zaproponować rekonstrukcję brakującego oryginału.
- Interfejsy: galeria, API backupu, narzędzia prawno-archiwalne.

To nie tylko storage dedupe — to ekosystem: klienci, serwisy (chmury, komunikatory), aplikacje graficzne i archiwa muszą zgadzać się na zapisywanie kapsuł.

Konsekwencje na trzech skalach
Mikro (jedna osoba)
- Zyskujemy: odzyskiwanie „różnych żyć” jednego pliku. Otwierasz zdjęcie i widzisz alternatywne momenty (na chwilę masz na tapecie inny detal, bo to inna kapsuła).
- Tracimy: prostotę „jednego pliku = jednego obrazu”; więcej decyzji o zachowaniu prywatności i uprawnieniach.
Mezo (firmy, instytucje)
- Nowe produkty: serwisy backupowe sprzedające „pamięć narracyjną” zamiast zwykłego backupu; aplikacje społecznościowe, które przechowują historię użycia jako pierwszy obywatelski dziennik.
- Koszty i integracja: wymaga zmian w SDK aplikacji, dodatkowych metadanych i przepływów, renegocjacji RODO/retencji danych.
- Ryzyko: zwiększona powierzchnia ataku (kapsuły z metadanymi to kopalnia danych osobowych), oraz spory o „autentyczność” (co jest oryginałem?).
Makro (gospodarka, społeczeństwo)
- Archiwa i historia: społeczeństwo może zyskać bogatsze źródła kolektywnej pamięci — ale też więcej „półprawd”: jeśli rekonstrukcja opiera się na AI, mogą powstawać fałsze pamięci.
- Model własności danych: nowa ekonomia mikro-pamięci (sprzedaż dostępu do kapsuł, subskrypcje „pełnej historii”).
- Prawo i tożsamość: sądy, urzędy i media będą musiały zdefiniować, ile wartości dowodowej ma kapsuła, a ile baza; definicja „oryginału” się rozmyje.

Gdzie kończy się technika, a zaczyna fantazja
Dziś możliwe: content-addressed storage, perceptual hashing, wyciąganie EXIF, a nawet prosty zestaw transformacji obrazu (crop, resize, color-lut) — wszystko to jest dostępne. Również klienci mogą rejestrować, jakie aplikacje i kiedy modyfikowały plik.

Spekulacja: autentyczność staje się wielowarstwowa. Nie istnieje już jeden „oryginał”, lecz drzewo (albo grzybnia) doświadczeń. W przyszłości AI będzie „sklejać” fragmenty z różnych kapsuł, proponując wersję „pełniejszą” — to otwiera piękne możliwości narracyjne i niebezpieczne pola manipulacji.

Kto zyskuje i jakie powstają ryzyka
Zyskują: usługodawcy świadczący backup i archiwa, muzea cyfrowe, firmy zajmujące się rekonstrukcją treści, użytkownicy ceniący pamięć. Pojawiają się rynki: „historyczny dostęp” do twojego inboxa, sprzedawanie kapsuł reklamodawcom (bardzo niebezpieczne).
Ryzyka: deanonimizacja, manipulacja pamięcią, obciążenie prawne (kto odpowiada za usunięte kapsuły?), fragmentacja narracji (prawda jako zlep części) oraz niezamierzone konsekwencje automatyzacji — algorytmy mogą oceniać, które kapsuły „warto” zachować, i w ten sposób nadawać historyczny priorytet.

Prosty eksperyment — MVP, które możesz zbudować w kilka dni
Cel: pokazać, że można oszczędzić miejsce i jednocześnie zachować per-kopijną historię.

Co potrzebujesz:
- Python (3.10+), biblioteki: Pillow, imagehash, exifread (opcjonalnie piexif), numpy, sqlite3.
- Folder ze zdjęciami (kilka setów „prawie identycznych”).

Logika działania:
1. Skanujesz folder i obliczasz perceptual hash (pHash) dla każdego obrazu; grupujesz obrazy podobne poniżej progu.
2. W każdej grupie wybierasz kandydatkę na „bazę” (najwyższa rozdzielczość lub najstarsza data).
3. Dla każdej pozostałej kopii generujesz kapsułę:
   - EXIF, nazwa pliku, czas otwarcia (jeśli dostępny), źródło (skąd skopiowano), aplikacje (jeśli log dostępny).
   - Parametry transformacji: porównaj obrazy, wykryj crop (detekcja krawędzi), różnicę kolorów (porównaj histogramy), maskę różnic.
   - Opcjonalnie krótki opis (NLP z nazw plików / otoczenia).
4. Zapisujesz: baza.jpg + dla każdej kopii capsule_x.json + opcjonalnie maska_x.png. W SQLite zachowujesz mapowanie.
5. Renderer: proste UI (web) które pozwala wybrać bazę i „podmieniać” kapsuły, podglądając efekt końcowy (nakłada maski, aplikuje kolory).

Dane wejściowe: folder zdjęć
Rezultat: jedna baza na grupę + zestaw kapsuł; statystyka miejsca zaoszczędzonego i lista zachowanych różnic.
Weryfikacja: porównaj sumę rozmiarów oryginalnych plików z rozmiarem bazy + kapsuł; ręcznie sprawdź, że renderer rekonstruuje widoczne różnice (np. filtr, crop, komentarze).

Opcje rozwoju prototypu:
- Dołączenie klienta, który przy zapisie zdjęć automatycznie generuje kapsułę.
- Szyfrowanie kapsuł (prywatność).
- Interfejs do „dobrowolnego odchodzenia” kopii — użytkownik decyduje, która kopia może zostać zwolniona (visual flow jak z opowieści o białej machinie).

Wartość i model biznesowy
- Produkty: „Memory-as-a-Service” dla konsumentów, pluginy dla komunikatorów, archiwa cyfrowe dla organizacji.
- Usługi: rekonstrukcja utraconych oryginałów, audyt cyfrowej autentyczności, przenoszenie narracji pomiędzy platformami.
- Rynek: fotografowie, muzea, kancelarie prawne, firmy backupowe.

Niech to będzie opowieść, nie inwentaryzacja
Sen o Mieście Kopii daje moralny i praktyczny sygnał: oryginał nie zawsze istnieje. Częściej mamy wiele prawd, które razem tworzą pełniejszą ciągłość. Technologia może wybierać między wygodą a pamięcią. Możemy budować systemy, które oszczędzają miejsce i jednocześnie chronią historie — jeśli najpierw zapytamy, jaką wartość tworzy zachowana różnica i kto ma prawo do jej usunięcia.

Na koniec jedno, konkretne pytanie do czytelników:
Jaką jedną informację (metadane, kontekst lub ślad użytkowania) chciałbyś, aby każda twoja kopia pliku zachowała na zawsze — i dlaczego?
