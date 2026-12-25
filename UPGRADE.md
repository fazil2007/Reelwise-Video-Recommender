# Reelwise 3.0

Create, reorder, export and import playlists. Search transcripts and choose playback speed from 0.75× to 2×.

Play next follows playlist order. Playlist JSON holds the name and clip IDs for this catalogue. Reset profile leaves playlists intact.

## Demo in VS Code

Open this folder with Node.js 24 installed. Press F5 or run `node server.mjs`.

Choose + Playlist on two clips. Open Playlists, move the second one earlier and press Play.

**Expected result**

Play next opens the other clip. The playback speed persists across clips.

## Verification

Run `node --test test.mjs` in this folder. Tests use temporary or sample records.
