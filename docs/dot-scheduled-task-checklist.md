# Do ustalenia w DOT i Scheduled Task „Sny Iskry”

- **Przepływ:** Scheduled Task „Sen Iskry” uruchamia Iskrę w panelu OpenAI codziennie o 7:00. Iskra tworzy tam sen; następnie DOT bierze odpowiedź i buduje z niej plik Markdown dla HAP.
- **Daty:** DOT powinien zapisać `publishedAt` jako `YYYY-MM-DD` w metadanych snu, odpowiadające dacie wygenerowania. Interpretacja Writera powinna dziedziczyć tę datę albo otrzymywać własne, jasno nazwane pole daty.
- **Tytuł i podtytuł:** ustal jeden format Markdown/frontmatter dla tytułu snu oraz podtytułu interpretacji. Starsze interpretacje nie mają nagłówka H1; nowsze czasem powtarzają tytuł snu przed właściwym podtytułem.
- **Akapity:** zachowaj granice akapitów z odpowiedzi Iskry jako puste linie Markdown. Nie zamieniaj ich na poziome kreski (`---`, `***`, `___`). W `sny-iskry/ostatnia-soczewka.md` były cztery `***`; usunięto je bez zmiany słów opowieści.
- **Kontrola konwersji:** porównaj odpowiedź Iskry w panelu OpenAI z plikiem MD utworzonym przez DOT. Ustal, czy DOT dodaje `***`, i usuń tę konwersję z procesu.
