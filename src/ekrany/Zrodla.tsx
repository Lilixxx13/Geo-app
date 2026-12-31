import { SKALY, ZDJECIA } from '../skaly/dane.ts'
import { Powrot } from './wspolne.tsx'

export function Zrodla() {
  return (
    <main className="kolumna">
      <header className="naglowek"><Powrot /><h1>Źródła map i zdjęć</h1></header>
      <div className="akapity">
        <p>Granice, rzeki, jeziora i część krain: <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth</a> (domena publiczna). Pozostałe krainy, zatoki i cieśniny są narysowane ręcznie, więc ich zasięg jest przybliżony.</p>
      </div>
      <section>
        <h2>Zdjęcia skał i minerałów</h2>
        <ul className="zrodla">
          {SKALY.flatMap((s) => (ZDJECIA[s.id] ?? []).map((z) => <li key={z.plik}><strong>{s.n}</strong>: {z.autor}, {z.licencjaUrl ? <a href={z.licencjaUrl} target="_blank" rel="noreferrer">{z.licencja}</a> : z.licencja}, <a href={z.zrodlo} target="_blank" rel="noreferrer">Wikimedia Commons</a>. Zdjęcie zmniejszone{z.przyciete ? ' i przycięte' : ''}.</li>))}
        </ul>
      </section>
    </main>
  )
}
