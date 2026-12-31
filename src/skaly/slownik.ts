/* Zwykłe słowa, których ocena skał nie bierze za literówki. Listę tworzy dane/zwykle.ts. */
import './dane.ts'
import { ustawZwykle } from './ocena.ts'
import ZWYKLE from './zwykle.json' with { type: 'json' }

ustawZwykle(ZWYKLE.split(' '))
