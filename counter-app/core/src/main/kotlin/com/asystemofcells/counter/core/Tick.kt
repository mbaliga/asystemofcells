package com.asystemofcells.counter.core

import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.sin

/** The short tick on moving between rooms, made here so the app ships no sound file. */
object Tick {
    const val RATE = 44_100

    /** 16-bit mono samples: a bright blip that is gone in about 45 ms. [step] raises the pitch room by room. */
    fun samples(step: Int = 0): ShortArray {
        val n = RATE * 45 / 1000; val hz = 1180.0 * Math.pow(2.0, step * 2 / 12.0)
        return ShortArray(n) { i ->
            val t = i.toDouble() / RATE
            val attack = (i / 60.0).coerceAtMost(1.0); val tail = ((n - i) / 200.0).coerceAtMost(1.0)
            val v = (sin(2 * PI * hz * t) + 0.35 * sin(2 * PI * hz * 2 * t)) * exp(-t * 95) * attack * tail
            (v * 9000).toInt().toShort()
        }
    }
}
