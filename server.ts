import crypto from "crypto";
import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import multer from "multer";
import {
  CADENCE_STYLES,
  VOICE_PERSONAS,
  applyCadenceRateOffset,
  applyGeneralAmericanProsody,
  chunkTextIntoLegatoArcs,
  combinePitchOffsets,
  normalizePitchStr,
  normalizeRateStr,
  parseUploadedReferenceTranscript,
} from "./src/catalog.js";
import {
  analyzeReferenceVoice,
  computeChunkHash,
  encodeMp3,
  getAudioFingerprint,
  masterVoiceover,
  preprocessReferenceAudio,
  runFfmpeg,
  stitchLegatoSegments,
  synthesizeChunkNeural,
} from "./src/audioEngine.js";
import { renderStudioHtml } from "./src/template.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKSPACE_DIR = path.basename(__dirname) === "dist" ? path.resolve(__dirname, "..") : __dirname;

const DATA_DIR = process.env.STUDIO_DATA_DIR
  ? path.resolve(process.env.STUDIO_DATA_DIR)
  : WORKSPACE_DIR;
const OUTPUTS_DIR = path.resolve(DATA_DIR, "studio_outputs");
const WORKSPACE_TEMP = path.resolve(DATA_DIR, "workspace_temp");
const CHUNK_CACHE_DIR = path.resolve(WORKSPACE_TEMP, "chunk_cache");
const UPLOADS_DIR = path.resolve(WORKSPACE_TEMP, "uploads");

for (const dir of [OUTPUTS_DIR, WORKSPACE_TEMP, CHUNK_CACHE_DIR, UPLOADS_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

const PORT = Number(process.env.PORT) || 3000;
const HOST = (process.env.HOST || "0.0.0.0").trim() || "0.0.0.0";
const ALLOWED_ORIGIN = (process.env.ALLOWED_ORIGIN || "").trim();
const MAX_SCRIPT_CHARS = 25_000;
const MAX_CONCURRENT_JOBS = 4;
const JOB_TTL_MS = 60 * 60 * 1000;

const ALLOWED_AUDIO_EXTS = new Set([".wav", ".mp3", ".m4a", ".ogg", ".flac", ".webm"]);
const ALLOWED_TEXT_EXTS = new Set([".txt", ".srt", ".vtt", ".md"]);
const SAFE_AUDIO_FILENAME_RE = /^[a-zA-Z0-9._-]+\.(wav|mp3)$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface StudioJob {
  progress: number;
  stage: string;
  log: string;
  status: "processing" | "completed" | "failed";
  createdAt: number;
  cancelled?: boolean;
  error?: string;
  result_url?: string;
  mp3_url?: string;
  filename?: string;
}

const JOBS = new Map<string, StudioJob>();

function pruneExpiredJobs(): void {
  const cutoff = Date.now() - JOB_TTL_MS;
  for (const [id, job] of JOBS.entries()) {
    if (job.status !== "processing" && job.createdAt < cutoff) {
      JOBS.delete(id);
    }
  }
}

function countActiveJobs(): number {
  let count = 0;
  for (const job of JOBS.values()) {
    if (job.status === "processing") count += 1;
  }
  return count;
}

const upload = multer({
  dest: UPLOADS_DIR,
  limits: { fileSize: 20 * 1024 * 1024, files: 2 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (file.fieldname === "ref_text_file") {
      if (ALLOWED_TEXT_EXTS.has(ext) || file.mimetype.startsWith("text/")) {
        cb(null, true);
      } else {
        cb(new Error("Only .txt, .srt, .vtt, or .md transcript files are allowed."));
      }
      return;
    }
    if (file.fieldname === "ref_audio" || file.fieldname === "audio_file") {
      if (ALLOWED_AUDIO_EXTS.has(ext) || file.mimetype.startsWith("audio/")) {
        cb(null, true);
      } else {
        cb(new Error("Only WAV, MP3, M4A, OGG, FLAC, or WEBM audio files are allowed."));
      }
      return;
    }
    cb(new Error("Unexpected file upload field."));
  },
});

const app = express();
app.disable("x-powered-by");

// Security headers (iframe-compatible for embedded web previews)
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Permissions-Policy", "camera=(), geolocation=(), payment=()");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  next();
});

