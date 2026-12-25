# Reelwise · Video Recommender

Watch short explainers and shape your next recommendations.

[Version 3 demo and expected output](UPGRADE.md)

## Start in VS Code

1. Extract the whole project. Open this folder in VS Code.
2. Install Node.js 24 LTS if needed ([Node.js](https://nodejs.org/)). Use a recent Chrome or Edge browser.
3. In Terminal → New Terminal, run `node server.mjs` and open http://127.0.0.1:5302. On Windows you can also double-click `Start-Windows.cmd`.
4. Run `node --test test.mjs` to run the automated tests. Stop the server with Ctrl+C.

All required runtime files for the default mode are bundled. No npm install is needed. The local server binds only to this computer. Do not serve the project root with a generic web server.

## Version 3.0

Create, reorder, export and import playlists. Search transcripts and choose playback speed from 0.75× to 2×.

Play next follows playlist order. Playlist JSON holds the name and clip IDs for this catalogue. Reset profile leaves playlists intact.

Use the moon or sun button to change the theme.

## Version 2 features

Pause a clip and open Continue to resume it. Use Restart to replay from the beginning. Discover rotates through topics with unseen videos. The progress bar counts completed lessons.

Watch time counts short playback intervals and ignores large seeks. Finishing a clip records completion. Pre-upgrade history still informs suggestions. Playback positions and completion counts start with version 2.0.

## Try it

Select Code or Networks. Open a clip and watch it for a few seconds. Use Like or Less like this to change future results.
Save items with the bookmark. History shows the most recently started lessons first. All includes hidden items so you can reverse your vote.

## Recommendation logic

Twelve original, silent 15-second videos are included. Transcripts are available in the player. Each clip has a category and tags. Selecting an interest adds two points to that category. Time played adds up to two per tag. Likes and negative votes add or subtract three per tag. The sum is normalised by vector length, with a penalty for watched clips. Seeking ahead does not count as playing the skipped segment. The watch profile lives in this browser.

To rebuild the videos, install FFmpeg with libx264 and drawtext. Run `node make-clips.mjs` using a local TrueType font specified in FONT. The bundled clips work without FFmpeg.


## Code map

- `web/index.html` and `web/app.js` contain the interface. The other JavaScript modules contain the reusable algorithms.
- `web/base.css` and `web/app.css` control the responsive layout.
- `server.mjs` serves only the web directory and routes API calls to `backend.mjs`.
- `test.mjs` exercises the main logic and checks file serving.

The icons are from [Lucide](https://lucide.dev/). See `Lucide-LICENSE.txt`. This is an educational application. Review privacy, reliability and access controls before adapting it to production.
