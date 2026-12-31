# Geo-app

Aplikacja do nauki geografii do matury rozszerzonej: mapa świata, Europy i Polski, skały i minerały, powtórki rozłożone w czasie.

Działa w przeglądarce na iPadzie, telefonie i komputerze. Po dodaniu do ekranu początkowego działa też bez internetu.

## Co jest w aplikacji

- **Mapa:** państwa, stolice, rzeki, jeziora, góry, wyżyny, niziny, morza, wyspy, cieśniny, zatoki, prądy morskie, a dla Polski województwa, ich stolice, krainy, parki narodowe, surowce i elektrownie. Trzy tryby: Nazwij, Wskaż, Oglądaj.
- **Co tam jest:** 44 państwa i 16 województw. Opis bez nazwy i pięć miejsc na mapie, jak w arkuszu, potem trzy zdania prawda/fałsz i karta miejsca.
- **Skały i minerały:** rozpoznawanie po zdjęciu i po cechach, opis powstania, uzasadnienie oceniane od razu na urządzeniu.
- **Obliczenia z rysunkami:** azymut, skala, wysokość Słońca, czas słoneczny, spadek i temperatura, z rachunkiem krok po kroku.
- **Postęp:** co umiesz, co się myli i co jest dziś do powtórki.
- **Opcjonalnie:** konto Google (postęp na każdym urządzeniu) i komentarz AI do uzasadnień.

Bez konta i bez AI aplikacja działa normalnie, a postęp zapisuje się na urządzeniu.

## Jak ją uruchomić w internecie

Rób kroki po kolei. Po kroku 1 aplikacja już działa, reszta to dodatki. Nazwy przycisków mogą się z czasem trochę zmienić.

### 1. Strona (Vercel)

1. Wejdź na vercel.com i zaloguj się przez GitHub.
2. Wybierz **Add New → Project** i zaimportuj repozytorium `Geo-app`.
3. Niczego nie zmieniaj w ustawieniach, naciśnij **Deploy**.
4. Po chwili dostaniesz adres strony (kończy się na `.vercel.app`). Otwórz go na iPadzie w Safari i naciśnij **Udostępnij → Do ekranu początkowego**. Od tej pory otwieraj aplikację z ikony.

Vercel publikuje gałąź `main`. Dopóki nowa wersja jest na innej gałęzi, trzeba ją najpierw połączyć z `main`.

### 2. Baza (Supabase)

1. Na supabase.com załóż projekt (darmowy wystarczy).
2. Otwórz **SQL Editor**, wklej całą zawartość pliku `supabase/schemat.sql` i naciśnij **Run**. Można to zrobić drugi raz, nic się nie skasuje.
3. W **Authentication → URL Configuration** wpisz adres strony z Vercel jako **Site URL** i dodaj go też do **Redirect URLs**.
4. W **Authentication → Providers** (albo **Sign In / Providers**) otwórz **Google** i skopiuj **Callback URL**. Zostaw tę kartę otwartą.

Darmowy projekt zasypia po około tygodniu bez ruchu. Wtedy w panelu Supabase naciśnij **Resume project**. Mapa i skały działają także wtedy.

### 3. Logowanie (Google)

1. Na console.cloud.google.com utwórz projekt i otwórz **Google Auth Platform**.
2. Wypełnij podstawowe dane (nazwa aplikacji, adres e-mail), a w **Audience** wybierz **External**.
3. W **Clients → Create client** wybierz **Web application** i wpisz:
   - **Authorized JavaScript origins:** adres strony z Vercel, bez ukośnika na końcu,
   - **Authorized redirect URIs:** Callback URL skopiowany z Supabase.
4. Skopiuj **Client ID** i **Client Secret** do karty Google w Supabase, włącz ją i zapisz.
5. W **Audience** naciśnij **Publish app**. Bez tego zalogują się tylko osoby z listy testowej.

### 4. Połączenie strony z bazą

1. W Supabase naciśnij **Connect** u góry projektu. Potrzebny jest adres projektu (**Project URL**) i **Publishable key** (zaczyna się od `sb_publishable_`).
2. W Vercel w **Settings → Environment Variables** dodaj dwie zmienne typu **Config**:
   - `VITE_SUPABASE_URL`: adres projektu,
   - `VITE_SUPABASE_PUBLISHABLE_KEY`: klucz.
3. W Vercel w **Deployments** uruchom ostatnią wersję ponownie (**Redeploy**). Bez tego strona nie zobaczy nowych ustawień.
4. Otwórz aplikację i zaloguj się przez Google.

### 5. Ocena AI (opcjonalnie, płatna)

1. Na platform.claude.com ustaw miesięczny limit wydatków i wyłącz automatyczne doładowanie (auto-reload).
2. Utwórz klucz API. Widać go tylko raz.
3. Dodaj go w Vercel jako `ANTHROPIC_API_KEY`, typ **Secret**, i zrób **Redeploy**.
4. Zaloguj się w aplikacji, a potem w Supabase w **SQL Editor** uruchom `select public.ustaw_wlasciciela();`. Wynik pokaże adres e-mail konta, które będzie miało włącznik. Sprawdź, czy to właściwy.
5. W aplikacji wejdź w **Konto → Ocena AI** i naciśnij **Włącz AI dla wszystkich**. Tym samym przyciskiem wyłączysz ją w każdej chwili.

AI jest na początku wyłączona i działa tylko dla zalogowanych osób, które się na nią zgodziły. Limit to 40 ocen dziennie na osobę i 300 dziennie razem. Można go zmienić w Supabase w tabeli `ustawienia`. Treść odpowiedzi trafia wtedy do Anthropic i jest tam przechowywana do 30 dni.

> **Klucze:** `ANTHROPIC_API_KEY` i Client Secret z Google wpisuj tylko w ustawieniach Vercel i Supabase. Nigdy w plikach tego repozytorium, bo jest publiczne. Klucza Supabase zaczynającego się od `sb_secret_` ta aplikacja nie potrzebuje.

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
| Ocena uzasadnień na urządzeniu | `src/skaly/ocena.ts`, `tekst.ts`, `slowa.ts`, `fakty.ts` |
| Lista zwykłych słów (`src/skaly/zwykle.json`) | `dane/zwykle.ts`, uruchom po zmianie kryteriów |
| Inne nazwy obiektów i literówki | `src/nauka/aliasy.json`, `src/nauka/nazwy.ts` |
| Ocena przez AI | `api/ocena.js`, `src/skaly/ai.ts` |
| Powtórki | `src/nauka/powtorki.ts` |
| Mapa i kula ziemska | `src/mapa/globus.ts` |

## Źródła

Mapy: Natural Earth (domena publiczna) i własne, przybliżone kształty krain, zatok i cieśnin. Zdjęcia skał: Smithsonian National Museum of Natural History (CC0), USGS (domena publiczna) oraz materiały z zpe.gov.pl i autorzy wymienieni w aplikacji na stronie „Źródła map i zdjęć”. Zdjęcia zachowują swoje licencje, podane przy każdym z nich. Lista zwykłych słów `src/skaly/zwykle.json` powstała z FrequencyWords (Hermit Dave, OpenSubtitles 2018) i pozostaje na licencji CC BY-SA 4.0.
