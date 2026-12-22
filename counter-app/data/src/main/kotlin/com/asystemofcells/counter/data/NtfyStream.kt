package com.asystemofcells.counter.data

import com.asystemofcells.counter.core.Ntfy
import com.asystemofcells.counter.core.Push
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import okhttp3.Call
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.IOException
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicReference

/**
 * The owner's own ntfy topic, read as a stream while Counter is on screen, so an order shows up the moment it is
 * placed. No Firebase. When Counter is closed, the poll takes over, or the ntfy app if the owner uses it.
 */
class NtfyStream(private val url: String, private val topic: String, private val token: String?, client: OkHttpClient = OkHttpClient()) {
    // ntfy sends a keepalive every 45 seconds, so two silent minutes mean the line is dead.
    private val client = client.newBuilder().readTimeout(120, TimeUnit.SECONDS).build()

    /** Never ends by itself: it reconnects, waiting longer each time, until the collector stops. */
    fun pushes(firstWaitMs: Long = 2_000): Flow<Push> = callbackFlow {
        val at = "${url.trimEnd('/')}/$topic/json".toHttpUrlOrNull()
        val open = AtomicReference<Call?>()
        if (at != null) launch(Dispatchers.IO) {
            var wait = firstWaitMs
            while (isActive) {
                val call = client.newCall(Request.Builder().url(at).apply { if (!token.isNullOrBlank()) header("Authorization", "Bearer $token") }.build())
                open.set(call)
                try {
                    call.execute().use { res ->
                        if (!res.isSuccessful) throw IOException("ntfy ${res.code}")
                        val src = res.body?.source() ?: throw IOException("ntfy sent nothing")
                        while (isActive) {
                            val line = src.readUtf8Line() ?: break
                            wait = firstWaitMs
                            Ntfy.parseLine(line)?.let { send(Ntfy.classify(it)) }
                        }
                    }
                } catch (_: IOException) { /* reconnect below */ }
                delay(wait); wait = (wait * 2).coerceAtMost(5 * 60_000)
            }
        }
        awaitClose { open.get()?.cancel() } // a blocked read only ends when its call is cancelled
    }
}
