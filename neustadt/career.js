import { canFinish } from './tour.js'
export function settle(s) {
  if (s.phase === 6 || !canFinish(s)) return false
  let ok = s.parcels.filter((p) => p.loc !== 'Depot' && !p.ret && !p.secure),
    expr = ok.filter((p) => p.timely !== undefined)
  s.bill = [
    ['Grundlohn', 80],
    ['Zugestellt · ' + ok.length, ok.length * 3],
    ...expr.map((p) => [p.id + (p.timely ? ' pünktlich' : ' verspätet'), p.timely ? 8 : -5]),
    [
      'Überstunden',
      -Math.max(0, Math.floor((s.time - (s.mode === 'Nachtschicht' ? 1200 : 480) - 480) / 60)) * 4,
    ],
  ]
  s.money += s.bill.reduce((a, b) => a + b[1], 0)
  s.xp += ok.length * 10
  s.phase = 6
  return true
}