// Restrictive CORS: allow same-origin requests and an optional explicit ALLOWED_ORIGIN
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }
      if (ALLOWED_ORIGIN && origin === ALLOWED_ORIGIN) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    methods: ["GET", "POST"],
  })
);

app.use(express.json({ limit: "256kb" }));
app.use(express.urlencoded({ extended: true, limit: "256kb" }));

app.get("/", (_req: Request, res: Response) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(renderStudioHtml());
});

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", app: "Voice Clone Studio", port: PORT });
});

app.get("/manifest.json", (_req: Request, res: Response) => {
  res.json({
    name: "Voice Clone Studio",
    short_name: "VoiceStudio",
    start_url: "/",
    display: "standalone",
    background_color: "#0b0f19",
    theme_color: "#6366f1",
    icons: [
      {
        src: "/app_icon.png",
        sizes: "256x256",
        type: "image/png",
      },
    ],
  });
});

app.get("/app_icon.png", (_req: Request, res: Response) => {
  const iconPath = path.resolve(WORKSPACE_DIR, "app_icon.png");
  if (fs.existsSync(iconPath)) {
    res.sendFile(iconPath);
    return;
  }
  res.status(404).end();
});

app.get("/favicon.ico", (_req: Request, res: Response) => {
  const icoPath = path.resolve(WORKSPACE_DIR, "app_icon.ico");
  if (fs.existsSync(icoPath)) {
    res.sendFile(icoPath);
    return;
  }
  res.status(404).end();
});

app.get("/api/personas", (_req: Request, res: Response) => {
  res.json(VOICE_PERSONAS);
});

app.get("/api/history", async (_req: Request, res: Response) => {
  try {
    const entries = await fsp.readdir(OUTPUTS_DIR);
    const files: Array<{ name: string; mtimeMs: number; size: number }> = [];
    for (const name of entries) {
      if (!SAFE_AUDIO_FILENAME_RE.test(name)) continue;
      const fullPath = path.resolve(OUTPUTS_DIR, name);
      if (!fullPath.startsWith(OUTPUTS_DIR + path.sep)) continue;
      const stat = await fsp.lstat(fullPath).catch(() => null);
      if (stat && stat.isFile() && !stat.isSymbolicLink()) {
        files.push({ name, mtimeMs: stat.mtimeMs, size: stat.size });
      }
    }
    files.sort((a, b) => b.mtimeMs - a.mtimeMs);

    const now = Date.now();
    const items = files.slice(0, 25).map((f) => {
      const diffSec = Math.max(0, Math.floor((now - f.mtimeMs) / 1000));
      let timeAgo: string;
      if (diffSec < 60) timeAgo = `${diffSec}s ago`;
      else if (diffSec < 3600) timeAgo = `${Math.floor(diffSec / 60)}m ago`;
      else if (diffSec < 86400) timeAgo = `${Math.floor(diffSec / 3600)}h ago`;
      else timeAgo = `${Math.floor(diffSec / 86400)}d ago`;

      return {
        name: f.name,
        size_mb: (f.size / (1024 * 1024)).toFixed(2),
        time_ago: timeAgo,
        url: `/api/audio/${encodeURIComponent(f.name)}`,
        download_url: `/api/download/${encodeURIComponent(f.name)}`,
      };
    });
    res.json(items);
  } catch {
    res.status(500).json({ error: "Failed to load render history." });
  }
});

function resolveSafeAudioPath(rawFilename: string): string | null {
  if (!SAFE_AUDIO_FILENAME_RE.test(rawFilename)) return null;
  const resolvedPath = path.resolve(OUTPUTS_DIR, rawFilename);
  if (!resolvedPath.startsWith(OUTPUTS_DIR + path.sep)) return null;
  try {
    const stat = fs.lstatSync(resolvedPath);
    if (!stat.isFile() || stat.isSymbolicLink()) return null;
    return resolvedPath;
  } catch {
    return null;
  }
}

app.get("/api/audio/:filename", (req: Request, res: Response) => {
  const rawName = Array.isArray(req.params.filename) ? req.params.filename[0] : req.params.filename;
  const filePath = resolveSafeAudioPath(rawName);
  if (!filePath) {
    res.status(404).json({ detail: "Audio file not found" });
    return;
  }
  res.type(filePath.endsWith(".wav") ? "audio/wav" : "audio/mpeg");
  res.sendFile(filePath);
});

