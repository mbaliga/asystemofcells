#!/usr/bin/env node
// build-climate.mjs — OWNER-RUN, BUILD-TIME ONLY. Bakes monthly climate normals for the Mahoney tables
// (Koenigsberger, Manual of Tropical Housing, Part 1) into data/climate/<slug>.json:
//   tMax, tMin  monthly means of the daily high and low, °C, from station-normals.json beside this file.
//               NOT from POWER's climatology T2M_MAX / T2M_MIN: those are the highest and lowest hour of the whole
//               period (Hyderabad's January "high" came out 35.6 instead of 30.0), which breaks the Mahoney tables.
//   rhMean monthly mean relative humidity, %               (RH2M)
//   rain  monthly rainfall, mm (PRECTOTCORR mm/day x days)
//
//   node docs/handoff/tools/build-climate.mjs --sites docs/handoff/tools/wind-sites.json --out data/climate
import { writeFile, mkdir, readFile } from 'node:fs/promises'
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => { if (v.startsWith('--')) a.push([v.slice(2), arr[i + 1]]); return a }, []))
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const DAYS = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

const NORMALS = JSON.parse(await readFile(new URL('./station-normals.json', import.meta.url), 'utf8'))

export async function fetchClimate({ slug, lat, lon }) {
  const n = NORMALS[slug]
  if (!n) throw new Error('no station averages in station-normals.json')
  const url = `https://power.larc.nasa.gov/api/temporal/climatology/point?parameters=RH2M,PRECTOTCORR&community=RE&latitude=${lat}&longitude=${lon}&format=JSON`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`POWER ${res.status}`)
  const p = (await res.json()).properties.parameter
  const r1 = (x) => Math.round(x * 10) / 10
  return {
    source: { provider: 'NASA POWER', temporal: 'climatology', params: ['RH2M', 'PRECTOTCORR'], fetched: new Date().toISOString(),
      temperature: { what: 'monthly averages of daily highs and lows', station: n.station, period: n.period, from: n.source, ...(n.note ? { note: n.note } : {}) } },
    months: MON.map((m, i) => ({ tMax: n.tMax[i], tMin: n.tMin[i], rhMean: r1(p.RH2M[m]), rain: r1(p.PRECTOTCORR[m] * DAYS[i]) })),
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const sites = JSON.parse(await readFile(args.sites, 'utf8'))
  await mkdir(args.out, { recursive: true })
  for (const s of sites) {
    try {
      const c = await fetchClimate(s)
      await writeFile(`${args.out}/${s.slug}.json`, JSON.stringify({ slug: s.slug, name: s.name, lat: s.lat, lon: s.lon, ...c }) + '\n')
      console.log('ok', s.slug)
    } catch (e) { console.error('FAIL', s.slug, e.message) }
  }
}
