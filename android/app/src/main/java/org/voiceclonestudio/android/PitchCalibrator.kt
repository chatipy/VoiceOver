package org.voiceclonestudio.android

import android.content.ContentResolver
import android.net.Uri
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.sqrt

data class VoiceCalibrationResult(
    val f0MedianHz: Float,
    val pitchFactor: Float,
    val isSoftMale: Boolean,
    val analyzedPcm: Boolean
)

object PitchCalibrator {

    fun analyze(
        contentResolver: ContentResolver,
        uri: Uri,
        targetGender: String
    ): VoiceCalibrationResult {
        val isFemale = targetGender.equals("female", ignoreCase = true)
        val defaultF0 = if (isFemale) 198f else 128f

        val bytes = try {
            contentResolver.openInputStream(uri)?.use { stream ->
                val maxRead = 1024 * 1024 * 2 // read up to 2MB for snappy on-device calibration
                val out = ByteArray(maxRead)
                var total = 0
                while (total < maxRead) {
                    val read = stream.read(out, total, maxRead - total)
                    if (read <= 0) break
                    total += read
                }
                out.copyOf(total)
            }
        } catch (_: Exception) {
            null
        }

        if (bytes == null || bytes.size < 128 || !isWavHeader(bytes)) {
            return buildCalibration(defaultF0, isFemale, analyzedPcm = false)
        }

        val estimatedF0 = estimateWavF0(bytes) ?: defaultF0
        return buildCalibration(estimatedF0, isFemale, analyzedPcm = true)
    }

    private fun isWavHeader(bytes: ByteArray): Boolean {
        return bytes[0] == 'R'.code.toByte() &&
            bytes[1] == 'I'.code.toByte() &&
            bytes[2] == 'F'.code.toByte() &&
            bytes[3] == 'F'.code.toByte() &&
            bytes[8] == 'W'.code.toByte() &&
            bytes[9] == 'A'.code.toByte() &&
            bytes[10] == 'V'.code.toByte() &&
            bytes[11] == 'E'.code.toByte()
    }

    private fun estimateWavF0(bytes: ByteArray): Float? {
        val buf = ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN)
        val channels = buf.getShort(22).toInt().coerceAtLeast(1)
        val sampleRate = buf.getInt(24)
        val bitsPerSample = buf.getShort(34).toInt()
        if (sampleRate < 8000 || sampleRate > 96000 || bitsPerSample != 16) return null

        var dataOffset = 44
        var dataSize = (bytes.size - 44).coerceAtLeast(0)
        var pos = 12
        while (pos + 8 <= bytes.size && pos < 512) {
            val id = String(bytes, pos, 4, Charsets.US_ASCII)
            val size = buf.getInt(pos + 4).coerceAtLeast(0)
            if (id == "data") {
                dataOffset = pos + 8
                dataSize = size.coerceAtMost(bytes.size - dataOffset)
                break
            }
            pos += 8 + size + (size % 2)
        }

        val bytesPerFrame = 2 * channels
        val totalFrames = dataSize / bytesPerFrame
        if (totalFrames < 2048) return null

        val maxFrames = totalFrames.coerceAtMost(sampleRate * 8)
        val frameSize = 1024
        val hopSize = 512
        val minLag = (sampleRate / 330).coerceAtLeast(16)
        val maxLag = (sampleRate / 70).coerceAtMost(frameSize - 1)
        val f0Samples = ArrayList<Float>()
        val window = FloatArray(frameSize)

        var start = 0
        while (start + frameSize < maxFrames) {
            var energy = 0f
            for (i in 0 until frameSize) {
                val sampleIdx = dataOffset + (start + i) * bytesPerFrame
                val sample = buf.getShort(sampleIdx) / 32768f
                window[i] = sample
                energy += sample * sample
            }
            val rms = sqrt(energy / frameSize)
            if (rms >= 0.015f && energy > 0f) {
                var bestLag = -1
                var bestCorr = 0f
                for (lag in minLag..maxLag) {
                    var sum = 0f
                    for (i in 0 until (frameSize - lag)) {
                        sum += window[i] * window[i + lag]
                    }
                    val norm = sum / energy
                    if (norm > bestCorr) {
                        bestCorr = norm
                        bestLag = lag
                    }
                }
                if (bestLag > 0 && bestCorr > 0.35f) {
                    f0Samples.add(sampleRate.toFloat() / bestLag.toFloat())
                }
            }
            start += hopSize
        }

        if (f0Samples.isEmpty()) return null
        f0Samples.sort()
        return f0Samples[f0Samples.size / 2]
    }

    private fun buildCalibration(
        f0Median: Float,
        isFemale: Boolean,
        analyzedPcm: Boolean
    ): VoiceCalibrationResult {
        val anchor = if (isFemale) 200f else 125f
        val ratio = (f0Median / anchor).coerceIn(0.82f, 1.22f)
        val smoothedPitch = (1.0f + (ratio - 1.0f) * 0.55f).coerceIn(0.84f, 1.18f)
        return VoiceCalibrationResult(
            f0MedianHz = f0Median,
            pitchFactor = smoothedPitch,
            isSoftMale = !isFemale && f0Median >= 138f,
            analyzedPcm = analyzedPcm
        )
    }
}
