package com.asystemofcells.counter.app

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import com.asystemofcells.counter.core.Tick

/** One short tick per room, a tone apart. Off unless it is turned on in Settings; it follows the phone's own sound volume. */
@Composable fun rememberTick(enabled: Boolean): (Int) -> Unit {
    val haptic = LocalHapticFeedback.current
    val tracks = remember(enabled) { if (enabled) Room.entries.map { runCatching { track(it.ordinal) }.getOrNull() } else emptyList() }
    DisposableEffect(tracks) { onDispose { tracks.forEach { it?.release() } } }
    return { room -> tracks.getOrNull(room)?.let { t -> haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove); runCatching { t.stop(); t.reloadStaticData(); t.play() } } }
}

private fun track(step: Int): AudioTrack {
    val pcm = Tick.samples(step)
    return AudioTrack.Builder()
        .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
        .setAudioFormat(AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT).setSampleRate(Tick.RATE).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
        .setTransferMode(AudioTrack.MODE_STATIC).setBufferSizeInBytes(pcm.size * 2).build().apply { write(pcm, 0, pcm.size) }
}
