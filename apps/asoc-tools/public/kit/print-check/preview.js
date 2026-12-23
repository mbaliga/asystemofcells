// A temporary copy, only to check Print on phone and laptop screens.
import { boot } from './print/app.js'
fetch('printers/printers.json').then((r) => r.json()).then((p) => boot(p, './'))
