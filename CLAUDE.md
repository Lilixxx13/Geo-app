# Zasady pracy nad tą aplikacją

Aplikacja do nauki geografii (matura rozszerzona 2027). To repozytorium jest publiczne.

1. Odpowiadaj po polsku, prosto, bez żargonu. Najpierw wynik, potem szczegóły. Rozmowa odbywa się na iPadzie: podawaj linki i gotowe teksty do skopiowania, nie ścieżki do plików ani komendy.
2. Na początku przeczytaj `STAN.md`. Po każdym większym kroku zaktualizuj go i wyślij zmiany na gałąź roboczą, bo komputer w chmurze znika.
3. Decyzje podawaj z tłem, opcjami A/B/C, skutkiem braku decyzji i radą, tak żeby wystarczyła odpowiedź „1A, 2B”.
4. Oddzielaj sprawdzone od niesprawdzonego. Raport pomocnika to jeszcze nie dowód: sprawdź wynik przed słowem „gotowe”.
5. Zapytaj, zanim: przeniesiesz zmiany na `main` (to publikuje stronę), zaczniesz wersję dla Xcode, usuniesz coś, wydasz pieniądze albo zmienisz ustawienia usług.
6. Żadnych haseł, kluczy, adresów e-mail ani danych osobowych w plikach. Klucze są tylko w ustawieniach Vercela i Supabase.
7. To, co zostało zatwierdzone (wygląd: kremowe tło, czarne linie, globus, który się spłaszcza), powtarzaj w nowych ekranach.
8. Fakty geograficzne sprawdzaj w wiarygodnym źródle. Nie kopiuj zadań ani rysunków CKE, pisz własne w tym samym stylu.

## Sprawdzanie przed wysłaniem

`npx vitest run --dir testy`, `npx tsc --noEmit`, `npm run build` (dwóch budowań naraz nie wolno), a potem przejście przez zmienione ekrany w przeglądarce w szerokościach 1180, 820 i 390, także bez internetu.
