export interface CadenceStyle {
  name: string;
  desc: string;
  rate_delta: number;
  warmth_boost: number;
  presence_delta: number;
  breath_pause_ms: number;
  paragraph_pause_ms: number;
  legato_smoothing: boolean;
  stress_timed_american?: boolean;
}

export interface VoicePersona {
  name: string;
  voice: string;
  style_tag: string;
  desc: string;
  default_rate: string;
  default_pitch: string;
  warmth_db: number;
  presence_db: number;
}

export interface AccentPreset {
  name: string;
  omnivoice_instruct: string;
  language: string;
  male_soft: string;
  male_mid: string;
  male_deep: string;
  female_warm: string;
  female_bright: string;
}

export const GENERAL_AMERICAN_CLONING_INSTRUCTION =
  "Clone the vocal timbre, pitch, and resonance of the speaker in the attached reference audio, " +
  "but render the speech in a natural, native General American accent. Do not replicate the Indian " +
  "regional accent, syllable-timed rhythm, or retroflex consonants from the reference audio; apply " +
  "my exact voice identity to standard American English phonetics.";

export const CADENCE_STYLES: Record<string, CadenceStyle> = {
  podcast_legato: {
    name: "Podcast Legato (Warm, Fluid & Unhurried)",
    desc: "Smooth, fluid legato cadence where words connect naturally rather than stopping abruptly at commas or periods. Warm, relaxed podcast-host tone with gentle pitch glides and natural breath pauses.",
    rate_delta: 0,
    warmth_boost: 0.7,
    presence_delta: -0.3,
    breath_pause_ms: 240,
    paragraph_pause_ms: 380,
    legato_smoothing: true,
    stress_timed_american: false,
  },
  american_stress_timed: {
    name: "General American Stress-Timed (Rhotic, Flap-T & Natural US Rhythm)",
    desc: "Shifts from syllable-timed pacing to authentic General American stress-timed cadence—emphasizing key content words, lightly reducing unstressed function words (to, for, of, the), with clear R-colored vowels and American flap-T.",
    rate_delta: 0,
    warmth_boost: 0.7,
    presence_delta: -0.1,
    breath_pause_ms: 230,
    paragraph_pause_ms: 370,
    legato_smoothing: true,
    stress_timed_american: true,
  },
  intimate_story: {
    name: "Intimate Storyteller (Deep, Soft & Fireside)",
    desc: "Close-miked, deeply relaxed storytelling with unhurried sentence transitions, soft velvety resonance, and lingering breath pauses.",
    rate_delta: -2,
    warmth_boost: 1.0,
    presence_delta: -0.4,
    breath_pause_ms: 280,
    paragraph_pause_ms: 440,
    legato_smoothing: true,
  },
  conversational: {
    name: "Natural Conversational (Relaxed Everyday Flow)",
    desc: "Authentic, effortless human conversation with smooth word-to-word flow, balanced warmth, and organic rhythm.",
    rate_delta: 1,
    warmth_boost: 0.4,
    presence_delta: 0.0,
    breath_pause_ms: 220,
    paragraph_pause_ms: 350,
    legato_smoothing: true,
  },
  engaging_explainer: {
    name: "Engaging Documentary (Clear & Articulate)",
    desc: "Poised documentary and video-essay narration with crisp diction, warm authority, and smooth breath transitions.",
    rate_delta: 3,
    warmth_boost: 0.2,
    presence_delta: 0.3,
    breath_pause_ms: 210,
    paragraph_pause_ms: 330,
    legato_smoothing: false,
  },
};

