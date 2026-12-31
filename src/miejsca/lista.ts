/* Same nazwy miejsc z kart „Co tam jest”. Treść kart jest w osobnej, większej paczce (dane.ts). */
export type RodzajMiejsca = 'panstwa' | 'wojewodztwa'
export const PANSTWA: string[] = [
  'Nigeria', 'Egipt', 'Republika Południowej Afryki', 'Algieria', 'Sudan Południowy', 'Angola', 'Madagaskar', 'Namibia', 'Maroko', 'Somalia', 'Demokratyczna Republika Konga', 'Etiopia',
  'Arabia Saudyjska', 'Turcja', 'Japonia', 'Indonezja', 'Pakistan', 'Afganistan', 'Kazachstan', 'Chiny', 'Filipiny', 'Bangladesz', 'Malezja', 'Indie', 'Wietnam', 'Korea Południowa', 'Mongolia', 'Australia',
  'Kanada', 'Stany Zjednoczone', 'Meksyk', 'Brazylia', 'Argentyna', 'Chile', 'Boliwia',
  'Hiszpania', 'Francja', 'Norwegia', 'Włochy', 'Rosja', 'Finlandia', 'Islandia', 'Niemcy', 'Rumunia',
]
export const WOJEWODZTWA: string[] = [
  'dolnośląskie', 'kujawsko-pomorskie', 'lubelskie', 'lubuskie', 'łódzkie', 'małopolskie', 'mazowieckie', 'opolskie', 'podkarpackie', 'podlaskie', 'pomorskie', 'śląskie', 'świętokrzyskie', 'warmińsko-mazurskie', 'wielkopolskie', 'zachodniopomorskie',
]
export const idMiejsca = (n: string) => 'miejsca:' + n
export const MIEJSCA_IDS = [...PANSTWA, ...WOJEWODZTWA].map(idMiejsca)
