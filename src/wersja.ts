/* Nowa wersja aplikacji wczytuje się sama, ale nigdy w środku pytania. Ikona na ekranie iPada nie ma przycisku odświeżania. */
const KLUCZ = 'geo-app-odswiezono'
/** Najwyżej raz na minutę, żeby błąd serwera nie odświeżał strony w kółko. Zwraca false, gdy trzeba pokazać komunikat. */
function odswiez() {
  if (!navigator.onLine && !navigator.serviceWorker?.controller) return false // bez internetu i bez kopii na urządzeniu zostałaby strona błędu
  try {
    if (Date.now() - Number(sessionStorage.getItem(KLUCZ) ?? 0) < 60_000) return false
    sessionStorage.setItem(KLUCZ, String(Date.now()))
  } catch { return false }
  location.reload()
  return true
}
/** Dział wczytywany osobno. Po publikacji nowej wersji stara paczka znika z serwera, więc wystarczy odświeżyć stronę. */
export const dzial = <M, T>(wczytaj: () => Promise<M>, wybierz: (m: M) => T, zapas: unknown) => () =>
  wczytaj().then((m) => ({ default: wybierz(m) }), () => (odswiez() ? new Promise<never>(() => {}) : { default: zapas as T }))

export function pilnujWersji() {
  const sw = navigator.serviceWorker as ServiceWorkerContainer | undefined
  if (!sw) return
  let nowa = false, byla = !!sw.controller, sprawdzono = Date.now()
  const naStarcie = () => !location.hash.replace(/^#\/?/, '')
  sw.addEventListener('controllerchange', () => { nowa = byla; byla = true })
  addEventListener('hashchange', () => { if (nowa && naStarcie()) odswiez() })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return
    if (nowa && naStarcie()) odswiez()
    else if (Date.now() - sprawdzono > 3_600_000) { sprawdzono = Date.now(); void sw.getRegistration().then((r) => r?.update()).catch(() => {}) }
  })
}
