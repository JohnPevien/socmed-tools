import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const isVideoId = (text) => /^[\w-]{11}$/.test(text ?? "");

export const isBrandFolder = (folder) => path.dirname(path.resolve(folder ?? "")) === path.resolve("brands");

export const pickCaptions = ({ language, subtitles = {}, automatic_captions: auto = {} }) => {
  const lang = language ?? Object.keys(auto).find((k) => k.endsWith("-orig"))?.slice(0, -5) ?? "en";
  const base = lang.split("-")[0];
  return (
    [lang, base].find((k) => subtitles[k]) ??
    Object.keys(subtitles).find((k) => k.startsWith(`${base}-`)) ??
    [`${lang}-orig`, `${base}-orig`, lang, base].find((k) => auto[k])
  );
};

export const captionLines = ({ events }) =>
  events.filter((e) => e.segs).map((e) => ({ start: e.tStartMs / 1000, text: e.segs.map((s) => s.utf8).join("") }));

export const toTranscript = (lines) => {
  const minutes = new Map();
  for (const { start, text } of lines) {
    const minute = Math.floor(start / 60);
    minutes.set(minute, `${minutes.get(minute) ?? ""} ${text}`);
  }
  return [...minutes]
    .map(([minute, text]) => [minute, text.replace(/\s+/g, " ").trim()])
    .filter(([, text]) => text)
    .map(([minute, text]) => `[${minute}:00] ${text}`)
    .join("\n\n");
};

const oneLine = (text) => String(text).replace(/\s+/g, " ");

const run = (args, options) => {
  const { status, stdout, error } = spawnSync("uvx", ["--exclude-newer", "3 days", ...args], {
    encoding: "utf8",
    maxBuffer: 1 << 28,
    env: { ...process.env, PYTHONUTF8: "1" },
    stdio: ["ignore", "pipe", "inherit"],
    ...options,
  });
  if (error?.code === "ENOENT") throw new Error("uv is not installed: https://docs.astral.sh/uv/getting-started/installation/");
  if (error) throw error;
  if (status !== 0) throw new Error(`${args.find((a) => !a.startsWith("-"))} failed, see the message above`);
  return stdout;
};
const ytDlp = (...args) => run(["yt-dlp[default]@latest", "--js-runtimes", "node", "--no-playlist", "--no-warnings", ...args]);

const main = (id, brand, whisper) => {
  const temp = mkdtempSync(path.join(tmpdir(), "youtube-"));
  try {
    const json = ytDlp("-J", `https://www.youtube.com/watch?v=${id}`);
    const info = JSON.parse(json);
    const infoFile = path.join(temp, "info.json");
    writeFileSync(infoFile, json);
    const load = ["--load-info-json", infoFile, "--quiet"];
    const tempFile = (test) => path.join(temp, readdirSync(temp).find((name) => test.test(name)) ?? "missing");

    const captions = whisper ? undefined : pickCaptions(info);
    let lines;
    if (captions) {
      const out = path.join(temp, "captions.%(ext)s");
      ytDlp(...load, "--skip-download", "--write-subs", "--write-auto-subs", `--sub-langs=${captions}`, "--sub-format", "json3", "-o", out);
      lines = captionLines(JSON.parse(readFileSync(tempFile(/\.json3$/), "utf8")));
    } else {
      console.log("Transcribing on this machine. The first run downloads the Whisper model (about 1.6 GB).");
      ytDlp(...load, "-f", "ba/b", "-o", path.join(temp, "audio.%(ext)s"));
      const cpu = ["--device", "cpu", "--compute_type", "int8"];
      run(["whisper-ctranslate2", tempFile(/^audio\./), "--model", "turbo", ...cpu, "-f", "json", "-o", temp]);
      lines = JSON.parse(readFileSync(path.join(temp, "audio.json"), "utf8")).segments;
    }

    const transcript = toTranscript(lines);
    if (!transcript) throw new Error("No speech found in this video");

    const slug = info.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 50).replace(/^-|-$/g, "");
    const folder = path.join(brand, "posts", `${slug || "video"}-${id}`);
    const file = path.join(folder, "source.md");
    mkdirSync(folder, { recursive: true });
    writeFileSync(
      file,
      `# ${oneLine(info.title)}

- Channel: ${oneLine(info.channel)}
- Published: ${info.upload_date?.replace(/(\d{4})(\d\d)(\d\d)/, "$1-$2-$3")}
- URL: ${info.webpage_url}
- Transcript: ${captions ? `YouTube captions (${captions})` : "Whisper turbo"}

## Description

${(info.description ?? "").replace(/^/gm, "> ")}

## Transcript

${transcript}
`
    );
    console.log(file);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
};

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const [id, brand] = args.filter((a) => a !== "--whisper");
  try {
    if (!isVideoId(id) || !isBrandFolder(brand))
      throw new Error("Usage: node scripts/youtube.mjs <11-character video id> brands/<brand> [--whisper]");
    if (!existsSync(brand)) throw new Error(`No folder at ${brand}`);
    main(id, brand, args.includes("--whisper"));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
