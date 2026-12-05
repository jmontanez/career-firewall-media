# Firewall Files reel kit

Shared look for every Firewall Files episode: the "FIREWALL FILES · #NN" tag, top progress bar, burned-in captions and the end card. Fonts and colors match the site (Archivo, IBM Plex, accent #f58c2d).

## Make an episode

1. Copy `stories/spec.example.json` from `main` to `stories/fNN/spec.json`, fill it in, and wait for Jason to approve it (`status: "approved"`, `true_story.ok_to_share: true`).
2. Voiceover: vidIQ, voice "My authorized voice", script exactly as in the spec, one line per beat. Save it as `stories/fNN/fNN-vo.mp3`.
3. Write `stories/fNN/timing.json` (sentence start and end times, highlight words, end card start, headline, button and optional fine line, cover time). A " · " in the button text becomes a line break. `ffmpeg -i fNN-vo.mp3 -af silencedetect=n=-35dB:d=0.18 -f null -` gives the pauses. See `f01/timing.json`.
4. Write `stories/fNN/scene.js` and `scene.css` for the episode's visuals (see `f01`). The kit handles the tag, captions and end card.
5. Check stills: `node stories/_kit/render.js stories/fNN --preview 1,3.3,8` (written to `stories/fNN/build/preview/`, not committed).
6. Render: `node stories/_kit/render.js stories/fNN` (for a re-cut, keep the old timing file and pass `--timing timing-v2.json`). This writes the MP4 and cover named in the spec. Set `status` to `rendered`.

Needs Node with Playwright (Chromium) and ffmpeg. The renderer refuses specs that aren't approved.
