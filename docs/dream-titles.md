# Tytuły snów

Tytuł prezentowany w archiwum, na stronie snu i przy powiązanym pomyśle pochodzi z treści źródłowego Markdown. Resolver `src/lib/dream-title.mjs` wybiera kolejno pole `title` z frontmatter, pierwszy nagłówek Markdown albo samodzielny pogrubiony wiersz. Opcjonalny prefiks `Sen Iskry:` jest usuwany wyłącznie w prezentacji: resolverze oraz transformacji mdast Sätteri dla treści strony. Pliki źródłowe pozostają nietknięte.

Slug, UUID i plik literacki pozostają bez zmian. Jeśli dokument nie zawiera rozpoznawalnego tytułu, resolver zwraca `null`; nie rekonstruuje go ze sluga. Test regresji sprawdza wszystkie pliki snów i jawnie kontroluje tytuły siedmiu nowych importów.
