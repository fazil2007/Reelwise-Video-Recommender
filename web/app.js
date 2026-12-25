import { playlist, move, chooseNext, searchAll } from './playlists.js'
import { download } from './ui.js'
let playlists = read('lists', []),
  active = 0,
  speed = read('speed', 1)
import {
  app,
  $,
  html,
  read,
  save,
  icon,
  notice,
  onClick,
  dialog,
  empty,
} from './ui.js'
import { position, order, nextItem, progress } from './queue.js'
import { recommend } from './model.js'
const items = await (await fetch('./catalog.json')).json(),
  cats = [...new Set(items.map((i) => i[1]))]
let profile = read('profile', { interests: [], history: {} }),
  tab = 'For you',
  current,
  queue = []
function state(i) {
  return (profile.history[i] ??= {})
}
app.innerHTML = `<div class="top"><div><h1>Your watchlist</h1><p>Pick a few topics, then watch a 15-second lesson.</p></div><input id="find" placeholder="Search lessons and transcripts" aria-label="Search videos"></div><div class="toolstrip row between" id="stats"></div><div class="row" id="topics"></div><div class="row between line" style="margin:22px 0"><div class="row" id="tabs"></div><button class="quiet mini" data-do="reset">${icon('rotate-ccw')} Reset profile</button></div><div id="shelf" class="panel stack" hidden></div><div id="feed" class="cards"></div>`
function render() {
  save('profile', profile)
  $('#topics').innerHTML = cats
    .map(
      (c) =>
        `<button class="${profile.interests.includes(c) ? 'selected' : 'outline'}" data-do="topic" data-val="${c}">${icon(profile.interests.includes(c) ? 'check' : 'plus', 16)}${c}</button>`,
    )
    .join('')
  $('#tabs').innerHTML = [
    'For you',
    'Playlists',
    'Discover',
    'Continue',
    'All',
    'Saved',
    'History',
  ]
    .map(
      (c) =>
        `<button class="${tab === c ? 'soft' : 'quiet'}" data-do="tab" data-val="${c}">${c}</button>`,
    )
    .join('')
  const stats = progress(profile.history)
  $('#stats').innerHTML =
    `<div><b>${stats.done} of ${items.length} completed</b><p class="muted">${stats.resume} in progress · ${stats.minutes} full minutes watched</p></div><progress style="width:min(270px,100%)" max="${items.length}" value="${stats.done}" aria-label="Lessons completed"></progress>`
  const inLibrary = tab === 'Playlists'
  $('#shelf').hidden = !inLibrary
  $('#feed').hidden = inLibrary
  if (inLibrary) {
    shelf()
    return
  }
  let list = order(
    searchAll(items, recommend(items, profile, tab), $('#find').value),
    tab,
  )
  queue = list.map((x) => x.id)
  $('#feed').innerHTML =
    list
      .map(
        ({ id, name, cat, s, reason }) =>
          `<article class="panel"><button class="cover" data-do="play" data-val="${id}" style="--bg:${['#5140a2', '#04655d', '#a13c2b', '#224785'][Math.floor(id / 3)]}"><span>${cat}</span><b>${name}</b>${icon(['code-xml', 'chart-column', 'palette', 'globe'][Math.floor(id / 3)], 115)}<small>${icon('play', 14)} 0:15</small><i style="width:${(s.watched || 0) * 100}%"></i></button><div class="row between"><small>${position(s) ? 'Resume at 0:' + String(Math.floor(position(s))).padStart(2, '0') : s.finished ? 'Completed' : reason}</small><button class="${s.saved ? 'soft' : 'quiet'} mini" aria-label="Save ${name}" data-do="save" data-val="${id}">${icon(s.saved ? 'book-marked' : 'bookmark')}</button></div><button class="mini quiet" data-do="collect" data-val="${id}">+ Playlist</button></article>`,
      )
      .join('') ||
    empty(
      tab === 'Continue' ? 'You’re caught up' : 'Nothing here yet',
      tab === 'Continue'
        ? 'Videos you pause appear here.'
        : 'Try another tab or change your search.',
    )
}
function play(i, sequence = null) {
  current = i
  const st = state(i),
    v = items[i]
  const d = dialog(
    v[0],
    `<video playsinline autoplay controls src="./clips/${i}.mp4"></video><div class="row" style="margin:16px 0"><button class="outline" id="like">${icon('thumbs-up')} Like</button><button class="outline" id="skip">${icon('thumbs-down')} Less like this</button><button class="quiet mini" id="restart">Restart</button><label class="row speed">Speed<select id="speed">${[0.75, 1, 1.25, 1.5, 2].map((n) => `<option value="${n}">${n}×</option>`).join('')}</select></label><button id="next">Play next</button></div><details><summary>Transcript</summary>${v[3]
      .split('|')
      .map((x, n) => `<p><b>${x}</b> · ${v[4].split('|')[n]}</p>`)
      .join('')}</details>`,
  )
  const video = $('video')
  $('#speed').value = String(speed)
  video.playbackRate = speed
  $('#speed').onchange = (e) => {
    speed = +e.target.value
    video.playbackRate = speed
    save('speed', speed)
  }
  if (sequence && chooseNext(sequence, i) === undefined) {
    $('#next').disabled = true
    $('#next').textContent = 'Final clip'
  }
  let last = 0
  const saved = position(st)
  if (saved)
    video.onloadedmetadata = () => {
      video.currentTime = saved
      last = saved
    }
  $('#restart').onclick = () => {
    video.currentTime = 0
    st.position = 0
    last = 0
    video.play()
  }
  video.onended = () => {
    st.finished = true
    st.position = 0
    save('profile', profile)
    render()
  }
  video.onplay = () => {
    st.last = Date.now()
    last = video.currentTime
    render()
  }
  video.onseeked = () => (last = video.currentTime)
  video.ontimeupdate = () => {
    const step = video.currentTime - last
    last = video.currentTime
    if (step > 0 && step < 1 && !video.seeking) {
      st.seconds = (st.seconds || 0) + step
      st.position = video.currentTime
      st.watched = Math.min(1, (st.watched || 0) + step / 15)
      save('profile', profile)
    }
  }
  function paint() {
    $('#like').className = st.vote === 1 ? '' : 'outline'
    $('#skip').className = st.vote === -1 ? '' : 'outline'
  }
  function vote(n) {
    st.vote = st.vote === n ? 0 : n
    paint()
    render()
  }
  $('#like').onclick = () => vote(1)
  $('#skip').onclick = () => vote(-1)
  $('#next').onclick = () => {
    const id = sequence ? chooseNext(sequence, i) : null
    const next = sequence
      ? id == null
        ? null
        : { id }
      : nextItem(recommend(items, profile), i, queue)
    if (next) {
      video.pause()
      video.removeAttribute('src')
      video.load()
      play(next.id, sequence)
    } else
      notice('All other videos are hidden. Reset your profile to see them.')
  }
  paint()
  d.onclose = () => {
    video.pause()
    if (!video.ended) st.position = video.currentTime
    save('profile', profile)
    render()
  }
}
onClick({
  topic: (c) => {
    profile.interests = profile.interests.includes(c)
      ? profile.interests.filter((x) => x !== c)
      : [...profile.interests, c]
    tab = 'For you'
    render()
  },
  tab: (c) => {
    tab = c
    render()
  },
  play: (i) => play(i),
  collect: (i) => {
    const d = dialog(
      'Add to playlist',
      `<div class="stack"><b>${html(items[i][0])}</b>${playlists.map((p, j) => `<button class="outline" data-add="${j}" ${p.ids.includes(+i) ? 'disabled' : ''}>${html(p.name)} · ${p.ids.includes(+i) ? 'Added' : p.ids.length}</button>`).join('')}<form id="makeList" class="stack"><label>New playlist<input required maxlength="45" name="name"></label><button>Create and add</button></form></div>`,
    )
    d.querySelectorAll('[data-add]').forEach(
      (b) =>
        (b.onclick = () => {
          active = +b.dataset.add
          playlists[active].ids.push(+i)
          storeLists()
          d.close()
          notice('Added to playlist.')
        }),
    )
    $('#makeList').onsubmit = (e) => {
      e.preventDefault()
      try {
        createList(e.target.elements.namedItem('name').value, [+i])
        d.close()
        notice('New playlist saved.')
      } catch (x) {
        notice(x.message)
      }
    }
  },
  listPlay: (i) => play(+i, [...playlists[active].ids]),
  promote: (i) => {
    playlists[active].ids = move(playlists[active].ids, +i, -1)
    storeLists()
  },
  demote: (i) => {
    playlists[active].ids = move(playlists[active].ids, +i, 1)
    storeLists()
  },
  unlist: (i) => {
    playlists[active].ids.splice(+i, 1)
    storeLists()
  },
  dropList: () => {
    if (confirm('Delete this playlist? The clips stay available.')) {
      playlists.splice(active, 1)
      active = 0
      storeLists()
    }
  },
  backupList: () =>
    download(
      'Reelwise-playlist.json',
      JSON.stringify(playlists[active], null, 2),
      'application/json',
    ),
  save: (i) => {
    state(i).saved = !state(i).saved
    render()
  },
  reset: () => {
    if (confirm('Clear preferences, viewing history and bookmarks?')) {
      profile = { interests: [], history: {} }
      render()
    }
  },
})
$('#find').oninput = render
render()

