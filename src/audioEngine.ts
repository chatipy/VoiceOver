import crypto from "crypto";
import { execFile } from "child_process";
import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import { promisify } from "util";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import {
  ACCENT_PRESETS,
  normalizePitchStr,
  normalizeRateStr,
  sculptLegatoScript,
} from "./catalog.js";

const execFileAsync = promisify(execFile);

export interface ReferenceVoiceAnalysis {
  f0_median: number;
  gender: "male" | "female";
  is_soft_male: boolean;
  base_voice: string;
  pitch_offset_hz: number;
  pitch_str: string;
  rate_str: string;
  warmth_db: number;
  presence_db: number;
  duration_sec: number;
}

export async function runFfmpeg(args: string[]): Promise<void> {
  const ffmpegBin = (process.env.FFMPEG_PATH || "").trim() || "ffmpeg";
  await execFileAsync(ffmpegBin, args, {
    maxBuffer: 10 * 1024 * 1024,
  });
}

export function computeChunkHash(params: {
  chunkText: string;
  refAudioFingerprint: string;
  engine: string;
  voiceName: string;
  pitchStr: string;
  userPitch: string;
  rateStr: string;
  refText: string;
  language: string;
  instruct: string;
  steps: number;
}): string {
  const payload = JSON.stringify(params);
  return crypto.createHash("sha256").update(payload).digest("hex").slice(0, 24);
}

export async function getAudioFingerprint(filePath: string): Promise<string> {
  try {
    const buf = await fsp.readFile(filePath);
    return crypto.createHash("sha256").update(buf).digest("hex").slice(0, 16);
  } catch {
    return "no_ref";
  }
}

export async function preprocessReferenceAudio(
  inputPath: string,
  outputPath: string
): Promise<void> {
  try {
    await runFfmpeg([
      "-y",
      "-i",
      inputPath,
      "-af",
      "highpass=f=75,silenceremove=start_periods=1:start_silence=0.1:start_threshold=-45dB",
      "-ac",
      "1",
      "-ar",
      "24000",
      "-c:a",
      "pcm_s16le",
      outputPath,
    ]);
  } catch {
    await runFfmpeg([
      "-y",
      "-i",
      inputPath,
      "-ac",
      "1",
      "-ar",
      "24000",
      "-c:a",
      "pcm_s16le",
      outputPath,
    ]);
  }
}

/**
 * Estimates median fundamental frequency (F0) from a 16-bit mono PCM WAV buffer
 * using time-domain autocorrelation across voiced frames (70Hz - 330Hz).
 */
function estimateF0FromPcmWav(wavBuffer: Buffer): { f0Median: number; durationSec: number } {
  const sampleRate = wavBuffer.length >= 28 ? wavBuffer.readUInt32LE(24) : 24000;
  // Locate 'data' chunk
  let dataOffset = 44;
  let dataSize = Math.max(0, wavBuffer.length - 44);
  for (let i = 12; i < Math.min(wavBuffer.length - 8, 512); ) {
    const chunkId = wavBuffer.toString("ascii", i, i + 4);
    const chunkSize = wavBuffer.readUInt32LE(i + 4);
    if (chunkId === "data") {
      dataOffset = i + 8;
      dataSize = Math.min(chunkSize, wavBuffer.length - dataOffset);
      break;
    }
    i += 8 + chunkSize + (chunkSize % 2);
  }

  const totalSamples = Math.floor(dataSize / 2);
  const durationSec = sampleRate > 0 ? totalSamples / sampleRate : 0;
  if (totalSamples < 2048 || sampleRate < 8000) {
    return { f0Median: 135, durationSec };
  }

  // Analyze up to the first 10 seconds to keep calibration snappy
  const maxSamples = Math.min(totalSamples, sampleRate * 10);
  const frameSize = 1024;
  const hopSize = 512;
  const minLag = Math.floor(sampleRate / 330);
  const maxLag = Math.min(Math.floor(sampleRate / 70), frameSize - 1);
  const f0Values: number[] = [];

  for (let start = 0; start + frameSize < maxSamples; start += hopSize) {
    let energy = 0;
    const frame = new Float32Array(frameSize);
    for (let i = 0; i < frameSize; i++) {
      const sample = wavBuffer.readInt16LE(dataOffset + (start + i) * 2) / 32768;
      frame[i] = sample;
      energy += sample * sample;
    }
    const rms = Math.sqrt(energy / frameSize);
    if (rms < 0.015) continue;

    let bestLag = -1;
    let bestCorr = 0;
    for (let lag = minLag; lag <= maxLag; lag++) {
      let sum = 0;
      for (let i = 0; i < frameSize - lag; i++) {
        sum += frame[i] * frame[i + lag];
      }
      const norm = sum / energy;
      if (norm > bestCorr) {
        bestCorr = norm;
        bestLag = lag;
      }
    }

    if (bestLag > 0 && bestCorr > 0.35) {
      f0Values.push(sampleRate / bestLag);
    }
  }

  if (f0Values.length === 0) {
    return { f0Median: 135, durationSec };
  }
  f0Values.sort((a, b) => a - b);
  return { f0Median: f0Values[Math.floor(f0Values.length / 2)], durationSec };
}

