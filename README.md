# Geo-app

Aplikacja do nauki geografii do matury rozszerzonej: mapa świata, Europy i Polski, skały i minerały, powtórki rozłożone w czasie.

Działa w przeglądarce na iPadzie, telefonie i komputerze. Po dodaniu do ekranu początkowego działa też bez internetu.

## Co jest w pierwszej wersji

- **Mapa:** państwa, stolice, rzeki, jeziora, góry, wyżyny, niziny, morza, wyspy, cieśniny, zatoki, a dla Polski województwa, ich stolice i krainy. Trzy tryby: Nazwij, Wskaż, Oglądaj.
- **Skały i minerały:** rozpoznawanie po zdjęciu i po cechach, opis powstania, uzasadnienie oceniane od razu na urządzeniu.
- **Postęp:** co umiesz, co się myli i co jest dziś do powtórki.
- **Opcjonalnie:** konto Google (postęp na każdym urządzeniu) i komentarz AI do uzasadnień.

Bez konta i bez AI aplikacja działa normalnie, a postęp zapisuje się na urządzeniu.

## Jak ją uruchomić w internecie

Rób kroki po kolei. Po kroku 1 aplikacja już działa, reszta to dodatki.

### 1. Strona (Vercel)

1. Wejdź na vercel.com i zaloguj się przez GitHub.
2. Wybierz **Add New → Project** i zaimportuj repozytorium `Geo-app`.
3. Niczego nie zmieniaj w ustawieniach, naciśnij **Deploy**.
4. Po chwili dostaniesz adres strony. Otwórz go na iPadzie w Safari, naciśnij **Udostępnij → Do ekranu początkowego**.

Vercel publikuje gałąź `main`. Dopóki nowa wersja jest na innej gałęzi, trzeba ją najpierw połączyć z `main`.

### 2. Logowanie i zapis postępu (Supabase i Google)

1. Na supabase.com załóż projekt.
2. Otwórz **SQL Editor**, wklej całą zawartość pliku `supabase/schemat.sql` i naciśnij **Run**.
3. W **Authentication → URL Configuration** wpisz adres swojej strony z Vercel jako **Site URL** i dodaj go też do **Redirect URLs**.
4. W **Authentication → Providers → Google** skopiuj **Callback URL**. Zostaw tę kartę otwartą.
5. Na console.cloud.google.com/auth utwórz projekt, a potem klienta typu **Web application**:
   - **Authorized JavaScript origins:** adres strony z Vercel,
   - **Authorized redirect URIs:** Callback URL skopiowany z Supabase.
6. W zakładce **Audience** ustaw **External** i opublikuj aplikację (**In production**). Bez tego zalogują się tylko osoby z listy testowej.
7. Skopiuj **Client ID** i **Client Secret** do karty Google w Supabase i włącz logowanie.
8. W Supabase w **Settings → API Keys** skopiuj **Publishable key**, a adres projektu z ustawień API.
9. W Vercel w **Settings → Environment Variables** dodaj:
   - `VITE_SUPABASE_URL`: adres projektu,
   - `VITE_SUPABASE_PUBLISHABLE_KEY`: klucz z poprzedniego punktu.
10. W Vercel uruchom **Redeploy**, żeby strona przeczytała nowe ustawienia.

### 3. Komentarz AI (opcjonalnie, płatne)

1. Na platform.claude.com załóż konto, doładuj je i ustaw miesięczny limit wydatków.
2. Utwórz klucz API i dodaj go w Vercel jako `ANTHROPIC_API_KEY`. Potem **Redeploy**.

Komentarz AI działa tylko dla zalogowanych. Limit to 40 ocen dziennie na osobę i 300 dziennie razem. Limity są w pliku `supabase/schemat.sql`.

> **Klucze:** `ANTHROPIC_API_KEY` i Client Secret z Google wpisuj tylko w ustawieniach Vercel i Supabase. Nigdy w plikach tego repozytorium, bo jest publiczne.

## Dla osoby, która zmienia kod

```
npm install
npm run dev        # podgląd na komputerze
npx vitest run     # testy
npm run build      # wersja do publikacji
```

| Co | Gdzie |
|---|---|
| Lista obiektów na mapie | `dane/obiekty.py`, `dane/stolice.py` (potem `dane/buduj.py`) |
| Skały, minerały i kryteria oceny | `src/skaly/dane.ts` (potem `npm run kryteria`) |
| Ocena uzasadnień na urządzeniu | `src/skaly/ocena.ts` |
| Ocena przez AI | `api/ocena.js` |
| Powtórki | `src/nauka/powtorki.ts` |
| Mapa i kula ziemska | `src/mapa/globus.ts` |

## Źródła

Mapy: Natural Earth (domena publiczna) i własne, przybliżone kształty krain, zatok i cieśnin. Zdjęcia skał: Smithsonian National Museum of Natural History (CC0) oraz materiały z zpe.gov.pl i autorzy wymienieni w aplikacji na stronie „Źródła map i zdjęć”. Zdjęcia zachowują swoje licencje, podane przy każdym z nich.