function storeLists() {
  save('lists', playlists)
  render()
}
function createList(name, ids) {
  const p = playlist(name, ids, items.length)
  if (playlists.some((x) => x.name.toLowerCase() === p.name.toLowerCase()))
    throw Error('That name is in use.')
  playlists.push(p)
  active = playlists.length - 1
  storeLists()
}
function shelf() {
  const p = playlists[active]
  $('#shelf').innerHTML =
    `<div class="row between"><h2>My playlists</h2><label class="btn outline mini">Import playlist<input type="file" id="loadList" accept=".json" hidden></label></div>
 ${
   !p
     ? '<p>Choose + Playlist under a video to start a collection.</p>'
     : `<div class="row"><select aria-label="Choose playlist" id="pickList" class="grow">${playlists.map((x, i) => `<option value="${i}" ${active === i ? 'selected' : ''}>${html(x.name)}</option>`).join('')}</select><button class="outline mini" data-do="backupList">Export</button><button class="danger mini" data-do="dropList">Delete</button></div>
 <p>${p.ids.length} clips · ${p.ids.filter((i) => profile.history[i]?.finished).length} completed · ${p.ids.length * 15} seconds at 1×</p>
 <div class="list">${p.ids.map((id, i) => `<div class="row"><b class="grow break3">${i + 1}. ${html(items[id][0])}</b><div class="row"><button class="mini" data-do="listPlay" data-val="${id}">Play</button><button class="mini outline" data-do="promote" data-val="${i}" ${i ? '' : 'disabled'}>Earlier</button><button class="mini outline" data-do="demote" data-val="${i}" ${i === p.ids.length - 1 ? 'disabled' : ''}>Later</button><button class="mini quiet" data-do="unlist" data-val="${i}">Remove</button></div></div>`).join('')}</div>`
 }`
  if (p)
    $('#pickList').onchange = (e) => {
      active = Number(e.target.value)
      shelf()
    }
  $('#loadList').onchange = async (e) => {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    try {
      if (f.size > 8192) throw Error('Use a Reelwise JSON under 8 KB.')
      const data = JSON.parse(await f.text())
      createList(data.name, data.ids)
    } catch (x) {
      notice(x.message)
    }
  }
}
