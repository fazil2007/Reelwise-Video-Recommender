export function position(s, duration = 15) {
  const t = Number(s?.position)
  return Number.isFinite(t) && t > 0.35 && t < duration - 0.45 ? t : 0
}
export function order(list, tab) {
  if (tab === 'Continue')
    return list
      .filter((x) => position(x.s) && x.s.vote !== -1)
      .sort((a, b) => (b.s.last || 0) - (a.s.last || 0))
  if (tab !== 'Discover') return list
  const pool = list.filter((x) => !x.s.last && x.s.vote !== -1),
    seen = new Set(),
    result = []
  while (pool.length) {
    let index = pool.findIndex((x) => !seen.has(x.cat))
    if (index < 0) {
      seen.clear()
      index = 0
    }
    const [item] = pool.splice(index, 1)
    seen.add(item.cat)
    result.push(item)
  }
  return result
}
export function nextItem(ranked, current, queue) {
  const options = ranked.filter(
    (x) => x.id !== Number(current) && x.s.vote !== -1,
  )
  return (
    options.find((x) => queue.includes(x.id) && !x.s.finished) ||
    options.find((x) => !x.s.finished) ||
    options[0]
  )
}
export function progress(history) {
  const all = Object.values(history)
  return {
    done: all.filter((x) => x.finished).length,
    resume: all.filter((x) => position(x) && x.vote !== -1).length,
    minutes: Math.floor(all.reduce((n, x) => n + (x.seconds || 0), 0) / 60),
  }
}