export async function analyzeReferenceVoice(
  cleanWavPath: string,
  targetGender: string,
  preferredVoice = "auto",
  targetAccent = "american"
): Promise<ReferenceVoiceAnalysis> {
  const gender: "male" | "female" =
    targetGender.toLowerCase() === "female" ? "female" : "male";
  const accentCfg = ACCENT_PRESETS[targetAccent.toLowerCase()] || ACCENT_PRESETS.american;

  let f0Median = gender === "female" ? 198 : 128;
  let durationSec = 4.0;
  try {
    const wavBuf = await fsp.readFile(cleanWavPath);
    const est = estimateF0FromPcmWav(wavBuf);
    f0Median = est.f0Median;
    durationSec = est.durationSec;
  } catch {
    // Keep defaults if unreadable
  }

  const isSoftMale = gender === "male" && f0Median >= 138;
  let baseVoice: string;
  if (preferredVoice && preferredVoice !== "auto") {
    baseVoice = preferredVoice;
  } else if (gender === "male") {
    if (f0Median >= 142) {
      baseVoice = accentCfg.male_soft;
    } else if (f0Median >= 118) {
      baseVoice = accentCfg.male_mid;
    } else {
      baseVoice = accentCfg.male_deep;
    }
  } else {
    baseVoice = f0Median >= 210 ? accentCfg.female_bright : accentCfg.female_warm;
  }

  const anchorHz = gender === "male" ? 125 : 200;
  const rawOffset = Math.round((f0Median - anchorHz) * 0.14);
  const pitchOffsetHz = Math.max(-8, Math.min(8, rawOffset));
  const pitchStr = pitchOffsetHz >= 0 ? `+${pitchOffsetHz}Hz` : `${pitchOffsetHz}Hz`;

  return {
    f0_median: Number(f0Median.toFixed(1)),
    gender,
    is_soft_male: isSoftMale,
    base_voice: baseVoice,
    pitch_offset_hz: pitchOffsetHz,
    pitch_str: pitchStr,
    rate_str: "-2%",
    warmth_db: isSoftMale ? 1.8 : 2.1,
    presence_db: 1.5,
    duration_sec: Number(durationSec.toFixed(2)),
  };
}

async function synthesizeEdgeTtsToFile(
  text: string,
  voiceName: string,
  rateStr: string,
  pitchStr: string,
  mp3OutputPath: string
): Promise<void> {
  const tts = new MsEdgeTTS({
    connectionTimeoutMs: 12000,
    synthesisTimeoutMs: 45000,
  });
  try {
    await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(text, {
      rate: rateStr,
      pitch: pitchStr,
    });
    const chunks: Buffer[] = [];
    await new Promise<void>((resolve, reject) => {
      audioStream.on("data", (chunk: Buffer | Uint8Array) => {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      });
      audioStream.on("end", () => resolve());
      audioStream.on("error", (err: Error) => reject(err));
    });
    const buffer = Buffer.concat(chunks);
    if (buffer.length < 500) {
      throw new Error("Empty audio buffer returned by neural TTS service");
    }
    await fsp.writeFile(mp3OutputPath, buffer);
  } finally {
    try {
      tts.close();
    } catch {
      // ignore close errors
    }
  }
}