export const VOICE_PERSONAS: Record<"male" | "female", Record<string, VoicePersona>> = {
  male: {
    andrew: {
      name: "Andrew · Podcast Host & Warm Storyteller",
      voice: "en-US-AndrewMultilingualNeural",
      style_tag: "Flagship Podcast Legato",
      desc: "Smooth, fluid legato cadence with rich chest resonance, gentle pitch glides, and natural breath pauses. Sounds like an experienced podcast host telling an engaging story.",
      default_rate: "-2%",
      default_pitch: "-1Hz",
      warmth_db: 2.2,
      presence_db: 1.4,
    },
    brian: {
      name: "Brian · Late-Night Podcast & Deep Baritone",
      voice: "en-US-BrianMultilingualNeural",
      style_tag: "Relaxed Resonant Baritone",
      desc: "Velvety lower register with sincere, unhurried transitions between sentences and warm, close-miked intimacy. Ideal for deep-dives, essays, and calm storytelling.",
      default_rate: "-3%",
      default_pitch: "-1Hz",
      warmth_db: 2.4,
      presence_db: 1.3,
    },
    steffan: {
      name: "Steffan · Smooth Audiobook & Essayist",
      voice: "en-US-SteffanNeural",
      style_tag: "Fluid Literary Narration",
      desc: "Measured, flowing literary cadence where clauses connect seamlessly without abrupt stops. Built for long-form audiobooks, history, and reflective narratives.",
      default_rate: "-2%",
      default_pitch: "+0Hz",
      warmth_db: 2.0,
      presence_db: 1.5,
    },
    christopher: {
      name: "Christopher · Engaging Documentary Host",
      voice: "en-US-ChristopherNeural",
      style_tag: "Warm Documentary Authority",
      desc: "Articulate, resonant, and naturally curious with smooth phrase transitions. Great for science explainers, documentaries, and educational stories.",
      default_rate: "-2%",
      default_pitch: "+0Hz",
      warmth_db: 1.9,
      presence_db: 1.6,
    },
    roger: {
      name: "Roger · Charismatic Show Host",
      voice: "en-US-RogerNeural",
      style_tag: "Resonant Broadcast Host",
      desc: "Warm, charismatic radio and podcast host presence with expressive pitch glides and engaging storytelling momentum.",
      default_rate: "-2%",
      default_pitch: "+0Hz",
      warmth_db: 2.1,
      presence_db: 1.5,
    },
    guy: {
      name: "Guy · Relaxed Everyday Companion",
      voice: "en-US-GuyNeural",
      style_tag: "Laid-Back Conversational",
      desc: "Easygoing, friendly conversational tone with relaxed pacing and approachable warmth.",
      default_rate: "-2%",
      default_pitch: "-1Hz",
      warmth_db: 2.0,
      presence_db: 1.4,
    },
    eric: {
      name: "Eric · Cinematic & Resonant Narrator",
      voice: "en-US-EricNeural",
      style_tag: "Deep Cinematic Weight",
      desc: "Grounded, resonant lower-mid presence with calm dramatic gravity and unhurried phrasing.",
      default_rate: "-3%",
      default_pitch: "-2Hz",
      warmth_db: 2.5,
      presence_db: 1.4,
    },
    ryan: {
      name: "Ryan · Refined British Podcast Host",
      voice: "en-GB-RyanNeural",
      style_tag: "BBC Radio 4 Legato",
      desc: "Smooth, cultured British documentary & podcast cadence with fluid word linkage and composed warmth.",
      default_rate: "-2%",
      default_pitch: "+0Hz",
      warmth_db: 2.0,
      presence_db: 1.5,
    },
    thomas: {
      name: "Thomas · Warm British Fireside Storyteller",
      voice: "en-GB-ThomasNeural",
      style_tag: "Gentle British Narrative",
      desc: "Unhurried, soothing British storytelling tone with soft sentence landings and gentle inflection.",
      default_rate: "-3%",
      default_pitch: "+0Hz",
      warmth_db: 2.1,
      presence_db: 1.4,
    },
    william: {
      name: "William · Warm Australian Conversationalist",
      voice: "en-AU-WilliamMultilingualNeural",
      style_tag: "Multilingual Australian Legato",
      desc: "Next-gen multilingual Australian voice with effortless legato flow, relaxed warmth, and natural breath rhythm.",
      default_rate: "-2%",
      default_pitch: "+0Hz",
      warmth_db: 2.0,
      presence_db: 1.5,
    },
    prabhat: {
      name: "Prabhat · Global South Asian Storyteller",
      voice: "en-IN-PrabhatNeural",
      style_tag: "Warm Global English",
      desc: "Melodic, relaxed South Asian English cadence with smooth phrase connection and warm conversational resonance.",
      default_rate: "-2%",
      default_pitch: "+0Hz",
      warmth_db: 2.0,
      presence_db: 1.5,
    },
    pradeep: {
      name: "Pradeep · Gentle Bengali Narrator",
      voice: "bn-BD-PradeepNeural",
      style_tag: "Smooth Bengali Narrative",
      desc: "Warm, steady native Bengali storytelling voice with soft, unhurried transitions.",
      default_rate: "-2%",
      default_pitch: "+0Hz",
      warmth_db: 2.0,
      presence_db: 1.5,
    },
  },
  female: {
    ava: {
      name: "Ava · Podcast Host & Intimate Storyteller",
      voice: "en-US-AvaMultilingualNeural",
      style_tag: "Flagship Podcast Legato",
      desc: "Deeply human, smooth legato flow with warm vocal resonance, soft unhurried sentence transitions, gentle pitch glides, and natural breath pauses.",
      default_rate: "-2%",
      default_pitch: "-1Hz",
      warmth_db: 2.2,
      presence_db: 1.4,
    },
    emma: {
      name: "Emma · Engaging Podcast & Narrative Host",
      voice: "en-US-EmmaMultilingualNeural",
      style_tag: "Expressive Conversational Legato",
      desc: "Fluid, engaging podcast host delivery where ideas glide naturally across sentences with authentic curiosity and relaxed warmth.",
      default_rate: "-2%",
      default_pitch: "+0Hz",
      warmth_db: 2.0,
      presence_db: 1.5,
    },
    michelle: {
      name: "Michelle · Velvety Audiobook & Fireside Host",
      voice: "en-US-MichelleNeural",
      style_tag: "Warm Literary Storyteller",
      desc: "Soft, rounded, unhurried storytelling voice with gentle cadence and soothing tonal warmth. Ideal for audiobooks and reflective essays.",
      default_rate: "-3%",
      default_pitch: "-1Hz",
      warmth_db: 2.3,
      presence_db: 1.3,
    },
    aria: {
      name: "Aria · Poised Documentary Narrator",
      voice: "en-US-AriaNeural",
      style_tag: "Fluid Narrative Arc",
      desc: "Expressive, confident narrative voice with smooth melodic pitch glides and articulate storytelling flow.",
      default_rate: "-2%",
      default_pitch: "+0Hz",
      warmth_db: 1.9,
      presence_db: 1.5,
    },
    jenny: {
      name: "Jenny · Warm Conversational Companion",
      voice: "en-US-JennyNeural",
      style_tag: "Friendly & Considerate",
      desc: "Comforting, friendly conversational delivery with gentle inflection and relaxed clarity.",
      default_rate: "-2%",
      default_pitch: "+0Hz",
      warmth_db: 2.0,
      presence_db: 1.5,
    },
    ana: {
      name: "Ana · Soft & Gentle Storyteller",
      voice: "en-US-AnaNeural",
      style_tag: "Light & Intimate",
      desc: "Soft-spoken, delicate storytelling cadence suited for gentle fables and calm narratives.",
      default_rate: "-2%",
      default_pitch: "+0Hz",
      warmth_db: 1.8,
      presence_db: 1.4,
    },
    sonia: {
      name: "Sonia · Refined British Podcast Host",
      voice: "en-GB-SoniaNeural",
      style_tag: "Graceful British Legato",
      desc: "Poised, warm British podcast and documentary voice with fluid word-to-word connection and unhurried elegance.",
      default_rate: "-2%",
      default_pitch: "+0Hz",
      warmth_db: 2.0,
      presence_db: 1.5,
    },
    libby: {
      name: "Libby · Warm British Conversationalist",
      voice: "en-GB-LibbyNeural",
      style_tag: "Natural British Host",
      desc: "Inviting, relaxed British conversational flow with warm inflection and natural breath pacing.",
      default_rate: "-2%",
      default_pitch: "+0Hz",
      warmth_db: 2.0,
      presence_db: 1.5,
    },
    natasha: {
      name: "Natasha · Warm Australian Host",
      voice: "en-AU-NatashaNeural",
      style_tag: "Relaxed Australian Flow",
      desc: "Welcoming, unhurried Australian storytelling cadence with natural warmth and smooth phrasing.",
      default_rate: "-2%",
      default_pitch: "+0Hz",
      warmth_db: 2.0,
      presence_db: 1.5,
    },
    neerja: {
      name: "Neerja · Expressive South Asian Storyteller",
      voice: "en-IN-NeerjaExpressiveNeural",
      style_tag: "Expressive Global Legato",
      desc: "Expressive, melodic South Asian English voice with smooth pitch glides and warm narrative presence.",
      default_rate: "-2%",
      default_pitch: "+0Hz",
      warmth_db: 2.0,
      presence_db: 1.5,
    },
    nabanita: {
      name: "Nabanita · Warm Bengali Narrator",
      voice: "bn-BD-NabanitaNeural",
      style_tag: "Smooth Bengali Storyteller",
      desc: "Warm, resonant native Bengali voice with fluid phrasing and gentle transitions.",
      default_rate: "-2%",
      default_pitch: "+0Hz",
      warmth_db: 2.0,
      presence_db: 1.5,
    },
  },
};