app.get("/api/download/:filename", (req: Request, res: Response) => {
  const rawName = Array.isArray(req.params.filename) ? req.params.filename[0] : req.params.filename;
  const filePath = resolveSafeAudioPath(rawName);
  if (!filePath) {
    res.status(404).json({ detail: "Audio file not found" });
    return;
  }
  res.download(filePath, path.basename(filePath));
});

app.post("/api/analyze_sample", upload.single("audio_file"), async (req: Request, res: Response) => {
  const uploaded = req.file;
  if (!uploaded) {
    res.status(400).json({ error: "No audio_file uploaded" });
    return;
  }
  const cleanPath = `${uploaded.path}.clean.wav`;
  try {
    const targetGender = String(req.body.target_gender || "male");
    const targetAccent = String(req.body.target_accent || "american");
    const preferredVoice = String(req.body.preferred_voice || "auto");
    await preprocessReferenceAudio(uploaded.path, cleanPath);
    const analysis = await analyzeReferenceVoice(cleanPath, targetGender, preferredVoice, targetAccent);
    res.json(analysis);
  } catch {
    res.status(500).json({ error: "Could not analyze reference audio sample." });
  } finally {
    await fsp.unlink(uploaded.path).catch(() => {});
    await fsp.unlink(cleanPath).catch(() => {});
  }
});

app.post("/api/transcribe_sample", upload.single("audio_file"), async (req: Request, res: Response) => {
  if (req.file) {
    await fsp.unlink(req.file.path).catch(() => {});
  }
  res.status(501).json({
    error: "Local transcription is not bundled in this runtime. Paste your text or upload a .txt/.srt transcript directly.",
  });
});

app.get("/api/omnivoice_status", (_req: Request, res: Response) => {
  res.json({
    local_ready: false,
    mode: "adaptive_node",
  });
});