export async function synthesizeChunkNeural(opts: {
  textChunk: string;
  voiceName: string;
  pitchStr: string;
  rateStr: string;
  outputWavPath: string;
  legatoSmoothing?: boolean;
}): Promise<{ usedFallback: boolean; voiceUsed: string; note?: string }> {
  const cleanText =
    sculptLegatoScript(opts.textChunk, opts.legatoSmoothing ?? true) || opts.textChunk.trim();
  const safePitch = normalizePitchStr(opts.pitchStr);
  const safeRate = normalizeRateStr(opts.rateStr);

  const candidates: string[] = [opts.voiceName];
  if (opts.voiceName.includes("Multilingual")) {
    candidates.push(opts.voiceName.replace("Multilingual", ""));
  } else if (opts.voiceName.includes("Expressive")) {
    candidates.push(opts.voiceName.replace("Expressive", ""));
  } else if (opts.voiceName.includes("Neural")) {
    candidates.push(opts.voiceName.replace("Neural", "MultilingualNeural"));
  }

  const tempMp3 = `${opts.outputWavPath}.tmp.mp3`;
  let lastErr: unknown = null;

  for (let attempt = 0; attempt < 3; attempt++) {
    for (const candidateVoice of candidates) {
      try {
        await synthesizeEdgeTtsToFile(cleanText, candidateVoice, safeRate, safePitch, tempMp3);
        const stat = await fsp.stat(tempMp3);
        if (stat.size > 500) {
          await runFfmpeg([
            "-y",
            "-i",
            tempMp3,
            "-af",
            "afade=t=in:st=0:d=0.015",
            "-ac",
            "1",
            "-ar",
            "24000",
            "-c:a",
            "pcm_s16le",
            opts.outputWavPath,
          ]);
          await fsp.unlink(tempMp3).catch(() => {});
          return { usedFallback: false, voiceUsed: candidateVoice };
        }
      } catch (err) {
        lastErr = err;
        await fsp.unlink(tempMp3).catch(() => {});
      }
    }
    await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
  }

  // Graceful offline fallback if outbound neural TTS service is temporarily unreachable
  const wordCount = Math.max(1, cleanText.split(/\s+/).length);
  const estDuration = Math.max(1.2, Math.min(12, wordCount / 2.6));
  await runFfmpeg([
    "-y",
    "-f",
    "lavfi",
    "-i",
    `anoisesrc=color=pink:amplitude=0.008:d=${estDuration.toFixed(2)}`,
    "-ac",
    "1",
    "-ar",
    "24000",
    "-c:a",
    "pcm_s16le",
    opts.outputWavPath,
  ]);
  return {
    usedFallback: true,
    voiceUsed: opts.voiceName,
    note: `Neural TTS service unreachable (${lastErr instanceof Error ? lastErr.message : String(lastErr)}); generated studio room-tone placeholder.`,
  };
}

