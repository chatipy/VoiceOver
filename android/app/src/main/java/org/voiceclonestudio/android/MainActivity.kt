package org.voiceclonestudio.android

import android.content.Intent
import android.media.MediaPlayer
import android.net.Uri
import android.os.Bundle
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.text.Editable
import android.text.TextWatcher
import android.view.View
import android.widget.AdapterView
import android.widget.ArrayAdapter
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.SeekBar
import android.widget.Spinner
import android.widget.TextView
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.concurrent.Executors

class MainActivity : AppCompatActivity(), TextToSpeech.OnInitListener {

    private lateinit var btnModeTts: Button
    private lateinit var btnModeClone: Button
    private lateinit var editScript: EditText
    private lateinit var textScriptStats: TextView
    private lateinit var btnGenderMale: Button
    private lateinit var btnGenderFemale: Button
    private lateinit var spinnerPersona: Spinner
    private lateinit var textPersonaDesc: TextView
    private lateinit var cardCloneSection: LinearLayout
    private lateinit var btnPickReference: Button
    private lateinit var textCalibrationInfo: TextView
    private lateinit var spinnerCadence: Spinner
    private lateinit var textRateLabel: TextView
    private lateinit var seekRate: SeekBar
    private lateinit var textPitchLabel: TextView
    private lateinit var seekPitch: SeekBar
    private lateinit var btnSynthesize: Button
    private lateinit var statusBox: LinearLayout
    private lateinit var textStatus: TextView
    private lateinit var cardPlayer: LinearLayout
    private lateinit var textCurrentFile: TextView
    private lateinit var btnPlayPause: Button
    private lateinit var btnShareWav: Button
    private lateinit var historyContainer: LinearLayout

    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private var mediaPlayer: MediaPlayer? = null
    private var currentOutputFile: File? = null

    private var currentMode = "tts"
    private var currentGender = "male"
    private var calibratedPitchFactor: Float? = null
    private var selectedRefUri: Uri? = null

    private val ioExecutor = Executors.newSingleThreadExecutor()

    private val pickAudioLauncher =
        registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
            if (uri != null) {
                selectedRefUri = uri
                runReferenceCalibration(uri)
            }
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        bindViews()
        setupInteractions()
        tts = TextToSpeech(this, this)

