export function playlist(name, ids, count) {
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 45)
    throw Error('Use a playlist name of 1–45 characters.')
  if (
    !Array.isArray(ids) ||
    ids.some((i) => !Number.isInteger(i) || i < 0 || i >= count)
  )
    throw Error('Choose clips from this catalogue.')
  return { name: name.trim(), ids: [...new Set(ids)] }
}
export function move(ids, i, direction) {
  const order = [...ids],
    target = i + direction
  if (i < 0 || i >= ids.length || target < 0 || target >= ids.length)
    return order
  order.splice(target, 0, ...order.splice(i, 1))
  return order
}
export function chooseNext(ids, id) {
  const i = ids.indexOf(Number(id))
  return i < 0 ? undefined : ids[i + 1]
}
export function searchAll(items, ranked, text) {
  const tokens = text.toLowerCase().trim().split(/\s+/)
  return ranked.filter((row) =>
    tokens.every((t) => items[row.id].join(' ').toLowerCase().includes(t)),
  )
}
