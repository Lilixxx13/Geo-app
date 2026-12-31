# Stan pracy

Aktualizacja: 31.12.2026, wieczór.

**Działa na stronie (`main`):** mapa z powtórkami, skały i minerały, zapis postępu na urządzeniu, tryb bez internetu.

**W budowie (`claude/pierwsza-wersja`):**
1. Karty „Co tam jest” (`src/miejsca/`, ekran `EkranMiejsc.tsx`): ekran i treść 60 miejsc gotowe, trwa niezależne sprawdzanie faktów.
2. Nowe warstwy mapy (treść w `dane/warstwy.json`, składa je `dane/buduj.py`): prądy, parki, surowce i elektrownie są na mapie, trwa sprawdzanie faktów. Doszły też Namib, Atakama, Sahel, Karkonosze, Kujawy, Żuławy i kilka innych krain, a Sahara Zachodnia jest osobno.
3. Obliczenia z rysunkami (`src/obliczenia/`, ekran `EkranObliczen.tsx`): gotowe, 6 działów i 16 rodzajów zadań. Nie zapisują postępu.
4. Trwa test nowych działów przez osobnego agenta. Potem poprawki i pełne sprawdzenie.

**Potem:** pytania „Wyjaśnij”, zdjęcia sjenitu, dolomitu i gliny, wersja dla Xcode (dopiero po zgodzie).

**Czeka na decyzję:** nazwa aplikacji (robocza: „Matura albo Rura”, zmienia się ją w `src/nazwa.ts`), adres strony, publikowanie nowych wersji.