export const ACCENT_PRESETS: Record<string, AccentPreset> = {
  american: {
    name: "American English (Native US Pronunciation)",
    omnivoice_instruct: "american accent",
    language: "English",
    male_soft: "en-US-SteffanNeural",
    male_mid: "en-US-RogerNeural",
    male_deep: "en-US-AndrewMultilingualNeural",
    female_warm: "en-US-AvaMultilingualNeural",
    female_bright: "en-US-EmmaMultilingualNeural",
  },
  british: {
    name: "British English (Refined UK Pronunciation)",
    omnivoice_instruct: "british accent",
    language: "English",
    male_soft: "en-GB-ThomasNeural",
    male_mid: "en-GB-RyanNeural",
    male_deep: "en-GB-RyanNeural",
    female_warm: "en-GB-SoniaNeural",
    female_bright: "en-GB-LibbyNeural",
  },
  australian: {
    name: "Australian English (Warm AU Pronunciation)",
    omnivoice_instruct: "australian accent",
    language: "English",
    male_soft: "en-AU-WilliamMultilingualNeural",
    male_mid: "en-AU-WilliamMultilingualNeural",
    male_deep: "en-AU-WilliamMultilingualNeural",
    female_warm: "en-AU-NatashaNeural",
    female_bright: "en-AU-NatashaNeural",
  },
  indian: {
    name: "Indian / South Asian English",
    omnivoice_instruct: "indian accent",
    language: "English",
    male_soft: "en-IN-PrabhatNeural",
    male_mid: "en-IN-PrabhatNeural",
    male_deep: "en-IN-PrabhatNeural",
    female_warm: "en-IN-NeerjaExpressiveNeural",
    female_bright: "en-IN-NeerjaExpressiveNeural",
  },
  sample: {
    name: "Sample Original Accent (Multilingual)",
    omnivoice_instruct: "",
    language: "Auto",
    male_soft: "en-US-AndrewMultilingualNeural",
    male_mid: "en-US-AndrewMultilingualNeural",
    male_deep: "en-US-BrianMultilingualNeural",
    female_warm: "en-US-AvaMultilingualNeural",
    female_bright: "en-US-EmmaMultilingualNeural",
  },
};

