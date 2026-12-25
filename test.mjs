import { makeServer } from './server.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
test('server serves the application and rejects private paths', async (t) => {
  const server = makeServer()
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port
  for (const f of ['/', '/app.js', '/ui.js', '/base.css', '/icons.svg']) {
    const r = await fetch(url + f)
    assert.equal(r.status, 200, f)
    assert.ok((await r.text()).length > 80)
  }
  assert.equal((await fetch(url + '/server.mjs')).status, 404)
  assert.equal((await fetch(url + '/.data/store.db')).status, 404)
  assert.equal(
    (await fetch(url + '/', { headers: { Origin: 'https://example.org' } }))
      .status,
    403,
  )
})

import { recommend } from './web/model.js'
import { readFileSync } from 'node:fs'
const data = JSON.parse(readFileSync('web/catalog.json'))
test('preferences and feedback modify the ranking', () => {
  const p = { interests: ['Data'], history: {} }
  assert.equal(recommend(data, p)[0].cat, 'Data')
  p.history[0] = { watched: 1, vote: 1 }
  assert.equal(recommend(data, p)[0].id, 1)
  p.history[1] = { vote: -1 }
  assert.ok(!recommend(data, p).some((x) => x.id === 1))
})
test('history and saved filters', () => {
  let p = {
    interests: [],
    history: { 1: { last: 5 }, 0: { saved: true, last: 2 } },
  }
  assert.equal(recommend(data, p, 'History')[0].id, 1)
  assert.equal(recommend(data, p, 'Saved').length, 1)
})
test('each lesson has playable MP4 container metadata', () =>
  data.forEach((v, i) =>
    assert.equal(
      readFileSync('web/clips/' + i + '.mp4').toString('ascii', 4, 8),
      'ftyp',
    ),
  ))

import { order, position, progress, nextItem } from './web/queue.js'
test('resume discards finished, malformed and unstarted positions', () => {
  assert.equal(position({ position: 12 }), 12)
  for (const p of [null, 0, 14.99, 20, 'x', -1])
    assert.equal(position({ position: p }), 0)
})
test('discovery alternates categories and hides watched clips', () => {
  const clips = ['a', 'a', 'b', 'c'].map((cat, id) => ({ cat, id, s: {} }))
  clips[3].s.last = 20
  assert.deepEqual(
    order(clips, 'Discover').map((x) => x.id),
    [0, 2, 1],
  )
  assert.equal(clips.length, 4)
})
test('next clip honours queue and hides downvotes', () => {
  const clips = [
    { id: 0, s: {} },
    { id: 1, s: { vote: -1 } },
    { id: 2, s: { position: 3, seconds: 70 } },
    { id: 3, s: { finished: true } },
  ]
  assert.equal(nextItem(clips, 0, [1, 2]).id, 2)
  assert.deepEqual(progress(clips.map((c) => c.s)), {
    done: 1,
    resume: 1,
    minutes: 1,
  })
})

import { readFileSync as readTheme } from 'node:fs'
test('version 3 theme controls and assets are included', () => {
  assert.match(readTheme('web/index.html', 'utf8'), /id="appearance"/)
  for (const name of ['sun', 'moon'])
    assert.ok(readTheme('web/icons.svg', 'utf8').includes('id="' + name + '"'))
  assert.match(readTheme('web/theme.css', 'utf8'), /html.night/)
})

import { playlist, move, chooseNext, searchAll } from './web/playlists.js'
test('validate playlist and remove repeats', () => {
  assert.deepEqual(playlist(' New ', [1, 0, 1], 2), {
    name: 'New',
    ids: [1, 0],
  })
  assert.throws(() => playlist('x', [-1], 2))
  assert.throws(() => playlist('x', ['0'], 2))
})
test('reorder and stop at playlist end', () => {
  const ids = [5, 2, 1]
  assert.deepEqual(move(ids, 1, -1), [2, 5, 1])
  assert.equal(chooseNext(ids, '5'), 2)
  assert.equal(chooseNext(ids, 1), undefined)
  assert.deepEqual(move(ids, 0, -1), ids)
})
test('search across transcript and title', () => {
  assert.equal(
    searchAll(
      [['Leaf', 'Plants', 'green', 'Summer']],
      [{ id: 0 }],
      'summer leaf',
    ).length,
    1,
  )
})