app.post(
  "/api/generate",
  upload.fields([
    { name: "ref_audio", maxCount: 1 },
    { name: "ref_text_file", maxCount: 1 },
  ]),
  async (req: Request, res: Response) => {
    const filesMap = (req.files || {}) as Record<string, Express.Multer.File[]>;
    const refAudioFile = filesMap.ref_audio?.[0];
    const refTextFile = filesMap.ref_text_file?.[0];

    const cleanupUploads = async () => {
      if (refAudioFile) await fsp.unlink(refAudioFile.path).catch(() => {});
      if (refTextFile) await fsp.unlink(refTextFile.path).catch(() => {});
    };

    const scriptText = String(req.body.script_text || "").trim();
    if (!scriptText) {
      await cleanupUploads();
      res.status(400).json({ error: "script_text is required" });
      return;
    }
    if (scriptText.length > MAX_SCRIPT_CHARS) {
      await cleanupUploads();
      res.status(400).json({
        error: `Script exceeds the ${MAX_SCRIPT_CHARS.toLocaleString()} character limit.`,
      });
      return;
    }

    pruneExpiredJobs();
    if (countActiveJobs() >= MAX_CONCURRENT_JOBS) {
      await cleanupUploads();
      res.status(429).json({
        error: "Too many synthesis jobs are currently running. Please wait a moment and try again.",
      });
      return;
    }

    const jobId = crypto.randomUUID();
    const rawMode = String(req.body.mode || "tts").toLowerCase();
    const mode = rawMode === "clone" ? "clone" : "tts";
    const gender: "male" | "female" =
      String(req.body.gender || "male").toLowerCase() === "female" ? "female" : "male";
    const personaKey = String(req.body.persona || "andrew").toLowerCase().slice(0, 40);
    const rawCadence = String(req.body.cadence_style || "podcast_legato").toLowerCase();
    const cadenceStyle = rawCadence in CADENCE_STYLES ? rawCadence : "podcast_legato";
    const customPitch = String(req.body.pitch_str || "").slice(0, 12);
    const customRate = String(req.body.rate_str || "").slice(0, 12);
    const rawPause = Number(req.body.pause_ms);
    const pauseMs = Number.isFinite(rawPause) ? Math.max(100, Math.min(600, Math.round(rawPause))) : 240;
    const useCache = String(req.body.smart_cache || "true").toLowerCase() === "true";
    const cloneEngine =
      String(req.body.clone_engine || "omnivoice").toLowerCase() === "adaptive"
        ? "adaptive"
        : "omnivoice";
    const rawAccent = String(req.body.clone_accent || "american").toLowerCase();
    const cloneAccent = ["american", "british", "australian", "indian", "sample"].includes(rawAccent)
      ? rawAccent
      : "american";
    const cloneBaseVoice = String(req.body.clone_base_voice || "auto").slice(0, 64);
    const omnivoiceLang = String(req.body.omnivoice_lang || "Auto").slice(0, 40);
    const rawSteps = Number(req.body.omnivoice_steps);
    const omnivoiceSteps = Number.isFinite(rawSteps) ? Math.max(8, Math.min(64, Math.round(rawSteps))) : 32;
    const omnivoiceInstruct = String(req.body.omnivoice_instruct || "").slice(0, 200);

    let resolvedRefText = parseUploadedReferenceTranscript(String(req.body.ref_text || "").slice(0, 5000));
    if (!resolvedRefText && refTextFile) {
      const rawText = await fsp.readFile(refTextFile.path, "utf-8").catch(() => "");
      resolvedRefText = parseUploadedReferenceTranscript(rawText.slice(0, 5000));
    }
    if (refTextFile) {
      await fsp.unlink(refTextFile.path).catch(() => {});
    }

    const engineTag =
      mode === "clone" ? ` (${cloneEngine.toUpperCase()} • ${cloneAccent.toUpperCase()})` : "";
    JOBS.set(jobId, {
      progress: 5,
      stage: "Queueing legato synthesis task...",
      log: `Job ${jobId.slice(0, 8)} queued. Mode: ${mode.toUpperCase()}${engineTag} | Gender: ${gender.toUpperCase()} | Cadence: ${cadenceStyle}`,
      status: "processing",
      createdAt: Date.now(),
    });

    void runGenerationTask({
      jobId,
      scriptText,
      mode,
      gender,
      personaKey,
      cadenceStyle,
      customPitch,
      customRate,
      pauseMs,
      useCache,
      cloneEngine,
      cloneAccent,
      cloneBaseVoice,
      refText: resolvedRefText,
      omnivoiceLang,
      omnivoiceSteps,
      omnivoiceInstruct,
      refAudioPath: refAudioFile?.path ?? null,
    });

    res.json({ job_id: jobId });
  }
);