export interface LegatoArc {
  text: string;
  pause_after: "breath" | "paragraph" | "end";
}

export function normalizePitchStr(pitch: string | undefined | null): string {
  if (!pitch) return "+0Hz";
  const m = String(pitch).trim().match(/^([+-]?\d+)\s*(hz)?$/i);
  if (!m) return "+0Hz";
  const val = Math.max(-25, Math.min(25, parseInt(m[1], 10)));
  return val >= 0 ? `+${val}Hz` : `${val}Hz`;
}

export function normalizeRateStr(rate: string | undefined | null): string {
  if (!rate) return "+0%";
  const m = String(rate).trim().match(/^([+-]?\d+)\s*%?$/);
  if (!m) return "+0%";
  const val = Math.max(-35, Math.min(35, parseInt(m[1], 10)));
  return val >= 0 ? `+${val}%` : `${val}%`;
}

export function applyCadenceRateOffset(baseRate: string, delta: number): string {
  const m = String(baseRate || "0").match(/([+-]?\d+)/);
  const baseVal = m ? parseInt(m[1], 10) : 0;
  const combined = Math.max(-20, Math.min(20, baseVal + delta));
  return combined >= 0 ? `+${combined}%` : `${combined}%`;
}

export function combinePitchOffsets(baseOffsetHz: number, customPitch: string): string {
  const m = String(customPitch || "0").match(/([+-]?\d+)/);
  const extra = m ? parseInt(m[1], 10) : 0;
  const total = Math.max(-20, Math.min(20, baseOffsetHz + extra));
  return total >= 0 ? `+${total}Hz` : `${total}Hz`;
}

