export const terms = (v) => [v[1], ...v[2].split(' ')]
export function recommend(catalog, p, tab = 'For you', query = '') {
  const profile = new Map(p.interests.map((c) => [c, 2]))
  for (const [i, s] of Object.entries(p.history)) {
    const strength = (s.watched || 0) * 2 + (s.vote || 0) * 3
    terms(catalog[i]).forEach((t) =>
      profile.set(t, (profile.get(t) || 0) + strength),
    )
  }
  const result = catalog
    .map(([name, cat, tags], id) => {
      const s = p.history[id] || {},
        keys = terms(catalog[id])
      const score =
        keys.reduce((sum, x) => sum + (profile.get(x) || 0), 0) /
          Math.sqrt(keys.length) -
        (s.watched || 0) * 6
      const match = keys.sort(
        (a, b) => (profile.get(b) || 0) - (profile.get(a) || 0),
      )[0]
      return {
        id,
        name,
        cat,
        tags,
        s,
        score,
        reason:
          s.vote === 1
            ? 'You liked this'
            : s.watched >= 0.95
              ? 'Watched'
              : p.interests.includes(cat)
                ? 'Your pick · ' + cat
                : profile.get(match) > 0
                  ? 'More on ' + match
                  : 'Explore ' + cat,
      }
    })
    .filter(
      (v) =>
        (v.name + ' ' + v.tags + ' ' + v.cat)
          .toLowerCase()
          .includes(query.trim().toLowerCase()) &&
        (tab === 'History'
          ? v.s.last
          : tab === 'Saved'
            ? v.s.saved
            : tab === 'All' || v.s.vote !== -1),
    )
  result.sort((a, b) =>
    tab === 'History'
      ? b.s.last - a.s.last
      : tab === 'All'
        ? a.id - b.id
        : b.score - a.score || (a.id % 3) - (b.id % 3),
  )
  return result
}
