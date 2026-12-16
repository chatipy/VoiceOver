package org.voiceclonestudio.android

import java.util.Locale

data class PersonaProfile(
    val key: String,
    val name: String,
    val gender: String,
    val locale: Locale,
    val styleTag: String,
    val description: String,
    val defaultRate: Float,
    val defaultPitch: Float
)

data class CadenceProfile(
    val key: String,
    val label: String,
    val rateDelta: Float,
    val pitchDelta: Float
)

object VoiceCatalog {
    val malePersonas: List<PersonaProfile> = listOf(
        PersonaProfile("andrew", "Andrew · Podcast Host & Warm Storyteller", "male", Locale.US, "Flagship Podcast Legato", "Smooth, fluid legato cadence with rich resonance and natural pacing.", 0.96f, 0.96f),
        PersonaProfile("brian", "Brian · Late-Night Podcast & Deep Baritone", "male", Locale.US, "Relaxed Resonant Baritone", "Velvety lower register with unhurried sentence transitions.", 0.94f, 0.90f),
        PersonaProfile("steffan", "Steffan · Smooth Audiobook & Essayist", "male", Locale.US, "Fluid Literary Narration", "Measured, flowing literary cadence for audiobooks and essays.", 0.96f, 0.98f),
        PersonaProfile("christopher", "Christopher · Engaging Documentary Host", "male", Locale.US, "Warm Documentary Authority", "Articulate and naturally curious documentary narration.", 0.98f, 0.97f),
        PersonaProfile("roger", "Roger · Charismatic Show Host", "male", Locale.US, "Resonant Broadcast Host", "Warm broadcast presence with engaging storytelling momentum.", 0.99f, 0.95f),
        PersonaProfile("guy", "Guy · Relaxed Everyday Companion", "male", Locale.US, "Laid-Back Conversational", "Easygoing, friendly conversational delivery.", 0.98f, 0.96f),
        PersonaProfile("eric", "Eric · Cinematic & Resonant Narrator", "male", Locale.US, "Deep Cinematic Weight", "Grounded lower register with calm dramatic gravity.", 0.93f, 0.88f),
        PersonaProfile("ryan", "Ryan · Refined British Podcast Host", "male", Locale.UK, "BBC Radio 4 Legato", "Smooth, cultured British documentary and podcast cadence.", 0.96f, 0.96f),
        PersonaProfile("thomas", "Thomas · Warm British Fireside Storyteller", "male", Locale.UK, "Gentle British Narrative", "Unhurried, soothing British storytelling tone.", 0.94f, 0.95f),
        PersonaProfile("william", "William · Warm Australian Conversationalist", "male", Locale("en", "AU"), "Australian Legato", "Effortless Australian legato flow with relaxed warmth.", 0.97f, 0.97f),
        PersonaProfile("prabhat", "Prabhat · Global South Asian Storyteller", "male", Locale("en", "IN"), "Warm Global English", "Melodic, relaxed South Asian English narrative cadence.", 0.96f, 0.97f),
        PersonaProfile("pradeep", "Pradeep · Gentle Bengali Narrator", "male", Locale("bn", "BD"), "Smooth Bengali Narrative", "Warm, steady native Bengali storytelling voice.", 0.95f, 0.96f)
    )

    val femalePersonas: List<PersonaProfile> = listOf(
        PersonaProfile("ava", "Ava · Podcast Host & Intimate Storyteller", "female", Locale.US, "Flagship Podcast Legato", "Deeply human, smooth legato flow with warm vocal resonance.", 0.96f, 1.00f),
        PersonaProfile("emma", "Emma · Engaging Podcast & Narrative Host", "female", Locale.US, "Expressive Conversational", "Fluid podcast host delivery with authentic curiosity.", 0.98f, 1.03f),
        PersonaProfile("michelle", "Michelle · Velvety Audiobook Host", "female", Locale.US, "Warm Literary Storyteller", "Soft, rounded, unhurried storytelling tone.", 0.94f, 0.97f),
        PersonaProfile("aria", "Aria · Poised Documentary Narrator", "female", Locale.US, "Fluid Narrative Arc", "Expressive, confident narrative voice.", 0.98f, 1.02f),
        PersonaProfile("jenny", "Jenny · Warm Conversational Companion", "female", Locale.US, "Friendly & Considerate", "Comforting, friendly conversational delivery.", 0.98f, 1.01f),
        PersonaProfile("ana", "Ana · Soft & Gentle Storyteller", "female", Locale.US, "Light & Intimate", "Soft-spoken, delicate storytelling cadence.", 0.96f, 1.05f),
        PersonaProfile("sonia", "Sonia · Refined British Podcast Host", "female", Locale.UK, "Graceful British Legato", "Poised, warm British podcast and documentary voice.", 0.96f, 1.00f),
        PersonaProfile("libby", "Libby · Warm British Conversationalist", "female", Locale.UK, "Natural British Host", "Inviting, relaxed British conversational flow.", 0.97f, 1.02f),
        PersonaProfile("natasha", "Natasha · Warm Australian Host", "female", Locale("en", "AU"), "Relaxed Australian Flow", "Welcoming, unhurried Australian storytelling cadence.", 0.97f, 1.01f),
        PersonaProfile("neerja", "Neerja · Expressive South Asian Storyteller", "female", Locale("en", "IN"), "Expressive Global Legato", "Melodic South Asian English voice with warm presence.", 0.96f, 1.01f),
        PersonaProfile("nabanita", "Nabanita · Warm Bengali Narrator", "female", Locale("bn", "BD"), "Smooth Bengali Storyteller", "Warm, resonant native Bengali storytelling voice.", 0.95f, 1.00f)
    )

    val cadenceProfiles: List<CadenceProfile> = listOf(
        CadenceProfile("podcast_legato", "Podcast Legato — Smooth & Unhurried", 0.0f, 0.0f),
        CadenceProfile("american_stress_timed", "General American Stress-Timed", 0.02f, 0.0f),
        CadenceProfile("intimate_story", "Intimate Storyteller — Deep & Fireside", -0.05f, -0.03f),
        CadenceProfile("conversational", "Natural Conversational Flow", 0.03f, 0.01f),
        CadenceProfile("engaging_explainer", "Engaging Documentary — Crisp & Poised", 0.06f, 0.01f)
    )

    const val SAMPLE_PODCAST =
        "Have you ever noticed how the best storytellers never seem to rush a single word, yet you find yourself hanging on every sentence they speak?\n\n" +
        "Instead of stopping abruptly at the end of an idea, one thought glides gently into the next, carried by a warm, relaxed rhythm and an easy breath."

    const val SAMPLE_CAT =
        "What if your cat isn't enjoying those cuddles quite as much as you think?\n\n" +
        "It may be purring softly, sitting right beside you, and rubbing its head gently against your hand, while quietly showing subtle signs that it needs a little space."

    fun cleanScriptForSpeech(raw: String): String {
        return raw
            .replace(Regex("\\[(sigh|chuckle|laughter|laugh|gasp|pause|breath)]", RegexOption.IGNORE_CASE), "")
            .replace(Regex("\\*{1,2}([^*]+)\\*{1,2}"), "$1")
            .replace(Regex("_([^_]+)_"), "$1")
            .replace("—", ", ")
            .replace(Regex("\\.{3,}"), ", ")
            .replace(Regex("\\s+"), " ")
            .trim()
    }
}