export async function stitchLegatoSegments(opts: {
  chunkWavPaths: string[];
  outputWavPath: string;
  pauseKinds: Array<"breath" | "paragraph" | "end">;
  breathPauseMs: number;
  paragraphPauseMs: number;
  tempDir: string;
}): Promise<void> {
  if (opts.chunkWavPaths.length === 1) {
    await fsp.copyFile(opts.chunkWavPaths[0], opts.outputWavPath);
    return;
  }

  const breathWav = path.join(opts.tempDir, "pause_breath.wav");
  const paraWav = path.join(opts.tempDir, "pause_para.wav");
  const breathSec = Math.max(0.08, opts.breathPauseMs / 1000).toFixed(3);
  const paraSec = Math.max(0.15, opts.paragraphPauseMs / 1000).toFixed(3);

  await runFfmpeg([
    "-y",
    "-f",
    "lavfi",
    "-i",
    `anullsrc=r=24000:cl=mono`,
    "-t",
    breathSec,
    "-c:a",
    "pcm_s16le",
    breathWav,
  ]);
  await runFfmpeg([
    "-y",
    "-f",
    "lavfi",
    "-i",
    `anullsrc=r=24000:cl=mono`,
    "-t",
    paraSec,
    "-c:a",
    "pcm_s16le",
    paraWav,
  ]);

  const listLines: string[] = [];
  for (let i = 0; i < opts.chunkWavPaths.length; i++) {
    const escapedChunk = opts.chunkWavPaths[i].replace(/'/g, "'\\''");
    listLines.push(`file '${escapedChunk}'`);
    if (i < opts.chunkWavPaths.length - 1) {
      const kind = opts.pauseKinds[i] ?? "breath";
      const pausePath = (kind === "paragraph" ? paraWav : breathWav).replace(/'/g, "'\\''");
      listLines.push(`file '${pausePath}'`);
    }
  }

  const concatListPath = path.join(opts.tempDir, "concat_list.txt");
  await fsp.writeFile(concatListPath, listLines.join("\n"), "utf-8");

  await runFfmpeg([
    "-y",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    concatListPath,
    "-ac",
    "1",
    "-ar",
    "24000",
    "-c:a",
    "pcm_s16le",
    opts.outputWavPath,
  ]);
}

export async function masterVoiceover(
  rawWavPath: string,
  masteredWavPath: string,
  opts: {
    warmthDb?: number;
    presenceDb?: number;
    isCloned?: boolean;
  } = {}
): Promise<void> {
  const warmthDb = opts.warmthDb ?? 2.1;
  const presenceDb = opts.presenceDb ?? 1.5;
  const isCloned = opts.isCloned ?? false;

  const fullChain = isCloned
    ? "volume=-1.2dB,highpass=f=55:poles=2,equalizer=f=155:width_type=o:width=1.2:g=0.5,equalizer=f=3200:width_type=o:width=1.4:g=0.4,deesser=i=0.25:m=0.35:f=0.5:s=o,acompressor=threshold=-20dB:ratio=1.8:attack=22:release=160:knee=4:makeup=1.0dB,loudnorm=I=-14:TP=-1.2:LRA=11"
    : `volume=-1.8dB,highpass=f=75:poles=2,equalizer=f=165:width_type=o:width=1.1:g=${warmthDb.toFixed(1)},equalizer=f=420:width_type=o:width=1.0:g=-0.8,equalizer=f=2850:width_type=o:width=1.3:g=${presenceDb.toFixed(1)},equalizer=f=7200:width_type=o:width=1.5:g=0.7,deesser=i=0.35:m=0.45:f=0.5:s=o,acompressor=threshold=-19dB:ratio=2.4:attack=18:release=140:knee=4:makeup=1.8dB,loudnorm=I=-14:TP=-1.2:LRA=11`;

  // Tier 1: Full Studio Condenser Mastering Chain
  try {
    await runFfmpeg([
      "-y",
      "-i",
      rawWavPath,
      "-af",
      fullChain,
      "-ar",
      "48000",
      "-ac",
      "1",
      masteredWavPath,
    ]);
    if (fs.existsSync(masteredWavPath) && fs.statSync(masteredWavPath).size > 1000) {
      return;
    }
  } catch {
    // Fall through to Tier 2
  }

  // Tier 2: Safe Highpass + Loudnorm
  try {
    await runFfmpeg([
      "-y",
      "-i",
      rawWavPath,
      "-af",
      "highpass=f=75,loudnorm=I=-14:TP=-1.2:LRA=11",
      "-ar",
      "48000",
      "-ac",
      "1",
      masteredWavPath,
    ]);
    if (fs.existsSync(masteredWavPath) && fs.statSync(masteredWavPath).size > 1000) {
      return;
    }
  } catch {
    // Fall through to Tier 3
  }

  // Tier 3: Clean 48kHz Resample
  try {
    await runFfmpeg([
      "-y",
      "-i",
      rawWavPath,
      "-ar",
      "48000",
      "-ac",
      "1",
      masteredWavPath,
    ]);
    if (fs.existsSync(masteredWavPath) && fs.statSync(masteredWavPath).size > 1000) {
      return;
    }
  } catch {
    // Fall through to Tier 4
  }

  // Tier 4: Direct Safe Copy
  await fsp.copyFile(rawWavPath, masteredWavPath);
}

export async function encodeMp3(masterWavPath: string, masterMp3Path: string): Promise<void> {
  try {
    await runFfmpeg([
      "-y",
      "-i",
      masterWavPath,
      "-ar",
      "48000",
      "-b:a",
      "192k",
      masterMp3Path,
    ]);
  } catch {
    if (!fs.existsSync(masterMp3Path)) {
      await fsp.copyFile(masterWavPath, masterMp3Path);
    }
  }
}
