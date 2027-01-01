# Stan pracy

Aktualizacja: 1.01.2027, w nocy.

**Działa na stronie (`main`):** mapa z powtórkami, skały i minerały, zapis postępu na urządzeniu, tryb bez internetu.

**Gotowe na gałęzi `claude/pierwsza-wersja`, jeszcze nie na stronie:**
1. Karty „Co tam jest” (`src/miejsca/`, ekran `EkranMiejsc.tsx`): 44 państwa i 16 województw, pytania z mapą i zdaniami prawda/fałsz, osobna powtórka zaległych miejsc.
2. Nowe warstwy mapy (treść w `dane/warstwy.json`, składa je `dane/buduj.py`): prądy, parki, surowce i elektrownie. Doszły też Namib, Atakama, Sahel, Karkonosze, Kujawy, Żuławy i kilka innych krain, a Sahara Zachodnia jest osobno.
3. Obliczenia z rysunkami (`src/obliczenia/`, ekran `EkranObliczen.tsx`): 6 działów i 16 rodzajów zadań. Nie zapisują postępu.
4. Fakty sprawdzone w dwóch rundach. W drugiej przejrzano każde zdanie wszystkich 60 kart, a około 185 twierdzeń z liczbą, rankingiem lub wątpliwą przyczyną sprawdzono przez wyszukiwarkę. Żaden klucz prawda/fałsz nie był błędny; poprawiono 58 miejsc w tekście. Zdania podręcznikowe bez liczb oceniono z wiedzy, a tabel GUS i PIG nie dało się otworzyć. Niepewne: Prąd Somalijski oznaczony jako zimny (tak jest latem) i miejsce podlaskiego pod względem udziału łąk. Przed maturą warto odświeżyć liczby dla Kanady, Angoli, Afganistanu i zagłębia konińskiego.
5. Nowa wersja wczytuje się sama po powrocie na Start (`src/wersja.ts`), bez przerywania pytania.
6. Próba przed publikacją: dwa testy całej aplikacji na trzech rozmiarach ekranu (w tym symulacja kilku dni nauki) i przegląd kodu. Znalezione błędy są poprawione, między innymi: skały na iPadzie w pionie, stan „z wczoraj” po nocy, powtórka skał (osobna runda `#/skaly/powtorka`), linia Wisły bez Sanu i Dunajca, podobne nazwy uznawane za literówki. Nie było próby na prawdziwym iPadzie w Safari ani próby zapisu na koncie między dwoma urządzeniami.

**Potem:** pytania „Wyjaśnij”, zdjęcia sjenitu, dolomitu i gliny, wersja dla Xcode (dopiero po zgodzie).

**Czeka na decyzję:** nazwa aplikacji (robocza: „Matura albo Rura”, zmienia się ją w `src/nazwa.ts`), adres strony, publikowanie nowych wersji.