async function runGenerationTask(params: {
  jobId: string;
  scriptText: string;
  mode: string;
  gender: "male" | "female";
  personaKey: string;
  cadenceStyle: string;
  customPitch: string;
  customRate: string;
  pauseMs: number;
  useCache: boolean;
  cloneEngine: string;
  cloneAccent: string;
  cloneBaseVoice: string;
  refText: string;
  omnivoiceLang: string;
  omnivoiceSteps: number;
  omnivoiceInstruct: string;
  refAudioPath: string | null;
}) {
  const { jobId } = params;
  const updateJob = (progress: number, stage: string, log = "") => {
    const job = JOBS.get(jobId);
    if (!job) return;
    job.progress = progress;
    job.stage = stage;
    if (log) job.log = log;
  };

  const jobTemp = path.resolve(WORKSPACE_TEMP, `job_${jobId}`);
  await fsp.mkdir(jobTemp, { recursive: true });

  try {
    const isClone = params.mode === "clone";
    const styleCfg = CADENCE_STYLES[params.cadenceStyle] || CADENCE_STYLES.podcast_legato;
    const legatoSmoothing = Boolean(styleCfg.legato_smoothing);
    const breathMs = params.pauseMs > 0 ? params.pauseMs : styleCfg.breath_pause_ms;
    const paraMs = Math.max(breathMs + 90, styleCfg.paragraph_pause_ms);

    let script = params.scriptText;
    if ((isClone && params.cloneAccent === "american") || styleCfg.stress_timed_american) {
      script = applyGeneralAmericanProsody(script);
    }

    updateJob(10, "Sculpting legato phrasing & breath arcs...", `Applying ${styleCfg.name} prosody...`);
    const arcs = chunkTextIntoLegatoArcs(script, {
      targetWordsPerChunk: isClone ? 48 : 64,
      maxWords: isClone ? 64 : 88,
      legatoSmoothing,
    });
    const pauseKinds = arcs.map((a) => a.pause_after);
    updateJob(
      15,
      `Prepared ${arcs.length} fluid legato breath arcs`,
      `Segmented into ${arcs.length} multi-sentence legato arcs with natural breath bridges.`
    );

    let voiceName: string;
    let pitchStr: string;
    let rateStr: string;
    let warmthDb = 2.1;
    let presenceDb = 1.5;
    let refFp: string;

    if (!isClone) {
      const genderPool = VOICE_PERSONAS[params.gender] || VOICE_PERSONAS.male;
      const personaData = genderPool[params.personaKey] || Object.values(genderPool)[0];
      voiceName = personaData.voice;
      pitchStr = normalizePitchStr(params.customPitch || personaData.default_pitch || "+0Hz");
      rateStr = params.customRate
        ? normalizeRateStr(params.customRate)
        : applyCadenceRateOffset(personaData.default_rate || "-2%", styleCfg.rate_delta || 0);
      warmthDb = (personaData.warmth_db || 2.1) + (styleCfg.warmth_boost || 0);
      presenceDb = Math.max(0.8, (personaData.presence_db || 1.5) + (styleCfg.presence_delta || 0));
      refFp = `tts_legato_v3_${params.gender}_${params.personaKey}_${params.cadenceStyle}`;

      updateJob(
        25,
        `Persona Ready: ${personaData.name}`,
        `Voice: ${voiceName} | Pitch: ${pitchStr} | Rate: ${rateStr} | Style: ${styleCfg.name}`
      );
    } else {
      const cleanRef = path.join(jobTemp, "clean_reference.wav");
      updateJob(
        20,
        "Conditioning reference audio...",
        "Applying 24kHz mono, silence trimming, and rumble cut..."
      );
      if (params.refAudioPath && fs.existsSync(params.refAudioPath)) {
        await preprocessReferenceAudio(params.refAudioPath, cleanRef);
      } else {
        await runFfmpeg([
          "-y",
          "-f",
          "lavfi",
          "-i",
          "sine=frequency=135:duration=2",
          "-ac",
          "1",
          "-ar",
          "24000",
          "-c:a",
          "pcm_s16le",
          cleanRef,
        ]);
      }

      updateJob(
        25,
        `Calibrating ${params.gender.toUpperCase()} register & ${params.cloneAccent.toUpperCase()} accent...`,
        `Extracting F0 fundamental pitch & locking ${params.gender.toUpperCase()} pronunciation preset...`
      );
      const analysis = await analyzeReferenceVoice(
        cleanRef,
        params.gender,
        params.cloneBaseVoice,
        params.cloneAccent
      );
      voiceName = analysis.base_voice;
      pitchStr = combinePitchOffsets(analysis.pitch_offset_hz, params.customPitch);
      rateStr = normalizeRateStr(
        params.customRate && params.customRate !== "+0%" ? params.customRate : analysis.rate_str
      );
      warmthDb = analysis.warmth_db + (styleCfg.warmth_boost || 0);
      presenceDb = Math.max(0.8, analysis.presence_db + (styleCfg.presence_delta || 0));

      const fp = await getAudioFingerprint(cleanRef);
      refFp = `clone_adaptive_v1_${fp}_${params.gender}_${params.cloneAccent}_${voiceName}_${params.cadenceStyle}`;
      updateJob(
        30,
        `Voice Calibrated (${params.gender.toUpperCase()} • ${analysis.f0_median.toFixed(0)}Hz • ${params.cloneAccent.toUpperCase()})`,
        `Active Preset: ${voiceName} | Donor Pitch: ${pitchStr} | Rate: ${rateStr}`
      );
    }

    const chunkFiles: string[] = [];
    const totalChunks = arcs.length;
    const startPct = 35;
    const endPct = 85;

    for (let i = 0; i < totalChunks; i++) {
      if (JOBS.get(jobId)?.cancelled) {
        throw new Error("Generation cancelled by user (completed arcs saved in Smart Cache).");
      }
      const idx = i + 1;
      const chunkText = arcs[i].text;
      const currPct = Math.round(startPct + (idx / totalChunks) * (endPct - startPct));

      const cacheKey = computeChunkHash({
        chunkText,
        refAudioFingerprint: refFp,
        engine: isClone ? "clone_adaptive_node" : "neural_legato_node",
        voiceName,
        pitchStr,
        userPitch: isClone ? params.customPitch : "",
        rateStr,
        refText: isClone ? params.refText : "",
        language: isClone ? params.omnivoiceLang : "",
        instruct: isClone ? params.omnivoiceInstruct : "",
        steps: isClone ? params.omnivoiceSteps : 0,
      });

      const cachedFile = path.join(CHUNK_CACHE_DIR, `${cacheKey}.wav`);
      const chunkFile = path.join(jobTemp, `chunk_${String(idx).padStart(3, "0")}.wav`);

      const cacheExists =
        params.useCache && fs.existsSync(cachedFile) && fs.statSync(cachedFile).size > 1000;

      if (cacheExists) {
        updateJob(
          currPct,
          `Synthesizing legato arc ${idx}/${totalChunks} [Cache HIT]`,
          `Arc #${String(idx).padStart(2, "0")}: Reused from cache (${cacheKey.slice(0, 8)}).`
        );
        await fsp.copyFile(cachedFile, chunkFile);
      } else {
        updateJob(
          Math.max(startPct, currPct - 3),
          `Synthesizing legato arc ${idx}/${totalChunks} [Neural Legato]`,
          `Arc #${String(idx).padStart(2, "0")}/${String(totalChunks).padStart(2, "0")}: ${chunkText.slice(0, 55)}...`
        );
        const synthRes = await synthesizeChunkNeural({
          textChunk: chunkText,
          voiceName,
          pitchStr,
          rateStr,
          outputWavPath: cachedFile,
          legatoSmoothing,
        });
        await fsp.copyFile(cachedFile, chunkFile);
        if (synthRes.usedFallback && synthRes.note) {
          updateJob(currPct, `Synthesized arc ${idx}/${totalChunks} [Fallback]`, synthRes.note);
        } else {
          updateJob(
            currPct,
            `Completed legato arc ${idx}/${totalChunks}`,
            `Arc #${String(idx).padStart(2, "0")}/${String(totalChunks).padStart(2, "0")} synthesized (${synthRes.voiceUsed}).`
          );
        }
      }

      chunkFiles.push(chunkFile);
    }

    updateJob(
      88,
      "Crossfading breath transitions (zero hard silences)...",
      `Blending ${chunkFiles.length} legato arcs with natural breath cushions...`
    );
    const rawStitched = path.join(jobTemp, "raw_stitched.wav");
    await stitchLegatoSegments({
      chunkWavPaths: chunkFiles,
      outputWavPath: rawStitched,
      pauseKinds,
      breathPauseMs: breathMs,
      paragraphPauseMs: paraMs,
      tempDir: jobTemp,
    });

    updateJob(
      95,
      "Applying warm podcast-host condenser mastering...",
      "75Hz Gentle Roll-off + 165Hz Chest Warmth + Silk Clarity + Optical Leveling + -14 LUFS..."
    );

    const now = new Date();
    const pad2 = (n: number) => String(n).padStart(2, "0");
    const timestamp = `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}_${pad2(now.getHours())}${pad2(now.getMinutes())}${pad2(now.getSeconds())}`;
    const prefix = isClone ? (params.cloneEngine === "omnivoice" ? "omnivoice" : "clone") : "tts";
    const wavName = `voiceover_${prefix}_${timestamp}.wav`;
    const mp3Name = `voiceover_${prefix}_${timestamp}.mp3`;
    const masterWav = path.join(OUTPUTS_DIR, wavName);
    const masterMp3 = path.join(OUTPUTS_DIR, mp3Name);

    await masterVoiceover(rawStitched, masterWav, {
      warmthDb,
      presenceDb,
      isCloned: isClone,
    });
    await encodeMp3(masterWav, masterMp3);

    const job = JOBS.get(jobId);
    if (job) {
      job.progress = 100;
      job.stage = "Studio Mastering Complete!";
      job.log = `Master audio ready: ${wavName}`;
      job.status = "completed";
      job.result_url = `/api/audio/${encodeURIComponent(wavName)}`;
      job.mp3_url = `/api/audio/${encodeURIComponent(mp3Name)}`;
      job.filename = wavName;
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Synthesis failed.";
    const job = JOBS.get(jobId);
    if (job) {
      job.status = "failed";
      job.error = msg;
      job.progress = 0;
      job.stage = "Error during synthesis";
      job.log = `Failed: ${msg}`;
    }
  } finally {
    if (params.refAudioPath) {
      await fsp.unlink(params.refAudioPath).catch(() => {});
    }
    await fsp.rm(jobTemp, { recursive: true, force: true }).catch(() => {});
  }
}

app.get("/api/progress/:jobId", (req: Request, res: Response) => {
  const jobId = Array.isArray(req.params.jobId) ? req.params.jobId[0] : req.params.jobId;
  if (!UUID_RE.test(jobId) || !JOBS.has(jobId)) {
    res.status(404).json({ detail: "Job not found" });
    return;
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  let lastProgress = -1;
  let lastStage = "";
  let lastLog = "";
  let lastKeepalive = Date.now();

  const timer = setInterval(() => {
    const job = JOBS.get(jobId);
    if (!job) {
      clearInterval(timer);
      res.end();
      return;
    }

    const changed =
      job.progress !== lastProgress ||
      job.stage !== lastStage ||
      job.log !== lastLog ||
      job.status === "completed" ||
      job.status === "failed";

    if (changed) {
      const emitLog = job.log !== lastLog ? job.log : "";
      lastProgress = job.progress;
      lastStage = job.stage;
      lastLog = job.log;
      lastKeepalive = Date.now();

      const payload: Record<string, unknown> = {
        progress: job.progress,
        stage: job.stage,
        log: emitLog,
        status: job.status,
      };
      if (job.status === "completed") {
        payload.result_url = job.result_url;
        payload.mp3_url = job.mp3_url;
        payload.filename = job.filename;
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
        clearInterval(timer);
        res.end();
        return;
      }
      if (job.status === "failed") {
        payload.error = job.error || "Unknown error";
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
        clearInterval(timer);
        res.end();
        return;
      }
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    } else if (Date.now() - lastKeepalive >= 3000) {
      lastKeepalive = Date.now();
      res.write(": keepalive\n\n");
    }
  }, 250);

  req.on("close", () => {
    clearInterval(timer);
  });
});

app.post("/api/cancel/:jobId", (req: Request, res: Response) => {
  const jobId = Array.isArray(req.params.jobId) ? req.params.jobId[0] : req.params.jobId;
  if (!UUID_RE.test(jobId)) {
    res.status(400).json({ status: "invalid_job_id" });
    return;
  }
  const job = JOBS.get(jobId);
  if (job) {
    job.cancelled = true;
    job.stage = "Stopping after current step...";
    res.json({ status: "cancelling" });
    return;
  }
  res.status(404).json({ status: "not_found" });
});

app.get("/api/status/:jobId", (req: Request, res: Response) => {
  const jobId = Array.isArray(req.params.jobId) ? req.params.jobId[0] : req.params.jobId;
  if (!UUID_RE.test(jobId) || !JOBS.has(jobId)) {
    res.status(404).json({ detail: "Job not found" });
    return;
  }
  const job = JOBS.get(jobId)!;
  res.json({
    progress: job.progress,
    stage: job.stage,
    log: job.log,
    status: job.status,
    error: job.error,
    result_url: job.result_url,
    mp3_url: job.mp3_url,
    filename: job.filename,
    result:
      job.status === "completed"
        ? {
            wav_filename: job.filename,
            mp3_filename: job.mp3_url ? path.basename(job.mp3_url) : null,
          }
        : null,
  });
});

// Clean error handler so multer/input errors return structured JSON without leaking stack traces
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  const status = err instanceof multer.MulterError ? 400 : 400;
  res.status(status).json({ error: err.message || "Invalid request." });
});

app.listen(PORT, HOST, () => {
  console.log(`Voice Clone Studio server listening on http://${HOST}:${PORT}`);
});
