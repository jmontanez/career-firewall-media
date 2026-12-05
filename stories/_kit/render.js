#!/usr/bin/env node
/* Render a Firewall Files episode to a 1080x1920 MP4 plus a cover JPG.

Usage:  node stories/_kit/render.js stories/f01 [--timing timing-v2.json] [--preview 1.0,3.3,...]

The episode folder needs:
  spec.json    approved spec (status "approved" or "rendered", true_story.ok_to_share true)
  timing.json  voiceover file, sentence timings, highlight words, end card and cover time
  scene.js     sets window.EPISODE = {build(el, spec, timing), render(t, KIT)}
  scene.css    optional styles for the scene
The title tag, progress bar, captions and end card come from this kit, so every episode matches.
Needs Node with Playwright (Chromium) and ffmpeg.
*/
const fs = require("fs"), path = require("path"), { spawn } = require("child_process");
const { pathToFileURL } = require("url");
const { chromium } = require("playwright");

const KIT = __dirname, REPO = path.resolve(KIT, "..", "..");
const FPS = 30, W = 1080, H = 1920;
const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function captionChunks(timing, maxWords = 4) {
  const hi = new Set((timing.highlight || []).map(w => w.toLowerCase()));
  const caps = [];
  for (const seg of timing.segments) {
    if (seg.caption === false) continue;
    const words = seg.text.split(/\s+/);
    const n = Math.max(1, Math.ceil(words.length / maxWords)), size = Math.ceil(words.length / n);
    const groups = [];
    for (let i = 0; i < words.length; i += size) groups.push(words.slice(i, i + size));
    const total = groups.reduce((a, g) => a + g.join(" ").length, 0);
    let t = seg.start; const span = seg.end - seg.start;
    for (const g of groups) {
      const d = span * g.join(" ").length / total;
      const html = g.map(w => hi.has(w.replace(/[^\w']/g, "").toLowerCase()) ? `<b>${esc(w)}</b>` : esc(w)).join(" ");
      caps.push({ start: +t.toFixed(3), end: +(t + d).toFixed(3), html });
      t += d;
    }
  }
  for (let i = 0; i + 1 < caps.length; i++) {           // hold through short gaps (no flicker)
    const gap = caps[i + 1].start - caps[i].end;
    if (gap > 0 && gap < 0.6) caps[i].end = caps[i + 1].start;
  }
  return caps;
}

(async () => {
  const ep = path.resolve(process.argv[2]);
  const spec = JSON.parse(fs.readFileSync(path.join(ep, "spec.json"), "utf8"));
  if (!["approved", "rendered"].includes(spec.status) || !spec.true_story?.ok_to_share) {
    console.error("Spec is not approved for rendering (needs status approved and true_story.ok_to_share true)."); process.exit(1);
  }
  const ti = process.argv.indexOf("--timing");
  const timing = JSON.parse(fs.readFileSync(path.join(ep, ti > 0 ? process.argv[ti + 1] : "timing.json"), "utf8"));
  timing.captions = captionChunks(timing);
  const pi = process.argv.indexOf("--preview");
  const preview = pi > 0 ? process.argv[pi + 1].split(",").map(Number) : null;

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await page.addInitScript(`window.SPEC=${JSON.stringify(spec)};window.TIMING=${JSON.stringify(timing)};`);
  await page.goto(pathToFileURL(path.join(KIT, "frame.html")).href);
  if (fs.existsSync(path.join(ep, "scene.css"))) await page.addStyleTag({ path: path.join(ep, "scene.css") });
  await page.addScriptTag({ path: path.join(ep, "scene.js") });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const shot = async (t, opts) => { await page.evaluate(t => window.renderFrame(t), t); return page.screenshot(opts); };

  if (preview) {
    const dir = path.join(ep, "build", "preview"); fs.mkdirSync(dir, { recursive: true });
    for (const t of preview) await shot(t, { path: path.join(dir, `t${t.toFixed(2).padStart(5, "0")}.png`) });
    console.log("previews in", dir); await browser.close(); return;
  }

  const outMp4 = path.join(REPO, spec.production.video), outCover = path.join(REPO, spec.production.cover);
  await shot(timing.cover_t, { path: outCover, type: "jpeg", quality: 92 });

  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error",
    "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "png", "-i", "-",
    "-i", path.join(ep, timing.audio),
    "-filter_complex", `[1:a]apad=whole_dur=${timing.total},loudnorm=I=-14:TP=-1.5:LRA=11[a]`,
    "-map", "0:v", "-map", "[a]",
    "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", "-r", String(FPS),
    "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", "-shortest", outMp4],
    { stdio: ["pipe", "inherit", "inherit"] });
  const frames = Math.round(timing.total * FPS);
  for (let i = 0; i < frames; i++) {
    const buf = await shot(i / FPS, { type: "png" });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once("drain", r));
    if (i % 150 === 0) console.log(`frame ${i}/${frames}`);
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on("close", c => c === 0 ? res() : rej(new Error("ffmpeg exit " + c))));
  await browser.close();
  console.log("wrote", outMp4, "and", outCover);
})().catch(e => { console.error(e); process.exit(1); });
