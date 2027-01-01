import { SKALY, ZDJECIA } from '../skaly/dane.ts'
import { Powrot } from './wspolne.tsx'

const STRONY: [string, string][] = [['wikimedia.org', 'Wikimedia Commons'], ['flickr.com', 'Flickr'], ['zpe.gov.pl', 'materiał na zpe.gov.pl'], ['usgs.gov', 'USGS']]
const strona = (u: string) => STRONY.find(([h]) => u.includes(h))?.[1] ?? 'karta okazu w muzeum'

export function Zrodla() {
  return (
    <main className="kolumna">
      <header className="naglowek"><Powrot doKonta /><h1>Źródła map i zdjęć</h1></header>
      <div className="akapity">
        <p>Granice, rzeki, jeziora i część krain: <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth</a> (domena publiczna). Pozostałe krainy, zatoki i cieśniny są narysowane ręcznie, więc ich zasięg jest przybliżony.</p>
        <p>Położenie prądów, parków narodowych, złóż i elektrowni jest zaznaczone punktem albo linią i ma charakter poglądowy. Opisy opierają się na materiałach <a href="https://zpe.gov.pl/" target="_blank" rel="noreferrer">zpe.gov.pl</a>, Państwowego Instytutu Geologicznego i Wikipedii.</p>
        <p>Źródła do działu „Co tam jest” są na dole karty każdego państwa i województwa. Rodzaj pytań jest wzorowany na arkuszach maturalnych <a href="https://cke.gov.pl/" target="_blank" rel="noreferrer">CKE</a> z lat 2015–2026.</p>
        <p>Słownik zwykłych słów, dzięki któremu ocena skał nie myli ich z literówkami: <a href="https://github.com/hermitdave/FrequencyWords" target="_blank" rel="noreferrer">FrequencyWords</a>, Hermit Dave, na podstawie OpenSubtitles 2018, <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.pl" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>. Lista jest skrócona i uproszczona, na tej samej licencji.</p>
      </div>
      <section>
        <h2>Zdjęcia skał i minerałów</h2>
        <ul className="zrodla">
          {SKALY.flatMap((s) => (ZDJECIA[s.id] ?? []).map((z) => <li key={z.plik}><strong>{s.n}</strong>: {z.autor}, {z.licencjaUrl ? <a href={z.licencjaUrl} target="_blank" rel="noreferrer">{z.licencja}</a> : z.licencja}, <a href={z.zrodlo} target="_blank" rel="noreferrer">{strona(z.zrodlo)}</a>. Zdjęcie zmniejszone{z.przyciete ? ' i przycięte' : ''}.</li>))}
        </ul>
      </section>
    </main>
  )
}
