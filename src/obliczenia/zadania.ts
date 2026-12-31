/* Zadania rachunkowe: losowanie liczb, czytanie odpowiedzi i nazwanie typowego błędu. Same obliczenia, bez Reacta. */
import { odmiana } from '../nauka/powtorki.ts'

export type Los = () => number
/** Powtarzalny los z ziarna, potrzebny w testach. */
export const zZiarna = (ziarno: number): Los => {
  let a = ziarno >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
export type IdDzialu = 'azymut' | 'skala' | 'slonce' | 'czas' | 'spadek' | 'temperatura'
/** „ile” to liczba rodzajów zadań w dziale. Rodzaje są ułożone od najłatwiejszego. */
export const DZIALY_OBLICZEN: { id: IdDzialu; n: string; ile: number; rodzaje: string[] }[] = ([
  ['azymut', 'Azymut', ['pomiar', 'powrot', 'kierunek']],
  ['skala', 'Skala mapy', ['teren', 'mapa']],
  ['slonce', 'Wysokość Słońca', ['rownonoc', 'przesilenie', 'zwrotniki', 'szerokosc']],
  ['czas', 'Czas słoneczny', ['poludnie', 'godzina', 'dlugosc']],
  ['spadek', 'Spadek', ['rzeka', 'teren']],
  ['temperatura', 'Temperatura', ['wgore', 'wdol']],
] as [IdDzialu, string, string[]][]).map(([id, n, rodzaje]) => ({ id, n, ile: rodzaje.length, rodzaje }))

export type Rysunek =
  | { r: 'azymut'; tryb: 'pomiar' | 'powrot' | 'kierunek'; kat: number; tlo: number }
  | { r: 'skala'; cm: number; naCm: number; skala: number; szukane: 'teren' | 'mapa'; teren: string; tlo: number }
  | { r: 'slonce'; fi: number; lato: -1 | 0 | 1; h: number; strona: 'N' | 'S'; data: string; szukane: 'h' | 'fi' }
  | { r: 'czas'; a: Miejsce; b: Miejsce; szukane: 'godzina' | 'dlugosc' }
  | { r: 'spadek'; rzeka: boolean; gora: number; dol: number; dlug: number; wynik: number }
  | { r: 'temperatura'; gora: Stacja; dol: Stacja; roznica: number; szukane: 'gora' | 'dol' }
export interface Miejsce { n: string; dl: number; t: number }
export interface Stacja { h: number; t: number }
/** „kat” liczy się w minutach kątowych (N i E dodatnie), „czas” w minutach od północy, „kierunek” w stopniach azymutu. */
export type Typ = 'liczba' | 'kat' | 'czas' | 'kierunek'
export interface Pulapka { x: number; t: string; tol?: number }
export interface Zadanie {
  dzial: IdDzialu; rodzaj: string; tytul: string; tresc: string
  /** podpis pola */ pole: string; typ: Typ; jedn: string
  /** znaki, których brakuje na klawiaturze ekranowej */ wstaw: string[]
  /** litery półkul, jeśli trzeba je dopisać */ polkule?: 'NS' | 'EW'
  odp: number; tol: number; odpTekst: string
  kroki: string[]; czesty: string; pulapki: Pulapka[]; rys: Rysunek
}

export const KIERUNKI: [string, string][] = [['N', 'północ'], ['NE', 'północny wschód'], ['E', 'wschód'], ['SE', 'południowy wschód'], ['S', 'południe'], ['SW', 'południowy zachód'], ['W', 'zachód'], ['NW', 'północny zachód']]
/** Nachylenie osi Ziemi, czyli największa deklinacja Słońca: 23°26′. */
export const DEKLINACJA = 23 * 60 + 26
const D = '23°26′'

export const liczba = (x: number, miejsc = 2) => {
  const [c, u] = Math.abs(x).toFixed(miejsc).split('.'), ulamek = (u ?? '').replace(/0+$/, '')
  const s = (c.length > 4 ? c.replace(/\B(?=(\d{3})+$)/g, ' ') : c) + (ulamek ? ',' + ulamek : '')
  return x < 0 && s !== '0' ? '−' + s : s
}
export const kat = (m: number) => { const a = Math.abs(m); return `${Math.floor(a / 60)}°${a % 60 ? String(a % 60).padStart(2, '0') + '′' : ''}` }
export const szer = (m: number) => kat(m) + (m < 0 ? 'S' : 'N')
export const dlug = (st: number) => Math.abs(st) + '°' + (st < 0 ? 'W' : st > 0 ? 'E' : '')
export const godz = (m: number) => { const x = ((m % 1440) + 1440) % 1440; return `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}` }
const trwa = (m: number) => { const g = Math.floor(m / 60), r = m % 60; return [g && `${g} h`, r && `${r} min`].filter(Boolean).join(' ') || '0 min' }
export const temp = (t: number) => liczba(t, 1) + '°C'
const odl = (m: number) => (m >= 1000 ? `${liczba(m / 1000, 3)} km` : `${liczba(m)} m`)

const calk = (los: Los, od: number, doo: number, krok = 1) => od + krok * Math.floor(los() * (Math.floor((doo - od) / krok) + 1))
const wybierz = <T,>(los: Los, l: readonly T[]): T => l[Math.floor(los() * l.length)]
const obrot = (x: number) => ((x % 360) + 360) % 360
const setna = (x: number) => Math.round(x * 100) / 100
type Tresc = Omit<Zadanie, 'dzial' | 'rodzaj'>

/* ---------- azymut ---------- */
const CWIARTKI = ['między północą (0°) a wschodem (90°)', 'między wschodem (90°) a południem (180°)', 'między południem (180°) a zachodem (270°)', 'między zachodem (270°) a północą (360°)']
function azymut(los: Los, rodzaj: string): Tresc {
  const tlo = calk(los, 0, 3), wsp = { typ: 'liczba' as Typ, jedn: '°', wstaw: [], tol: 5 }
  let a = calk(los, 15, 345, 5)
  while (a % 90 === 0) a = calk(los, 15, 345, 5)
  if (rodzaj === 'powrot') {
    const w = obrot(a + 180)
    return {
      ...wsp, tytul: 'Jakim azymutem wrócić?', tresc: `Droga z A do B ma azymut ${a}°. Podaj azymut drogi powrotnej, z B do A. Można przeciągnąć promień albo wpisać liczbę.`, pole: 'Azymut z B do A',
      odp: w, odpTekst: `${w}°`,
      kroki: ['Powrót to kierunek dokładnie odwrotny, czyli pół obrotu: 180°.', a < 180 ? `${a}° to mniej niż 180°, więc trzeba dodać: ${a}° + 180° = ${w}°.` : `${a}° to więcej niż 180°, więc trzeba odjąć: ${a}° − 180° = ${w}°.`],
      czesty: 'Odejmowanie od 360° zamiast dodania albo odjęcia 180°.',
      pulapki: [{ x: a, t: 'To azymut z A do B, czyli drogi tam. Powrót różni się o 180°.' }, { x: 360 - a, t: 'To wynik odejmowania od 360°. Powrót liczy się inaczej: o 180° więcej albo mniej.' }, { x: a + 90, t: 'To skręt o 90°. Zawrócić znaczy skręcić o 180°.' }, { x: a - 90, t: 'To skręt o 90°. Zawrócić znaczy skręcić o 180°.' }],
      rys: { r: 'azymut', tryb: 'powrot', kat: a, tlo },
    }
  }
  if (rodzaj === 'kierunek') {
    const i = calk(los, 0, 7), x = obrot(i * 45 + calk(los, -14, 14)), [skrot, nazwa] = KIERUNKI[i]
    const w = (k: number, t: string): Pulapka => ({ x: obrot(k), t })
    return {
      typ: 'kierunek', jedn: '', wstaw: [], tol: 0, tytul: 'Jaki to kierunek?', tresc: `Szlak z punktu A biegnie na azymut ${x}°. Wybierz najbliższy z ośmiu kierunków.`, pole: 'Kierunek',
      odp: i * 45, odpTekst: `${nazwa} (${skrot})`,
      kroki: ['Zgodnie z ruchem wskazówek zegara: północ 0°, wschód 90°, południe 180°, zachód 270°.', 'Kierunki pośrednie leżą w połowie drogi: 45°, 135°, 225° i 315°.', `${x}° leży najbliżej ${i * 45 === 0 && x > 180 ? 360 : i * 45}°, a to ${nazwa}, w skrócie ${skrot}.`],
      czesty: 'Zamiana wschodu z zachodem: 90° to wschód, 270° to zachód.',
      pulapki: [w(360 - i * 45, 'Wschód zamieniony z zachodem: 90° to wschód, 270° to zachód.'), w(i * 45 + 180, 'To kierunek przeciwny.'), w(180 - i * 45, 'Północ zamieniona z południem: 0° to północ, 180° to południe.'), w(i * 45 + 45, 'Blisko, to kierunek obok.'), w(i * 45 - 45, 'Blisko, to kierunek obok.')],
      rys: { r: 'azymut', tryb: 'kierunek', kat: x, tlo },
    }
  }
  return {
    ...wsp, tytul: 'Jaki jest azymut z A do B?', tresc: 'Przeciągnij promień tak, żeby wskazywał punkt B, albo wpisz liczbę. Wystarczy dokładność do 5°.', pole: 'Azymut z A do B',
    odp: a, odpTekst: `${a}°`,
    kroki: ['Azymut mierzy się w miejscu, z którego się rusza, czyli tutaj w A.', 'Zawsze zaczyna się od północy i idzie zgodnie z ruchem wskazówek zegara.', `Kierunek na B leży ${CWIARTKI[Math.floor(a / 90)]}, a dokładnie to ${a}°.`],
    czesty: 'Mierzenie kąta w lewo. Azymut rośnie tylko w prawo, dlatego na zachodzie ma 270°, a nie 90°.',
    pulapki: [{ x: 360 - a, t: 'Kąt jest zmierzony w złą stronę. Od północy idzie się w prawo, jak wskazówki zegara.' }, { x: a + 180, t: 'To azymut w drugą stronę, z B do A.' }, { x: 90 - a, t: 'Kąt jest liczony od wschodu. Zero azymutu leży na północy.' }, { x: a - 90, t: 'Kąt jest liczony od wschodu. Zero azymutu leży na północy.' }, { x: 180 - a, t: 'Kąt jest liczony od południa. Zero azymutu leży na północy.' }],
    rys: { r: 'azymut', tryb: 'pomiar', kat: a, tlo },
  }
}

/* ---------- skala ---------- */
const PARY = [['schroniskiem', 'szczytem'], ['mostem', 'kościołem'], ['leśniczówką', 'przystanią'], ['dworcem', 'zamkiem'], ['parkingiem', 'wieżą widokową'], ['młynem', 'kapliczką']]
const SKALE = [10_000, 25_000, 50_000, 75_000, 100_000, 200_000]
function skala(los: Los, rodzaj: string): Tresc {
  const sk = wybierz(los, SKALE), cm = sk % 50_000 && sk > 10_000 ? calk(los, 3, 10) : calk(los, 5, 20) / 2, naCm = sk / 100, m = cm * naCm, [a, b] = wybierz(los, PARY), tlo = calk(los, 0, 3)
  const skT = `1 : ${liczba(sk)}`, jeden = `1 cm na mapie to ${liczba(sk)} cm w terenie, czyli ${odl(naCm)}.`
  if (rodzaj === 'mapa') return {
    tytul: 'Ile to na mapie?', tresc: `Między ${a} (A) a ${b} (B) jest w terenie ${odl(m)} w linii prostej. Ile centymetrów ma ten odcinek na mapie w skali ${skT}?`, pole: 'Odległość na mapie', typ: 'liczba', jedn: 'cm', wstaw: [],
    odp: cm, tol: 0.05, odpTekst: `${liczba(cm)} cm`,
    kroki: [jeden, `Trzeba sprawdzić, ile razy ${odl(naCm)} mieści się w ${odl(m)}${naCm < 1000 && m >= 1000 ? `, czyli w ${liczba(m)} m` : ''}.`, naCm >= 1000 ? `${liczba(m / 1000, 3)} km : ${liczba(naCm / 1000)} km = ${liczba(cm)}, więc na mapie jest ${liczba(cm)} cm.` : `${liczba(m)} m : ${liczba(naCm)} m = ${liczba(cm)}, więc na mapie jest ${liczba(cm)} cm.`],
    czesty: 'Zła zamiana jednostek. 1 km to 1000 m, a to 100 000 cm.',
    pulapki: [...przecinki(cm, 0.05, '1 km = 1000 m = 100 000 cm.'), { x: naCm / m, t: 'Dzielenie jest w złą stronę: odległość w terenie dzieli się przez to, ile oznacza 1 cm.' }],
    rys: { r: 'skala', cm, naCm, skala: sk, szukane: 'mapa', teren: odl(m), tlo },
  }
  const km = m >= 1000, x = km ? m / 1000 : m, dokl = (0.1 * naCm) / (km ? 1000 : 1)
  return {
    tytul: 'Ile to w terenie?', tresc: `Odczytaj z linijki odległość między ${a} (A) a ${b} (B). Ile ${km ? 'kilometrów' : 'metrów'} jest między nimi w terenie, jeśli mapa ma skalę ${skT}?`, pole: 'Odległość w terenie', typ: 'liczba', jedn: km ? 'km' : 'm', wstaw: [],
    odp: x, tol: dokl, odpTekst: odl(m),
    kroki: [`Na linijce od A do B jest ${liczba(cm)} cm.`, jeden, `${liczba(cm)} × ${odl(naCm)} = ${km && naCm < 1000 ? `${liczba(m)} m, czyli ${odl(m)}` : odl(m)}.`],
    czesty: 'Zła zamiana jednostek. W skali skreśl dwa zera i masz metry, skreśl pięć i masz kilometry.',
    pulapki: [
      ...(km ? [{ x: x * 1000, tol: dokl * 1000, t: 'To wynik w metrach, a potrzebne są kilometry.' }] : [{ x: x / 1000, tol: dokl / 1000, t: 'To wynik w kilometrach, a potrzebne są metry.' }]),
      ...przecinki(x, dokl, '1 km = 1000 m = 100 000 cm.'),
      { x: naCm / cm / (km ? 1000 : 1), t: 'Tu trzeba pomnożyć, a nie podzielić: centymetrów jest kilka, a każdy coś znaczy.' },
      { x: cm, t: 'To odległość na mapie w centymetrach. Trzeba ją jeszcze przeliczyć przez skalę.' },
    ],
    rys: { r: 'skala', cm, naCm, skala: sk, szukane: 'teren', teren: odl(m), tlo },
  }
}
const przecinki = (x: number, tol: number, pamietaj: string): Pulapka[] => [10, 100, 1000].flatMap((k) => [
  { x: x * k, tol: tol * k, t: `Cyfry się zgadzają, ale wynik jest ${k} razy za duży. ${pamietaj}` },
  { x: x / k, tol: tol / k, t: `Cyfry się zgadzają, ale wynik jest ${k} razy za mały. ${pamietaj}` },
])

/* ---------- wysokość Słońca ---------- */
const sz = (st: number, min: number, pol: 1 | -1 = 1) => pol * (st * 60 + min)
/** Miejscownik i szerokość geograficzna z dokładnością do minuty. */
export const MIASTA_SLONCE: [string, number][] = [
  ['w Warszawie', sz(52, 14)], ['w Krakowie', sz(50, 4)], ['w Gdańsku', sz(54, 21)], ['w Zakopanem', sz(49, 18)], ['w Suwałkach', sz(54, 6)], ['we Wrocławiu', sz(51, 6)], ['w Oslo', sz(59, 55)], ['w Reykjavíku', sz(64, 9)], ['w Rzymie', sz(41, 54)], ['w Atenach', sz(37, 59)], ['w Tokio', sz(35, 41)], ['w Nowym Jorku', sz(40, 43)], ['w Kairze', sz(30, 3)],
  ['w Bangkoku', sz(13, 45)], ['w Manili', sz(14, 36)], ['w Chartumie', sz(15, 30)], ['w Mumbaju', sz(19, 5)], ['w Bogocie', sz(4, 43)],
  ['w Nairobi', sz(1, 17, -1)], ['w Dżakarcie', sz(6, 12, -1)], ['w Limie', sz(12, 3, -1)], ['w Darwinie', sz(12, 28, -1)], ['w Brasílii', sz(15, 48, -1)], ['w La Paz', sz(16, 30, -1)], ['w Harare', sz(17, 50, -1)],
  ['w Sydney', sz(33, 52, -1)], ['w Kapsztadzie', sz(33, 55, -1)], ['w Santiago', sz(33, 27, -1)], ['w Buenos Aires', sz(34, 36, -1)], ['w Melbourne', sz(37, 49, -1)], ['w Auckland', sz(36, 51, -1)], ['w Wellington', sz(41, 17, -1)],
]
const PROSTY = 90 * 60
/** Wysokość górowania: 90° minus odległość kątowa od równoleżnika, nad którym Słońce stoi w zenicie. */
const gorowanie = (fi: number, dek: number) => PROSTY - Math.abs(fi - dek)
function slonce(los: Los, rodzaj: string): Tresc {
  const wZwrotnikach = (fi: number) => Math.abs(fi) < DEKLINACJA
  const rownonoc = rodzaj === 'rownonoc' || (rodzaj === 'szerokosc' && los() < 0.35)
  let gdzie = '', fi = 0, dek = 0, h = 0
  do {
    [gdzie, fi] = wybierz(los, MIASTA_SLONCE)
    dek = rownonoc ? 0 : rodzaj === 'zwrotniki' ? Math.sign(fi) * DEKLINACJA : los() < 0.5 ? DEKLINACJA : -DEKLINACJA
    h = gorowanie(fi, dek)
  } while (h < 8 * 60 || h > 86 * 60 || (rodzaj === 'zwrotniki' ? !wZwrotnikach(fi) : wZwrotnikach(fi) && (rodzaj === 'szerokosc' || fi * dek > 0)))
  const pn = fi > 0, afi = Math.abs(fi), lato = (dek === 0 ? 0 : dek > 0 === pn ? 1 : -1) as -1 | 0 | 1
  const data = dek === 0 ? wybierz(los, ['21 marca', '23 września']) : dek > 0 ? '22 czerwca' : '22 grudnia'
  const polk = pn ? 'na półkuli północnej' : 'na półkuli południowej', strona = (fi > dek ? 'S' : 'N') as 'N' | 'S', stronaT = strona === 'S' ? 'południowej' : 'północnej'
  const pora = lato > 0 ? 'lato' : 'zima', robi = lato > 0 ? 'dodaje' : 'odejmuje', znak = lato > 0 ? '+' : '−'
  const wsp = { typ: 'kat' as Typ, jedn: '°', tol: 0 }, dekl = dek ? ` Przyjmij deklinację Słońca ${D}.` : ''
  const stara: Pulapka[] = dek ? [1, -1].map((k) => ({ x: k, t: `Deklinacja w dniu przesilenia to ${D}, a nie 23°27′.` })) : []

  if (rodzaj === 'szerokosc') {
    const baza = PROSTY - h, s = Math.sign(fi)
    return {
      ...wsp, wstaw: ['°', '′', 'N', 'S'], polkule: 'NS', tytul: 'Jaka to szerokość geograficzna?', pole: 'Szerokość geograficzna',
      tresc: `${data[0].toUpperCase() + data.slice(1)} Słońce góruje w pewnym mieście na wysokości ${kat(h)}, po ${stronaT} stronie nieba. Podaj szerokość geograficzną tego miasta.${dekl}`,
      odp: fi, odpTekst: szer(fi),
      kroki: [
        `Słońce góruje po ${stronaT} stronie nieba, więc miasto leży ${polk}.`,
        ...(dek ? [`${data} jest tam ${pora}, więc deklinację się ${robi}: φ = 90° − h ${znak} ${D}.`, `90° − ${kat(h)} = ${kat(baza)}`, `${kat(baza)} ${znak} ${D} = ${kat(afi)}, czyli ${szer(fi)}.`]
          : ['W równonoc φ = 90° − h.', `90° to 89°60′, więc 89°60′ − ${kat(h)} = ${kat(afi)}, czyli ${szer(fi)}.`]),
        `Tak jest na przykład ${gdzie}.`,
      ],
      czesty: 'Pominięta litera N albo S. Bez niej nie wiadomo, o którą półkulę chodzi.',
      pulapki: [
        { x: -fi, t: `Zła półkula. Słońce góruje po ${stronaT} stronie, więc miasto leży ${polk}.` },
        ...(dek ? [{ x: s * (baza - lato * DEKLINACJA), t: `Zły znak deklinacji. ${data} jest tam ${pora}, więc ${D} się ${robi}.` }, { x: s * baza, t: `Zabrakło deklinacji. Samo 90° − h działa tylko w równonoc.` }] : [{ x: s * (baza + DEKLINACJA), t: 'W równonoc deklinacja wynosi 0°, więc nic się nie dodaje.' }, { x: s * (baza - DEKLINACJA), t: 'W równonoc deklinacja wynosi 0°, więc nic się nie odejmuje.' }]),
        { x: s * h, t: 'To wysokość Słońca z treści zadania, a nie szerokość geograficzna.' },
        { x: fi + s * 60, t: 'Minuty się zgadzają, a stopni jest o jeden za dużo. 90° to 89°60′.' },
        ...stara.map((p) => ({ ...p, x: fi + p.x })),
      ],
      rys: { r: 'slonce', fi, lato, h, strona, data, szukane: 'fi' },
    }
  }
  const baza = PROSTY - afi, surowe = baza + lato * DEKLINACJA, zaZenitem = surowe > PROSTY
  return {
    ...wsp, wstaw: ['°', '′'], tytul: 'Jak wysoko góruje Słońce?', pole: 'Wysokość Słońca',
    tresc: `Oblicz wysokość Słońca w momencie górowania ${gdzie} (${szer(fi)}) ${dek ? `w dniu ${data}` : `w dniu równonocy, ${data}`}.${dekl}`,
    odp: h, odpTekst: kat(h),
    kroki: dek === 0 ? ['W równonoc deklinacja wynosi 0°, więc wystarczy odjąć szerokość geograficzną φ od 90°: h = 90° − φ.', `90° to 89°60′, więc 89°60′ − ${kat(afi)} = ${kat(h)}.`]
      : [`${data} ${polk} jest ${pora}, więc deklinację się ${robi}: h = 90° − φ ${znak} ${D}. φ to szerokość geograficzna.`, `90° − ${kat(afi)} = ${kat(baza)}`, `${kat(baza)} ${znak} ${D} = ${kat(surowe)}`,
        ...(zaZenitem ? [`Więcej niż 90° być nie może. Słońce minęło zenit i stoi po ${stronaT} stronie nieba, więc 180° − ${kat(surowe)} = ${kat(h)}.`] : [])],
    czesty: dek === 0 ? 'Złe odejmowanie minut. 90° trzeba zapisać jako 89°60′.' : zaZenitem ? 'Zostawienie wyniku większego niż 90°. Między zwrotnikami Słońce może przejść za zenit.' : 'Zły znak przy 23°26′. Latem się dodaje, zimą odejmuje, a pory roku na półkuli południowej są odwrotne.',
    pulapki: [
      ...(zaZenitem ? [{ x: surowe, t: 'Więcej niż 90° być nie może. Słońce jest już za zenitem, więc trzeba jeszcze policzyć 180° minus ten wynik.' }, { x: PROSTY - (surowe - PROSTY) / 2, t: '' }] : []),
      ...(dek ? [{ x: baza - lato * DEKLINACJA, t: `Zły znak deklinacji. ${data} ${polk} jest ${pora}, więc ${D} się ${robi}.` }, { x: baza, t: 'Zabrakło deklinacji. Samo 90° − φ działa tylko w równonoc.' }] : [{ x: baza + DEKLINACJA, t: 'W równonoc deklinacja wynosi 0°, więc nic się nie dodaje.' }, { x: baza - DEKLINACJA, t: 'W równonoc deklinacja wynosi 0°, więc nic się nie odejmuje.' }]),
      { x: afi, t: 'To szerokość geograficzna z treści zadania. Trzeba ją odjąć od 90°.' },
      { x: Math.abs(fi - dek), t: 'To odległość Słońca od zenitu. Wysokość to 90° minus ten wynik.' },
      { x: h + 60, t: 'Minuty się zgadzają, a stopni jest o jeden za dużo. 90° to 89°60′.' },
      ...stara.map((p) => ({ ...p, x: h + p.x })),
    ].filter((p) => p.t),
    rys: { r: 'slonce', fi, lato, h, strona, data, szukane: 'h' },
  }
}

/* ---------- czas słoneczny ---------- */
/** Mianownik, miejscownik i długość geograficzna w pełnych stopniach. */
export const MIASTA_CZAS: [string, string, number][] = [
  ['Warszawa', 'w Warszawie', 21], ['Londyn', 'w Londynie', 0], ['Lizbona', 'w Lizbonie', -9], ['Reykjavík', 'w Reykjavíku', -22], ['Nowy Jork', 'w Nowym Jorku', -74], ['Chicago', 'w Chicago', -88], ['Los Angeles', 'w Los Angeles', -118], ['Buenos Aires', 'w Buenos Aires', -58], ['Rio de Janeiro', 'w Rio de Janeiro', -43], ['Dakar', 'w Dakarze', -17],
  ['Madryt', 'w Madrycie', -4], ['Paryż', 'w Paryżu', 2], ['Berlin', 'w Berlinie', 13], ['Ateny', 'w Atenach', 24], ['Stambuł', 'w Stambule', 29], ['Kair', 'w Kairze', 31], ['Moskwa', 'w Moskwie', 38], ['Teheran', 'w Teheranie', 51], ['Delhi', 'w Delhi', 77], ['Singapur', 'w Singapurze', 104], ['Pekin', 'w Pekinie', 116], ['Tokio', 'w Tokio', 140], ['Sydney', 'w Sydney', 151],
]
function czas(los: Los, rodzaj: string): Tresc {
  const wsch = 'Wschód zamieniony z zachodem.', a = wybierz(los, MIASTA_CZAS)
  if (rodzaj === 'dlugosc') {
    let r = 0, dl = 0
    do { r = calk(los, 5, 60) * (los() < 0.5 ? -1 : 1); dl = a[2] + r } while (dl === 0 || Math.abs(dl) > 165)
    const ta = calk(los, 8 * 60, 15 * 60, 10), tb = ta + 4 * r, min = Math.abs(4 * r), kier = r > 0 ? 'wschód' : 'zachód', kiedy = r > 0 ? 'później' : 'wcześniej'
    const sam = a[2] === 0 || dl * a[2] > 0
    return {
      tytul: 'Jaka to długość geograficzna?', tresc: `${a[1][0].toUpperCase() + a[1].slice(1)} (${dlug(a[2])}) jest ${godz(ta)} czasu słonecznego. W tej samej chwili w punkcie B jest ${godz(tb)}. Podaj długość geograficzną punktu B.`, pole: 'Długość geograficzna punktu B', typ: 'kat', jedn: '°', wstaw: ['°', 'E', 'W'], polkule: 'EW',
      odp: dl * 60, tol: 0, odpTekst: dlug(dl),
      kroki: [`Różnica czasu: ${trwa(min)}, czyli ${odmiana(min, 'minuta', 'minuty', 'minut')}.`, `1° to 4 minuty, więc ${min} : 4 = ${Math.abs(r)}°.`, `W punkcie B jest ${kiedy}, więc leży na ${kier} od południka ${dlug(a[2])}.`, sam ? `${Math.abs(a[2])}° ${Math.abs(dl) > Math.abs(a[2]) ? '+' : '−'} ${Math.abs(r)}° = ${Math.abs(dl)}°, czyli ${dlug(dl)}.` : `Po drodze jest południk 0°: ${Math.abs(r)}° − ${Math.abs(a[2])}° = ${Math.abs(dl)}°, czyli ${dlug(dl)}.`],
      czesty: 'Pominięta litera E albo W, a także zamiana stron. Na wschodzie jest później.',
      pulapki: [{ x: (a[2] - r) * 60, t: `${wsch} W punkcie B jest ${kiedy}, więc leży na ${kier}.` }, { x: -dl * 60, t: 'Liczba się zgadza, ale litera nie. E to wschód, W to zachód.' }, { x: r * 60, t: 'To sama różnica długości. Trzeba ją jeszcze odliczyć od długości podanej w zadaniu.' }, { x: -r * 60, t: 'To sama różnica długości. Trzeba ją jeszcze odliczyć od długości podanej w zadaniu.' }],
      rys: { r: 'czas', a: { n: a[0], dl: a[2], t: ta }, b: { n: 'B', dl, t: tb }, szukane: 'dlugosc' },
    }
  }
  let b = wybierz(los, MIASTA_CZAS), r = b[2] - a[2]
  while (Math.abs(r) < 8 || Math.abs(r) > 125) { b = wybierz(los, MIASTA_CZAS); r = b[2] - a[2] }
  const pol = rodzaj === 'poludnie', min = Math.abs(4 * r)
  let ta = 12 * 60
  if (!pol) do ta = calk(los, 6 * 60, 20 * 60, 10); while (ta + 4 * r < 0 || ta + 4 * r >= 1440 || ta === 720)
  const tb = ta + 4 * r, rr = Math.abs(r), A = Math.abs(a[2]), B = Math.abs(b[2]), kier = r > 0 ? 'wschód' : 'zachód', kiedy = r > 0 ? 'później' : 'wcześniej', plus = r > 0 ? '+' : '−'
  const zero = !A || !B, sam = a[2] * b[2] > 0, wieksza = Math.max(A, B), mniejsza = Math.min(A, B)
  const pelne = Math.floor(rr / 15), reszta = rr % 15
  return {
    tytul: `Która godzina jest ${b[1]}?`, pole: `Godzina ${b[1]}`, typ: 'czas', jedn: '', wstaw: [':'],
    tresc: pol ? `${a[1][0].toUpperCase() + a[1].slice(1)} (${dlug(a[2])}) Słońce właśnie góruje. Która godzina czasu słonecznego jest w tej chwili ${b[1]} (${dlug(b[2])})?` : `${a[1][0].toUpperCase() + a[1].slice(1)} (${dlug(a[2])}) jest ${godz(ta)} czasu słonecznego. Która godzina czasu słonecznego jest w tej samej chwili ${b[1]} (${dlug(b[2])})?`,
    odp: tb, tol: 0, odpTekst: godz(tb),
    kroki: [
      ...(pol ? [`Słońce góruje ${a[1]}, więc jest tam 12:00 czasu słonecznego.`] : []),
      `Różnica długości: ${zero ? `${rr}°, bo jedno z miast leży na południku 0°` : sam ? `${wieksza}° − ${mniejsza}° = ${rr}°, bo oba miasta są na tej samej półkuli` : `${A}° + ${B}° = ${rr}°, bo miasta leżą po dwóch stronach południka 0°`}.`,
      `15° to 1 godzina, a 1° to 4 minuty. ${pelne ? `${rr}° to ${pelne} × 15°${reszta ? ` i jeszcze ${reszta}°` : ''}, czyli ${trwa(min)}` : `${rr} × 4 = ${min}, czyli ${trwa(min)}`}.`,
      `${b[1][0].toUpperCase() + b[1].slice(1)} jest ${kiedy}, bo to dalej na ${kier}: ${godz(ta)} ${plus} ${trwa(min)} = ${godz(tb)}.`,
    ],
    czesty: 'Zamiana stron. Na wschodzie jest później, bo tam Słońce wschodzi wcześniej.',
    pulapki: [
      { x: ta - 4 * r, t: `${wsch} ${b[1][0].toUpperCase() + b[1].slice(1)} jest ${kiedy}, bo to dalej na ${kier}.` },
      ...(zero ? [] : [1, -1].map((k) => ({ x: ta + k * 4 * (sam ? A + B : wieksza - mniejsza), t: sam ? 'Oba miasta są na tej samej półkuli, więc stopnie trzeba odjąć, a nie dodać.' : 'Miasta leżą po dwóch stronach południka 0°, więc stopnie trzeba dodać, a nie odjąć.' }))),
      { x: ta + Math.sign(r) * (60 * pelne + reszta), t: 'Reszta stopni to jeszcze nie minuty. Każdy stopień to 4 minuty.' },
      ...[tb + 720, tb - 720].map((x) => ({ x, t: `Minuty się zgadzają, ale pora dnia nie. ${godz(tb)} to ${tb < 720 ? 'pora przed południem' : 'pora po południu'}.` })),
      { x: ta + 60 * (Math.round(b[2] / 15) - Math.round(a[2] / 15)), t: 'To różnica w pełnych godzinach, jak w strefach czasowych. Czas słoneczny liczy się co do stopnia.' },
    ],
    rys: { r: 'czas', a: { n: a[0], dl: a[2], t: ta }, b: { n: b[0], dl: b[2], t: tb }, szukane: 'godzina' },
  }
}

/* ---------- spadek ---------- */
function spadek(los: Los, rodzaj: string): Tresc {
  const odwrotnie = 'Dzielenie jest w złą stronę. Różnicę wysokości dzieli się przez długość.'
  if (rodzaj === 'rzeka') {
    let p = 0, km = 0, dol = 0
    do {
      if (los() < 0.55) { p = wybierz(los, [8, 10, 12, 15, 20, 25, 30, 40]); km = calk(los, 4, 30); dol = calk(los, 200, 600, 5) } else { p = wybierz(los, [0.4, 0.5, 0.6, 0.8, 1.2, 1.5, 2, 2.5]); km = calk(los, 40, 240, 10); dol = calk(los, 5, 120) }
    } while (p * km > 900 || p * km < 20 || !Number.isInteger(setna(p * km)))
    const r = setna(p * km), gora = dol + r
    return {
      tytul: 'Jaki jest średni spadek rzeki?', tresc: `Źródło rzeki leży na wysokości ${gora} m n.p.m., a ujście na wysokości ${dol} m n.p.m. Rzeka ma ${km} km długości. Wynik podaj w promilach.`, pole: 'Średni spadek', typ: 'liczba', jedn: '‰', wstaw: [],
      odp: p, tol: p * 0.01, odpTekst: `${liczba(p)}‰`,
      kroki: [`Różnica wysokości: ${gora} m − ${dol} m = ${r} m.`, 'Promil mówi, o ile metrów rzeka opada na 1 km, czyli na 1000 m.', `${r} m : ${km} km = ${liczba(p)} m na każdy kilometr, czyli ${liczba(p)}‰.`],
      czesty: 'Dzielenie samej wysokości źródła. Liczy się różnica między źródłem a ujściem.',
      pulapki: [
        { x: p / 10, t: 'To wynik w procentach. Promili jest 10 razy więcej.' }, { x: p / 1000, t: 'To jeszcze ułamek. Żeby dostać promile, trzeba pomnożyć przez 1000.' }, { x: p * 1000, t: 'Długość trzeba najpierw zamienić na metry: 1 km = 1000 m.' }, { x: p * 100, t: 'Długość trzeba najpierw zamienić na metry: 1 km = 1000 m.' }, { x: p * 10, t: 'Wynik jest 10 razy za duży. Promil to metr na kilometr.' },
        { x: gora / km, t: 'Tu podzielona jest wysokość źródła. Najpierw trzeba odjąć wysokość ujścia.' }, { x: dol / km, t: 'Tu podzielona jest wysokość ujścia. Potrzebna jest różnica wysokości.' }, { x: r, t: 'To różnica wysokości. Trzeba ją jeszcze podzielić przez długość rzeki.' },
        ...[1000 / p, 1 / p, 1e6 / p, 100 / p].map((x) => ({ x, tol: x * 0.02, t: odwrotnie })),
      ],
      rys: { r: 'spadek', rzeka: true, gora, dol, dlug: km, wynik: p },
    }
  }
  let p = 0, m = 0
  do { p = wybierz(los, [5, 8, 10, 12, 15, 16, 20, 24, 25, 30]); m = calk(los, 400, 2400, 50) } while (p * m < 4000 || p * m > 50000 || (p * m) % 100)
  const r = (p * m) / 100, dol = calk(los, 350, 1100, 10), gora = dol + r
  return {
    tytul: 'Jaki jest średni spadek stoku?', tresc: `Górna stacja wyciągu leży na wysokości ${gora} m n.p.m., a dolna na wysokości ${dol} m n.p.m. Odległość między nimi, zmierzona na mapie w poziomie, to ${m} m. Wynik podaj w procentach.`, pole: 'Średni spadek', typ: 'liczba', jedn: '%', wstaw: [],
    odp: p, tol: p * 0.01, odpTekst: `${p}%`,
    kroki: [`Różnica wysokości: ${gora} m − ${dol} m = ${r} m.`, 'Procent mówi, o ile metrów teren opada na każde 100 m w poziomie.', `${r} m : ${m} m × 100% = ${p}%`],
    czesty: 'Dzielenie wysokości górnej stacji. Liczy się różnica wysokości między stacjami.',
    pulapki: [
      { x: p * 10, t: 'To wynik w promilach. Procentów jest 10 razy mniej.' }, { x: p / 100, t: 'To jeszcze ułamek. Żeby dostać procenty, trzeba pomnożyć przez 100.' },
      { x: (gora / m) * 100, t: 'Tu podzielona jest wysokość górnej stacji. Najpierw trzeba odjąć wysokość dolnej.' }, { x: (dol / m) * 100, t: 'Tu podzielona jest wysokość dolnej stacji. Potrzebna jest różnica wysokości.' }, { x: r, t: 'To różnica wysokości. Trzeba ją jeszcze podzielić przez odległość.' },
      ...[100 / p, 10000 / p].map((x) => ({ x, tol: x * 0.02, t: odwrotnie })),
    ],
    rys: { r: 'spadek', rzeka: false, gora, dol, dlug: m, wynik: p },
  }
}

/* ---------- temperatura ---------- */
const naDziesiate = (x: number) => Math.round(x * 10) / 10
function temperatura(los: Los, rodzaj: string): Tresc {
  const dol = calk(los, 200, 1100, 50), dh = calk(los, 300, 1500, 50), gora = dol + dh, setek = dh / 100, r = naDziesiate(0.6 * setek), wgore = rodzaj === 'wgore'
  const znane = wgore ? calk(los, -4, 26) : calk(los, -12, 14), odp = naDziesiate(wgore ? znane - r : znane + r), z = wgore ? -1 : 1, zn = wgore ? '−' : '+'
  const cel = wgore ? gora : dol, znT = temp(znane), minus = !wgore && znane < 0 ? '−' + temp(-znane) : znT
  return {
    tytul: wgore ? 'Ile stopni jest w schronisku?' : 'Ile stopni jest w dolinie?', pole: wgore ? 'Temperatura w schronisku' : 'Temperatura w dolinie', typ: 'liczba', jedn: '°C', wstaw: ['−'],
    tresc: (wgore ? `W dolinie, na wysokości ${dol} m n.p.m., jest ${znT}. Jaka temperatura jest w tej samej chwili w schronisku na wysokości ${gora} m n.p.m.?` : `W schronisku, na wysokości ${gora} m n.p.m., jest ${znT}. Jaka temperatura jest w tej samej chwili w dolinie na wysokości ${dol} m n.p.m.?`) + ' Przyjmij spadek temperatury o 0,6°C na każde 100 m.',
    odp, tol: 0.04, odpTekst: temp(odp),
    kroki: [`Różnica wysokości: ${gora} m − ${dol} m = ${dh} m.`, `${dh} m to ${liczba(setek)} × 100 m, więc ${liczba(setek)} × 0,6°C = ${temp(r)}.`, `${wgore ? 'Wyżej jest zimniej, więc trzeba odjąć' : 'Niżej jest cieplej, więc trzeba dodać'}: ${minus} ${zn} ${temp(r)} = ${temp(odp)}.`],
    czesty: 'Liczenie od wysokości nad poziomem morza zamiast od różnicy wysokości.',
    pulapki: [
      { x: naDziesiate(znane - z * r), t: wgore ? 'Zły kierunek. Schronisko leży wyżej, więc jest w nim zimniej.' : 'Zły kierunek. Dolina leży niżej, więc jest w niej cieplej.' },
      ...[r, -r].map((x) => ({ x, t: `To sama różnica temperatur. Trzeba ją jeszcze ${wgore ? 'odjąć od temperatury w dolinie' : 'dodać do temperatury w schronisku'}.` })),
      ...[cel, wgore ? dol : gora].map((h) => ({ x: naDziesiate(znane + (z * 0.6 * h) / 100), t: 'Liczy się różnica wysokości między stacjami, a nie wysokość nad poziomem morza.' })),
      { x: znane + z * setek, t: 'Tu przyjęty jest 1°C na 100 m. W zadaniu jest 0,6°C na 100 m.' },
      { x: setna(znane + (z * r) / 10), t: '0,6°C przypada na każde 100 m, a nie na 1000 m.' }, { x: znane + z * r * 10, t: '0,6°C przypada na każde 100 m, a nie na 10 m.' },
      { x: -odp, t: 'Liczba się zgadza, ale znak nie. Trzeba sprawdzić, czy wynik jest poniżej zera.' },
    ],
    rys: { r: 'temperatura', gora: { h: gora, t: wgore ? odp : znane }, dol: { h: dol, t: wgore ? znane : odp }, roznica: r, szukane: wgore ? 'gora' : 'dol' },
  }
}

const GENERATORY: Record<IdDzialu, (los: Los, rodzaj: string) => Tresc> = { azymut, skala, slonce, czas, spadek, temperatura }
export function noweZadanie(dzial: IdDzialu, los: Los = Math.random, rodzaj?: string): Zadanie {
  const rodz = rodzaj ?? wybierz(los, DZIALY_OBLICZEN.find((d) => d.id === dzial)!.rodzaje), t = GENERATORY[dzial](los, rodz)
  // pułapka nie może uchodzić za dobrą odpowiedź
  return { dzial, rodzaj: rodz, ...t, pulapki: t.pulapki.filter((p) => !rowne(dzial, p.x, t.odp, Math.max(t.tol, 1e-9))) }
}

/* ---------- odpowiedź ---------- */
/** „uwaga” to odpowiedź, której nie da się jeszcze ocenić: trzeba ją dopisać albo zapisać inaczej. */
export type Ocena = { w: 'uwaga'; t: string } | { w: 'ok' | 'zle'; x: number; t: string }
const rowne = (dzial: IdDzialu, x: number, cel: number, tol: number) => {
  const r = dzial === 'azymut' ? Math.abs(((((x - cel) % 360) + 540) % 360) - 180) : dzial === 'czas' ? Math.abs(x - cel) % 1440 : Math.abs(x - cel)
  return r <= tol + 1e-9
}
const PRZELICZ: Record<string, Record<string, number>> = {
  km: { km: 1, m: 0.001, cm: 1e-5 }, m: { m: 1, km: 1000, cm: 0.01 }, cm: { cm: 1, mm: 0.1, m: 100, km: 1e5 },
  '‰': { '‰': 1, '%': 10 }, '%': { '%': 1, '‰': 0.1 }, '°C': { '°c': 1, c: 1, '°': 1 }, '°': { '°': 1 },
}
const wyrownaj = (s: string) => s.trim().toLowerCase().replace(/[−–—‐‑]/g, '-').replace(/[º˚]/g, '°').replace(/[’‘'`´ʹʼ]/g, '′')
  .replace(/^(minus|plus) /, (_, x) => (x === 'minus' ? '-' : '')).replace(/centymetr[a-zóy]*/g, 'cm').replace(/milimetr[a-zóy]*/g, 'mm').replace(/kilometr[a-zóy]*/g, 'km').replace(/metr[a-zóy]*/g, 'm').replace(/procent[a-z]*|proc\.?/g, '%').replace(/promil[a-z]*/g, '‰').replace(/ ?(stopni[ae]?|st\.?|°)? ?celsjusza$/, '°c')
  .replace(/(szerokości |długości )?(geograficznej )?(północn[a-z]+|płn\.?|pn\.?)$/, 'n').replace(/(szerokości |długości )?(geograficznej )?(południow[a-z]+|płd\.?|pd\.?)$/, 's').replace(/(długości )?(geograficznej )?(wschodni[a-z]+|wsch\.?)$/, 'e').replace(/(długości )?(geograficznej )?(zachodni[a-z]+|zach\.?)$/, 'w')
  .replace(/(stopni[ae]?|stopień|st\.?)(?![a-z])/g, '°').replace(/(minut[ay]?|min\.?)(?![a-z])/g, '′').replace(/\s+/g, ' ')

export function ocen(z: Zadanie, tekst: string): Ocena {
  const s = wyrownaj(tekst)
  if (!s) return { w: 'uwaga', t: z.typ === 'kierunek' ? 'Najpierw wybierz kierunek albo „Nie wiem”.' : 'Najpierw wpisz odpowiedź albo wybierz „Nie wiem”.' }
  const wydaj = (x: number, tol = z.tol, inne: number[] = []): Ocena => {
    if (rowne(z.dzial, x, z.odp, tol)) return { w: 'ok', x, t: '' }
    for (const y of [x, ...inne]) { const p = z.pulapki.find((q) => rowne(z.dzial, y, q.x, q.tol ?? (z.typ === 'kat' ? tol : z.tol))); if (p) return { w: 'zle', x, t: p.t } }
    return { w: 'zle', x, t: '' }
  }
  if (z.typ === 'kierunek') { const i = KIERUNKI.findIndex(([k]) => k.toLowerCase() === s); return i < 0 ? { w: 'uwaga', t: 'Najpierw wybierz kierunek albo „Nie wiem”.' } : wydaj(i * 45) }
  if (z.typ === 'czas') {
    const m = /^(?:godz(?:ina|\.)? ?)?(\d{1,2})(?: ?[:.,h] ?| )(\d{2})(?: ?′)?$/.exec(s) ?? /^(\d{1,2})(\d{2})$/.exec(s) ?? /^(\d{1,2})()$/.exec(s)
    if (!m || +m[1] > 24 || +m[2] > 59) return { w: 'uwaga', t: 'Wpisz godzinę i minuty, na przykład 9:05.' }
    return wydaj(+m[1] * 60 + +m[2])
  }
  if (z.typ === 'kat') return ocenKat(z, s, wydaj)
  const m = /^([+-]?) ?(\d[\d ]*(?:[.,]\d+)?|[.,]\d+) ?([a-z°%‰]*)$/.exec(s), mnoz = m && (m[3] ? PRZELICZ[z.jedn]?.[m[3]] : 1)
  if (!m || !mnoz) return { w: 'uwaga', t: `Wpisz samą liczbę. Jednostka (${z.jedn}) jest już przy polu.` }
  const x = (m[1] === '-' ? -1 : 1) * +m[2].replace(/ /g, '').replace(',', '.') * mnoz
  if (z.dzial === 'azymut' && (x < 0 || x > 360)) return { w: 'uwaga', t: 'Azymut mieści się między 0° a 360°.' }
  return wydaj(x)
}
/** Stopnie i minuty (61°26′, 61 26) trzeba podać dokładnie, w ułamku (61,4) wystarczy jedna cyfra po przecinku. */
function ocenKat(z: Zadanie, s: string, wydaj: (x: number, tol?: number, inne?: number[]) => Ocena): Ocena {
  const m = /^(-?)(\d{1,3})(?:([.,])(\d+))?(?:(?: ?° ?| )(?:(\d{1,2}) ?′?)?)? ?([nsew])?$/.exec(s), lit = m?.[6]?.toUpperCase()
  if (!m || (m[4] && m[5]) || (lit && !z.polkule?.includes(lit))) return { w: 'uwaga', t: `Wpisz stopnie${z.dzial === 'czas' ? ' i literę, na przykład 5°E' : ' i minuty, na przykład 7°05′'}${z.polkule === 'NS' ? 'N' : ''}.` }
  if (+m[2] > 180) return { w: 'uwaga', t: 'Więcej niż 180° tu być nie może.' }
  if (+(m[5] ?? 0) > 59) return { w: 'uwaga', t: 'Minut może być najwyżej 59, bo stopień ma 60 minut.' }
  if (z.polkule && !lit) return { w: 'uwaga', t: `Dopisz półkulę: ${z.polkule[0]} albo ${z.polkule[1]}. Na egzaminie też jest potrzebna.` }
  if (m[1] && !z.polkule) return { w: 'uwaga', t: 'Tego kąta nie podaje się z minusem.' }
  const znak = m[1] || lit === 'S' || lit === 'W' ? -1 : 1
  if (m[5] !== undefined) return wydaj(znak * (+m[2] * 60 + +m[5]), 0)
  const x = znak * +`${m[2]}.${m[4] ?? 0}` * 60, minuty = m[4]?.length === 2 && +m[4] < 60 ? znak * (+m[2] * 60 + +m[4]) : null
  const o = wydaj(x, 3, minuty === null ? [] : [minuty])
  if (o.w === 'zle' && minuty === z.odp) return { w: 'uwaga', t: `Zapis ${m[2]},${m[4]} oznacza setne części stopnia. Minuty wpisz po znaku stopnia: ${m[2]}°${m[4]}′.` }
  if (o.w === 'zle' && !o.t && m[4] && Math.abs(x - z.odp) <= 12) return { ...o, t: `Blisko, ale ułamek jest niedokładny. ${zapisz(z, z.odp)} to ${liczba(Math.abs(z.odp) / 60, 1)}°, bo minuty dzieli się przez 60.` }
  if (o.w === 'zle' && !o.t && !m[4] && Math.abs(x - z.odp) < 60) return { ...o, t: 'Blisko, ale brakuje minut. Same stopnie to za mało.' }
  return o
}
/** Odpowiedź osoby uczącej się zapisana tak jak wzór, żeby łatwo było porównać. */
export function zapisz(z: Zadanie, x: number): string {
  if (z.typ === 'kierunek') return KIERUNKI[obrot(x) / 45][1]
  if (z.typ === 'czas') return godz(x)
  if (z.typ === 'kat') { const m = Math.round(x); return z.polkule === 'NS' ? szer(m) : z.polkule === 'EW' ? kat(m) + (m < 0 ? 'W' : 'E') : kat(m) }
  return `${liczba(x, x && Math.abs(x) < 0.01 ? 6 : 3)}${/^[°%‰]/.test(z.jedn) ? '' : ' '}${z.jedn}`
}
