export const warn = () =>
  (document.querySelector('#warning').textContent = 'Speicherfehler – Stand prüfen, Sicherung exportieren!')
export function valid(s) {
  if (
    !s ||
    s.version !== 1 ||
    !s.v ||
    !s.notes ||
    !Array.isArray(s.proof) ||
    !Array.isArray(s.parcels) ||
    !Array.isArray(s.rack)
  )
    return false
  if (
    ![
      s.phase,
      s.time,
      s.x,
      s.z,
      s.a,
      s.pitch,
      s.v.x,
      s.v.z,
      s.v.a,
      s.v.s,
      s.day,
      s.money,
      s.stamina,
      s.battery,
    ].every(Number.isFinite)
  )
    return false
  if (s.phase < 0 || s.phase > 6 || !Number.isInteger(s.phase) || (s.phase === 6 && !Array.isArray(s.bill)))
    return false
  if (
    !s.parcels.length ||
    s.parcels.length > 12 ||
    !s.parcels.every(
      (p) => p && Number.isInteger(p.n) && p.n >= 1 && p.n <= 7 && /^R?NS\d+$/.test(p.id) && p.loc && p.stage,
    )
  )
    return false
  return (
    new Set(s.parcels.map((p) => p.id)).size === s.parcels.length &&
    s.parcels.filter((p) => p.loc === 'Hand').length <= 1 &&
    s.rack.length === s.parcels.filter((p) => p.loc === 'Regal').length &&
    new Set(s.rack).size === s.rack.length &&
    s.rack.every((id) => s.parcels.some((p) => p.id === id && p.loc === 'Regal'))
  )
}
function decode(raw) {
  if (!raw) return null
  try {
    let s = JSON.parse(raw)
    if (valid(s)) return s
  } catch {}
  warn()
  return null
}
export function load(key) {
  for (let k of [key, key + '.bak'])
    try {
      let s = decode(localStorage.getItem('NS1:' + k))
      if (s && s.mode === key) return s
    } catch {
      warn()
    }
}
export function save(s) {
  try {
    if (!valid(s)) throw Error()
    let k = 'NS1:' + s.mode,
      old = localStorage.getItem(k)
    if (decode(old)) localStorage.setItem(k + '.bak', old)
    localStorage.setItem(k, JSON.stringify(s))
    return true
  } catch {
    warn()
    return false
  }
}
export function photo(key, data) {
  return new Promise((ok, no) => {
    let req = indexedDB.open('NS-Bilder', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('Fotos')
    req.onerror = no
    req.onsuccess = () => {
      let tx = req.result.transaction('Fotos', data ? 'readwrite' : 'readonly'),
        store = tx.objectStore('Fotos'),
        r = data ? store.put(data, key) : store.get(key)
      tx.oncomplete = () => {
        req.result.close()
        ok(r.result)
      }
      tx.onabort = no
    }
  })
}
export async function archive(s) {
  const data = structuredClone(s)
  for (const e of data.proof) if (e.photo) e.image = await photo(e.photo)
  return JSON.stringify(data)
}
export async function restore(file, modes) {
  if (file.size > 5000000) throw Error()
  let raw = await file.text()
  if (/[<>]/.test(JSON.stringify(JSON.parse(raw)))) throw Error()
  let s = JSON.parse(raw)
  if (!valid(s) || !modes.includes(s.mode)) throw Error()
  if (!confirm('Sicherung für ' + s.mode + ' laden und den bisherigen Stand dieses Modus ersetzen?')) return
  for (let e of s.proof)
    if (e.photo && e.image) {
      if (!e.image.startsWith('data:image/jpeg;base64,')) throw Error()
      e.photo = crypto.randomUUID()
      await photo(e.photo, e.image)
      delete e.image
    }
  if (!save(s)) throw Error()
  return s
}