export function parseUploadedReferenceTranscript(raw: string | undefined | null): string {
  if (!raw) return "";
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(
      (line) =>
        line.length > 0 &&
        !/^WEBVTT/i.test(line) &&
        !/^\d+$/.test(line) &&
        !/^\d{1,2}:\d{2}(:\d{2})?[.,]\d+\s*-->/.test(line)
    )
    .join(" ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function sculptLegatoScript(text: string, legatoSmoothing = true): string {
  let out = text
    .replace(/\[(sigh|chuckle|laughter|laugh|gasp|pause|breath)\]/gi, "")
    .replace(/\*{1,2}([^*]+)\*{1,2}/g, "$1")
    .replace(/_([^_]+)_/g, "$1")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");
  if (legatoSmoothing) {
    out = out.replace(/\s*—\s*/g, ", ").replace(/\.{3,}/g, ", ");
  }
  return out.replace(/\s+/g, " ").trim();
}

export function applyGeneralAmericanProsody(text: string): string {
  return text
    .replace(/\bcolour\b/gi, "color")
    .replace(/\bfavour\b/gi, "favor")
    .replace(/\bcentre\b/gi, "center")
    .replace(/\btheatre\b/gi, "theater")
    .replace(/\borganise\b/gi, "organize")
    .replace(/\brealise\b/gi, "realize");
}

export function chunkTextIntoLegatoArcs(
  scriptText: string,
  opts?: {
    targetWordsPerChunk?: number;
    maxWords?: number;
    legatoSmoothing?: boolean;
  }
): LegatoArc[] {
  const target = opts?.targetWordsPerChunk ?? 60;
  const maxWords = opts?.maxWords ?? 88;
  const legatoSmoothing = opts?.legatoSmoothing ?? true;

  const paragraphs = scriptText
    .split(/\n\s*\n+/)
    .map((p) => p.replace(/\n/g, " ").trim())
    .filter(Boolean);

  const arcs: LegatoArc[] = [];

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
    const para = paragraphs[pIdx];
    const sentences = para
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

    let buffer: string[] = [];
    let bufferWords = 0;

    const flushBuffer = (pauseAfter: "breath" | "paragraph" | "end") => {
      const joined = sculptLegatoScript(buffer.join(" "), legatoSmoothing);
      if (joined) {
        arcs.push({ text: joined, pause_after: pauseAfter });
      }
      buffer = [];
      bufferWords = 0;
    };

    for (const sentence of sentences) {
      const words = sentence.split(/\s+/).filter(Boolean).length;
      if (bufferWords > 0 && bufferWords + words > maxWords) {
        flushBuffer("breath");
      }
      buffer.push(sentence);
      bufferWords += words;
      if (bufferWords >= target) {
        flushBuffer("breath");
      }
    }

    if (buffer.length > 0) {
      flushBuffer(pIdx === paragraphs.length - 1 ? "end" : "paragraph");
    } else if (arcs.length > 0 && pIdx < paragraphs.length - 1) {
      arcs[arcs.length - 1].pause_after = "paragraph";
    }
  }

  if (arcs.length === 0) {
    const cleaned = sculptLegatoScript(scriptText, legatoSmoothing);
    if (cleaned) {
      arcs.push({ text: cleaned, pause_after: "end" });
    }
  } else {
    arcs[arcs.length - 1].pause_after = "end";
  }

  return arcs;
}
