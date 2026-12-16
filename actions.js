import { stops, addr, hand, current, pending, move, book, scan, adult } from './tour.js'
import { local, blocked, inside, path } from './vehicle.js'
import { tone } from './scanner.js'
import { settle } from './career.js'
export function task(s, api) {
  let v = s.v,
    h = hand(s),
    p = current(s),
    q = p || pending(s),
    door = local(v, -1.7, -1.13),
    back = local(v, 0, 3.15),
    desk = [-3, 2],
    band = [-2, 5]
  let action = (pos, text, fn, key = 'KeyF', r = 2.15) => ({ pos, text, fn, key, r }),
    at = (pos, text, fn) => action(pos, text, fn)
  let next = () => s.phase++,
    exit = () => api.exit(),
    enter = () => {
      if (inside(v, s.x, s.z, 1.08, 2.52)) return api.msg('Erst aus dem Laderaum gehen')
      s.driving = true
      s.pitch = -0.13
      s.a = 0
      v.reverse = false
    }
  let close = () =>
    at(back, 'Hecktüren schließen', () => {
      if (inside(v, s.x, s.z)) return api.msg('Erst hinter den Wagen treten')
      s.doors = false
    })
  let rear = (text, fn) =>
    !s.doors
      ? at(back, 'Hecktüren öffnen', () => (s.doors = true))
      : s.secured
        ? at(back, 'Regal entriegeln', () => (s.secured = false))
        : at(back, text, fn)
  let secure = () =>
    at(back, 'Regal sichern', () => {
      if (inside(v, s.x, s.z, 1.15, 2.4)) return api.msg('Zuerst hinter das Heck treten')
      s.secured = true
    })
  let dest = (n) => [0, stops[n][3]]
  let ride = (n, force = false) => {
    let d = dest(n),
      dist = Math.hypot(v.x - d[0], v.z - d[1])
    if (!s.driving) {
      if (!force && dist < 6) return null
      if (s.doors)
        return (s.rack.length || s.parcels.some((e) => e.loc === 'Transport')) && !s.secured
          ? secure()
          : close()
      return at(door, 'An Fahrertür einsteigen', enter)
    }
    if (dist < 6 && Math.abs(v.s) < 0.05)
      return v.park
        ? at(door, 'Aussteigen', exit)
        : action(d, 'Handbremse anziehen', () => (v.park = true), 'KeyB', Infinity)
    let reason = blocked(s)
    if (reason) return action(d, reason, () => {}, !v.motor ? 'KeyI' : !v.belt ? 'KeyU' : 'KeyB', Infinity)
    let behind = (d[0] - v.x) * Math.sin(v.a) + (d[1] - v.z) * Math.cos(v.a) > 1
    let via = path(s, d)
    if (via.length > 1)
      return action(
        via[0],
        'Baustelle · ' + (via[0][0] > 0 ? 'östlich' : 'westlich') + ' umfahren',
        null,
        '',
        Infinity,
      )
    return action(
      d,
      (dist < 10 ? 'Bremsen · ' : behind ? 'Ziel hinten · S rückwärts · ' : '') +
        stops[n][0] +
        ' · Haltepunkt',
      null,
      '',
      Infinity,
    )
  }
  if (s.phase < 4)
    return at(
      desk,
      ['Einstempeln', 'Scanner nehmen', 'Schlüssel nehmen', 'Tour übernehmen · Tab zum Planen'][s.phase],
      next,
    )

  let ground = s.parcels.find((e) => e.loc === 'Boden')
  if (!h && ground && !s.driving)
    return at([ground.x, ground.z], addr(ground) + ' wieder aufnehmen', () => move(s, ground, 'Hand'))
  if (s.phase === 4) {
    if (h)
      return rear(addr(h) + ' ins Regal legen', () => {
        if (
          s.rack.length >= 12 ||
          s.parcels.filter((e) => e.loc === 'Regal').reduce((a, e) => a + e.kg, h.kg) > 850
        )
          return api.msg('Nutzlast oder Regal voll · Tour prüfen')
        move(s, h, 'Regal')
        s.selected = null
      })
    let left = s.parcels.filter((e) => e.loc === 'Band'),
      pick = left.find((e) => e.id === s.selected) || left.at(-1)
    let expected = s.parcels.slice().reverse().slice(0, s.rack.length)
    let bad = expected.findIndex((e, i) => s.rack[i] !== e.id)
    if (pick && !s.unload && !s.correcting)
      return at(band, addr(pick) + ' · ' + pick.id + ' nehmen', () => move(s, pick, 'Hand'))
    if ((bad >= 0 || s.unload) && s.rack.length) {
      let top = s.parcels.find((e) => e.id === s.rack.at(-1))
      return rear('Umräumen · ' + addr(top) + ' zurück aufs Band', () => {
        move(s, top, 'Band')
        s.unload = false
        s.selected = null
        s.correcting = s.rack.some((id, i) => id !== s.parcels.at(-1 - i).id)
      })
    }
    if (pick)
      return at(band, addr(pick) + ' nehmen', () => {
        s.unload = false
        s.correcting = false
        move(s, pick, 'Hand')
      })
    if (!s.secured) return secure()
    if (s.doors) return close()
    return at(door, 'Einsteigen und Tour starten', () => {
      enter()
      if (s.driving) next()
    })
  }
  if (s.phase === 6) return null
  let n = p ? p.n : q ? 8 : 0
  if (s.driving) return ride(n)
  let place = (i, offset = 0, x = 11.85) => [x, stops[i][3] + offset]
  let target = p ? place(n) : null
  let take = (e) => rear(addr(e) + ' · ' + e.id + ' greifen', () => move(s, e, 'Hand'))
  let scanner = (pos, text, fn, r = 2.25) =>
    !s.scanner
      ? action(pos, 'Scanner öffnen', () => (s.scanner = true), 'ShiftLeft', r)
      : action(pos, text, fn, 'Click', r)
  let finish = (loc, kind) => {
    book(s, p, loc, kind)
    s.scanner = false
    s.open = null
    s.cart = false
  }
  if (p) {
    if (p.stage === 'Karte' || p.stage === 'Nachbarkarte')
      return at(
        place(n, 1.43),
        p.stage === 'Karte' ? 'Karte einwerfen · Packstation' : 'Karte einwerfen · Frau Roth',
        () => {
          if (Math.abs(s.z - stops[n][3] - 1.43) > 1.65)
            return api.msg('Falscher Briefkasten · ' + addr(p) + ' suchen')
          if (p.stage === 'Karte') {
            p.stage = 'Einladen'
            s.scanner = false
          } else finish('Nachbarin', 'Karte bei Stein')
        },
      )
    if (p.stage === 'Einladen' || p.stage === 'Rücknahme')
      return rear(p.ret ? 'Retoure einladen' : 'Für Fach einladen', () => {
        move(s, p, 'Transport')
        p.stage = p.ret ? 'Rückfahrt' : 'Fach'
        s.scanner = false
      })
    if (p.ret)
      return scanner(place(6), 'Retoure scannen · Beleg ausstellen', () => {
        book(s, p, 'Hand', 'Beleg ' + p.id, 'Rücknahme')
        s.open = null
      })
    if (p.stage === 'Foto') return scanner(place(2, 4, 11), 'Carport fotografieren', () => api.snap(p))
    if (!h) {
      let drive = ride(n)
      if (drive) return drive
      return take(p)
    }
    if (h !== p)
      return scanner(back, 'Barcode prüfen', () => {
        api.msg(scan(h, p) + ' · zurücklegen mit G')
        tone(160)
      })
    if (!p.scanned)
      return scanner(
        back,
        'Barcode ' + p.id + ' scannen',
        () => {
          p.scanned = true
          s.scanner = false
          tone(970)
        },
        3.8,
      )
    if (n === 4 && !s.cart)
      return at(place(4, 3, 9.3), 'Treppensackkarre nehmen · Aufzug defekt', () => (s.cart = true))
    if (p.stage === 'Carport')
      return at(place(2, 4, 11), 'Genehmigte Ablage im Carport', () => {
        p.x = 11.94
        p.z = -38
        move(s, p, 'Carport')
        p.stage = 'Foto'
        s.pitch = -0.6
        s.a = -Math.PI / 2
      })
    if (p.stage === 'Nachbar')
      return at(place(3, 4), 'Bei Frau Roth klingeln', () => {
        s.open = 3
        p.stage = 'Ersatz'
      })
    if (p.stage === 'Ersatz')
      return scanner(place(3, 4), 'Frau Roth unterschreiben lassen', () =>
        api.sign(() => {
          book(s, p, 'Nachbarin', 'Unterschrift Roth', 'Nachbarkarte')
          s.open = null
          s.scanner = false
        }),
      )
    if (p.stage === 'Ausweis')
      return scanner(target, 'Ausweis abgelaufen · Annahme verweigern', () => {
        if (!p.validID || !adult(p.birthday, s.date)) {
          p.stage = 'Einladen'
          p.secure = true
          s.open = null
          s.scanner = false
        }
      })
    if (p.stage === 'Zahlung')
      return scanner(target, '42 € Zahlungseingang bestätigen', () => {
        p.stage = 'Signatur'
        s.charges += 42
      })
    if (p.stage === 'Signatur')
      return scanner(target, 'Zur Unterschrift hinhalten', () =>
        api.sign(() => {
          finish('Empfänger', 'Unterschrift ' + stops[n][1])
          if (n === 6)
            s.parcels.splice(s.parcels.indexOf(p) + 1, 0, {
              id: 'R' + p.id,
              n: 6,
              kg: 2,
              size: '30×20×15',
              type: 'Frankiert',
              ret: true,
              loc: 'Kunde',
              stage: 'Beleg',
            })
        }),
      )
    return at(target, stops[n][1] + ' · klingeln', () => {
      tone(510, 0.38)
      p.stage = ['', 'Signatur', 'Carport', 'Nachbar', 'Signatur', 'Ausweis', 'Zahlung', 'Karte'][n]
      if ([2, 3, 7].includes(n))
        api.msg(
          'Niemand zu Hause · ' +
            { 2: 'Carport erlaubt', 3: 'Nachbarin fragen', 7: 'Keine Ablage erlaubt' }[n],
        )
      else {
        s.open = n
        api.msg(n === 5 ? 'Mein Ausweis ist abgelaufen.' : 'Guten Tag!')
      }
    })
  }
  if (q) {
    let drive = ride(8)
    if (drive) return drive
    let slot = s.slot ?? [0, 1, 2, 3].find((i) => !s.parcels.some((e) => e.slot === i) && !(s.full && i < 2))
    let pos = [11.25, -176 + slot * 1.4]
    if (s.slot != null)
      return at(pos, 'Fach 0' + (slot + 1) + ' schließen und bestätigen', () => {
        q.slot = slot
        book(s, q, 'Fach 0' + (slot + 1), q.secure ? 'Gesicherte Rückgabe' : 'Abholung')
        s.slot = null
        s.scanner = false
        tone(920)
      })
    if (!h) return take(q)
    return scanner(
      pos,
      (q.secure ? 'Sicherheitsfach ' : 'Abholfach ') + '0' + (slot + 1) + ' · scannen und einlegen',
      () => {
        s.slot = slot
        move(s, q, 'Fach offen')
      },
    )
  }
  let drive = ride(0)
  if (drive) return drive
  if (s.doors) return close()
  let ret = s.parcels.find((e) => e.stage === 'Rückfahrt')
  if (ret || (s.charges && !s.cashout))
    return at(band, 'Retoure und ' + s.charges + ' € abgeben', () => {
      if (ret) book(s, ret, 'Depot', 'Retoure abgegeben')
      s.cashout = true
    })
  if (!s.given)
    return at(desk, 'Scanner und Schlüssel abgeben', () => {
      s.given = true
      s.scanner = false
    })
  return at(desk, 'Ausstempeln', () => {
    if (settle(s)) api.bill()
    else api.msg('Wagen im Depot parken und Handbremse anziehen')
  })
}