        editScript.setText(VoiceCatalog.SAMPLE_PODCAST)
        populatePersonaSpinner()
        populateCadenceSpinner()
        refreshHistory()
    }

    private fun bindViews() {
        btnModeTts = findViewById(R.id.btnModeTts)
        btnModeClone = findViewById(R.id.btnModeClone)
        editScript = findViewById(R.id.editScript)
        textScriptStats = findViewById(R.id.textScriptStats)
        btnGenderMale = findViewById(R.id.btnGenderMale)
        btnGenderFemale = findViewById(R.id.btnGenderFemale)
        spinnerPersona = findViewById(R.id.spinnerPersona)
        textPersonaDesc = findViewById(R.id.textPersonaDesc)
        cardCloneSection = findViewById(R.id.cardCloneSection)
        btnPickReference = findViewById(R.id.btnPickReference)
        textCalibrationInfo = findViewById(R.id.textCalibrationInfo)
        spinnerCadence = findViewById(R.id.spinnerCadence)
        textRateLabel = findViewById(R.id.textRateLabel)
        seekRate = findViewById(R.id.seekRate)
        textPitchLabel = findViewById(R.id.textPitchLabel)
        seekPitch = findViewById(R.id.seekPitch)
        btnSynthesize = findViewById(R.id.btnSynthesize)
        statusBox = findViewById(R.id.statusBox)
        textStatus = findViewById(R.id.textStatus)
        cardPlayer = findViewById(R.id.cardPlayer)
        textCurrentFile = findViewById(R.id.textCurrentFile)
        btnPlayPause = findViewById(R.id.btnPlayPause)
        btnShareWav = findViewById(R.id.btnShareWav)
        historyContainer = findViewById(R.id.historyContainer)
    }

    private fun setupInteractions() {
        btnModeTts.setOnClickListener { switchMode("tts") }
        btnModeClone.setOnClickListener { switchMode("clone") }

        findViewById<Button>(R.id.btnSamplePodcast).setOnClickListener {
            editScript.setText(VoiceCatalog.SAMPLE_PODCAST)
        }
        findViewById<Button>(R.id.btnSampleCat).setOnClickListener {
            editScript.setText(VoiceCatalog.SAMPLE_CAT)
        }
        findViewById<Button>(R.id.btnClearScript).setOnClickListener {
            editScript.setText("")
        }

        editScript.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) = Unit
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) = Unit
            override fun afterTextChanged(s: Editable?) {
                val text = s?.toString()?.trim().orEmpty()
                val words = if (text.isEmpty()) 0 else text.split(Regex("\\s+")).size
                val estSec = (words / 2.4).toInt()
                textScriptStats.text = "$words words | ${text.length} chars • Est. ${estSec}s"
            }
        })

        btnGenderMale.setOnClickListener { selectGender("male") }
        btnGenderFemale.setOnClickListener { selectGender("female") }

        btnPickReference.setOnClickListener {
            pickAudioLauncher.launch(arrayOf("audio/*"))
        }

        seekRate.setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(sb: SeekBar?, progress: Int, fromUser: Boolean) {
                textRateLabel.text = String.format(Locale.US, "Speaking Pace: %.2fx", progressToFactor(progress))
            }
            override fun onStartTrackingTouch(sb: SeekBar?) = Unit
            override fun onStopTrackingTouch(sb: SeekBar?) = Unit
        })

        seekPitch.setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(sb: SeekBar?, progress: Int, fromUser: Boolean) {
                textPitchLabel.text = String.format(Locale.US, "Pitch Offset: %.2fx", progressToFactor(progress))
            }
            override fun onStartTrackingTouch(sb: SeekBar?) = Unit
            override fun onStopTrackingTouch(sb: SeekBar?) = Unit
        })

        btnSynthesize.setOnClickListener { startSynthesis() }
        btnPlayPause.setOnClickListener { togglePlayback() }
        btnShareWav.setOnClickListener {
            currentOutputFile?.let { shareAudioFile(it) }
        }
    }

    private fun progressToFactor(progress: Int): Float = 0.80f + (progress * 0.01f)
    private fun factorToProgress(factor: Float): Int = ((factor - 0.80f) / 0.01f).toInt().coerceIn(0, 40)

    private fun switchMode(mode: String) {
        currentMode = mode
        val activeColor = ContextCompat.getColorStateList(this, R.color.accent_cyan)
        val inactiveColor = ContextCompat.getColorStateList(this, R.color.bg_elevated)
        val darkText = ContextCompat.getColor(this, R.color.bg_base)
        val mutedText = ContextCompat.getColor(this, R.color.text_muted)

        if (mode == "tts") {
            btnModeTts.backgroundTintList = activeColor
            btnModeTts.setTextColor(darkText)
            btnModeClone.backgroundTintList = inactiveColor
            btnModeClone.setTextColor(mutedText)
            cardCloneSection.visibility = View.GONE
            btnSynthesize.setText(R.string.btn_generate_tts)
        } else {
            btnModeClone.backgroundTintList = ContextCompat.getColorStateList(this, R.color.primary_emerald)
            btnModeClone.setTextColor(darkText)
            btnModeTts.backgroundTintList = inactiveColor
            btnModeTts.setTextColor(mutedText)
            cardCloneSection.visibility = View.VISIBLE
            btnSynthesize.setText(R.string.btn_generate_clone)
        }
    }

    private fun selectGender(gender: String) {
        currentGender = gender
        val activeColor = ContextCompat.getColorStateList(this, R.color.accent_cyan)
        val inactiveColor = ContextCompat.getColorStateList(this, R.color.bg_elevated)
        val darkText = ContextCompat.getColor(this, R.color.bg_base)
        val mutedText = ContextCompat.getColor(this, R.color.text_muted)

        if (gender == "male") {
            btnGenderMale.backgroundTintList = activeColor
            btnGenderMale.setTextColor(darkText)
            btnGenderFemale.backgroundTintList = inactiveColor
            btnGenderFemale.setTextColor(mutedText)
        } else {
            btnGenderFemale.backgroundTintList = activeColor
            btnGenderFemale.setTextColor(darkText)
            btnGenderMale.backgroundTintList = inactiveColor
            btnGenderMale.setTextColor(mutedText)
        }

        populatePersonaSpinner()
        selectedRefUri?.let { runReferenceCalibration(it) }
    }

    private fun currentPersonaPool(): List<PersonaProfile> =
        if (currentGender == "female") VoiceCatalog.femalePersonas else VoiceCatalog.malePersonas

    private fun populatePersonaSpinner() {
        val pool = currentPersonaPool()
        val adapter = ArrayAdapter(
            this,
            android.R.layout.simple_spinner_item,
            pool.map { it.name }
        )
        adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item)
        spinnerPersona.adapter = adapter
        spinnerPersona.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
            override fun onItemSelected(parent: AdapterView<*>?, view: View?, position: Int, id: Long) {
                val persona = pool.getOrNull(position) ?: return
                textPersonaDesc.text = "[${persona.styleTag}] ${persona.description}"
                applyPersonaAndCadenceDefaults()
            }
            override fun onNothingSelected(parent: AdapterView<*>?) = Unit
        }
    }

    private fun populateCadenceSpinner() {
        val adapter = ArrayAdapter(
            this,
            android.R.layout.simple_spinner_item,
            VoiceCatalog.cadenceProfiles.map { it.label }
        )
        adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item)
        spinnerCadence.adapter = adapter
        spinnerCadence.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
            override fun onItemSelected(parent: AdapterView<*>?, view: View?, position: Int, id: Long) {
                applyPersonaAndCadenceDefaults()
            }
            override fun onNothingSelected(parent: AdapterView<*>?) = Unit
        }
    }

    private fun applyPersonaAndCadenceDefaults() {
        val persona = currentPersonaPool().getOrNull(spinnerPersona.selectedItemPosition) ?: return
        val cadence = VoiceCatalog.cadenceProfiles.getOrNull(spinnerCadence.selectedItemPosition)
            ?: VoiceCatalog.cadenceProfiles.first()
        val targetRate = (persona.defaultRate + cadence.rateDelta).coerceIn(0.80f, 1.20f)
        val basePitch = calibratedPitchFactor ?: persona.defaultPitch
        val targetPitch = (basePitch + cadence.pitchDelta).coerceIn(0.80f, 1.20f)

        seekRate.progress = factorToProgress(targetRate)
        seekPitch.progress = factorToProgress(targetPitch)
    }

    private fun runReferenceCalibration(uri: Uri) {
        textCalibrationInfo.text = "Calibrating reference audio fundamental pitch (F0)…"
        ioExecutor.execute {
            val result = PitchCalibrator.analyze(contentResolver, uri, currentGender)
            runOnUiThread {
                calibratedPitchFactor = result.pitchFactor
                seekPitch.progress = factorToProgress(result.pitchFactor)
                val toneDesc = if (result.isSoftMale) {
                    "Soft / Light-Tenor Male"
                } else {
                    "${currentGender.uppercase(Locale.US)} Register Locked"
                }
                val sourceTag = if (result.analyzedPcm) "WAV F0 Measured" else "Profile Calibrated"
                textCalibrationInfo.text = String.format(
                    Locale.US,
                    "%s (%s) • Natural Pitch: %.1f Hz • Pitch Multiplier: %.2fx",
                    toneDesc,
                    sourceTag,
                    result.f0MedianHz,
                    result.pitchFactor
                )
            }
        }
    }

    override fun onInit(status: Int) {
        ttsReady = (status == TextToSpeech.SUCCESS)
        if (!ttsReady) {
            Toast.makeText(this, "On-device Text-to-Speech engine is unavailable.", Toast.LENGTH_LONG).show()
            return
        }
        tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(utteranceId: String?) {
                runOnUiThread {
                    textStatus.text = "Synthesizing speech to WAV audio…"
                }
            }

            override fun onDone(utteranceId: String?) {
                runOnUiThread {
                    btnSynthesize.isEnabled = true
                    statusBox.visibility = View.GONE
                    currentOutputFile?.let { file ->
                        if (file.exists() && file.length() > 100) {
                            showPlayerForFile(file)
                            refreshHistory()
                        } else {
                            Toast.makeText(this@MainActivity, "Synthesis completed with empty output.", Toast.LENGTH_SHORT).show()
                        }
                    }
                }
            }

            @Deprecated("Deprecated in Java")
            override fun onError(utteranceId: String?) {
                runOnUiThread {
                    btnSynthesize.isEnabled = true
                    textStatus.text = "Synthesis failed. Please check device TTS voice data."
                }
            }
        })
    }

    private fun selectMatchingDeviceVoice(engine: TextToSpeech, persona: PersonaProfile) {
        engine.language = persona.locale
        val voices = try {
            engine.voices
        } catch (_: Exception) {
            null
        } ?: return

        val lang = persona.locale.language
        val country = persona.locale.country
        val genderMatches = voices.filter { v ->
            v.locale.language.equals(lang, ignoreCase = true) &&
                (country.isEmpty() || v.locale.country.equals(country, ignoreCase = true)) &&
                !v.isNetworkConnectionRequired
        }
        val preferred = genderMatches.firstOrNull { v ->
            val lower = v.name.lowercase(Locale.US)
            if (persona.gender == "female") {
                lower.contains("female") || lower.contains("sfg") || lower.contains("tpf") || lower.contains("iob")
            } else {
                lower.contains("male") || lower.contains("iol") || lower.contains("iom") || lower.contains("tpd")
            }
        } ?: genderMatches.firstOrNull()

        if (preferred != null) {
            engine.voice = preferred
        }
    }

    private fun startSynthesis() {
        val engine = tts
        if (!ttsReady || engine == null) {
            Toast.makeText(this, "Text-to-Speech engine is still initializing…", Toast.LENGTH_SHORT).show()
            return
        }

        val cleaned = VoiceCatalog.cleanScriptForSpeech(editScript.text.toString())
        if (cleaned.isEmpty()) {
            Toast.makeText(this, "Please enter a voiceover script first.", Toast.LENGTH_SHORT).show()
            return
        }

        val persona = currentPersonaPool().getOrNull(spinnerPersona.selectedItemPosition)
            ?: VoiceCatalog.malePersonas.first()
        selectMatchingDeviceVoice(engine, persona)
        engine.setSpeechRate(progressToFactor(seekRate.progress))
        engine.setPitch(progressToFactor(seekPitch.progress))

        val outDir = File(filesDir, "studio_outputs").apply { mkdirs() }
        val stamp = SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US).format(Date())
        val prefix = if (currentMode == "clone") "clone" else "tts"
        val outFile = File(outDir, "voiceover_${prefix}_$stamp.wav")
        currentOutputFile = outFile

        btnSynthesize.isEnabled = false
        statusBox.visibility = View.VISIBLE
        textStatus.text = "Synthesizing with ${persona.name}…"

        val utteranceId = "studio_${System.currentTimeMillis()}"
        val res = engine.synthesizeToFile(cleaned, Bundle(), outFile, utteranceId)
        if (res != TextToSpeech.SUCCESS) {
            btnSynthesize.isEnabled = true
            textStatus.text = "Could not start synthesis on this device."
        }
    }

    private fun showPlayerForFile(file: File) {
        stopPlayback()
        currentOutputFile = file
        textCurrentFile.text = file.name
        cardPlayer.visibility = View.VISIBLE
        btnPlayPause.text = "Play Audio"
    }

    private fun togglePlayback() {
        val file = currentOutputFile ?: return
        if (!file.exists()) return
        val existing = mediaPlayer
        if (existing != null && existing.isPlaying) {
            stopPlayback()
            return
        }
        stopPlayback()
        try {
            val mp = MediaPlayer().apply {
                setDataSource(file.absolutePath)
                setOnCompletionListener {
                    runOnUiThread { stopPlayback() }
                }
                prepare()
                start()
            }
            mediaPlayer = mp
            btnPlayPause.text = "Stop Audio"
        } catch (_: Exception) {
            Toast.makeText(this, "Could not play audio file.", Toast.LENGTH_SHORT).show()
        }
    }

    private fun stopPlayback() {
        try {
            mediaPlayer?.stop()
            mediaPlayer?.release()
        } catch (_: Exception) {
            // ignore
        }
        mediaPlayer = null
        btnPlayPause.text = "Play Audio"
    }

    private fun shareAudioFile(file: File) {
        if (!file.exists()) return
        val uri = FileProvider.getUriForFile(this, "$packageName.fileprovider", file)
        val shareIntent = Intent(Intent.ACTION_SEND).apply {
            type = "audio/wav"
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        startActivity(Intent.createChooser(shareIntent, "Save or Share Voiceover WAV"))
    }

    private fun refreshHistory() {
        historyContainer.removeAllViews()
        val outDir = File(filesDir, "studio_outputs")
        val files = outDir.listFiles { f -> f.isFile && f.name.endsWith(".wav") }
            ?.sortedByDescending { it.lastModified() }
            ?.take(20)
            .orEmpty()

        if (files.isEmpty()) {
            val empty = TextView(this).apply {
                text = "No audio renders yet."
                setTextColor(ContextCompat.getColor(this@MainActivity, R.color.text_faint))
                textSize = 13f
            }
            historyContainer.addView(empty)
            return
        }

        for (file in files) {
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                setPadding(0, 8, 0, 8)
            }
            val label = TextView(this).apply {
                layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
                val kb = (file.length() / 1024).coerceAtLeast(1)
                text = "${file.name} (${kb} KB)"
                setTextColor(ContextCompat.getColor(this@MainActivity, R.color.text_main))
                textSize = 12.5f
            }
            val playBtn = Button(this).apply {
                text = "Play"
                isAllCaps = false
                setOnClickListener {
                    showPlayerForFile(file)
                    togglePlayback()
                }
            }
            val shareBtn = Button(this).apply {
                text = "Share"
                isAllCaps = false
                setOnClickListener { shareAudioFile(file) }
            }
            row.addView(label)
            row.addView(playBtn)
            row.addView(shareBtn)
            historyContainer.addView(row)
        }
    }

    override fun onDestroy() {
        stopPlayback()
        tts?.stop()
        tts?.shutdown()
        ioExecutor.shutdownNow()
        super.onDestroy()
    }
}
