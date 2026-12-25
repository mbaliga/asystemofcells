---
layout: ../layouts/DocLayout.astro
title: HAfx Studio
description: Design a haptic effect once and use it in Android code, in an iOS app, or under the keys of Clackpad.
app: hafx
---

Paste an Apple AHAP file into the editor and it becomes an effect you can change and feel.

```json file=hafx/knock.ahap
```

A `HapticTransient` is a tap. A `HapticContinuous` is a buzz with a length. Time is in seconds. Intensity and sharpness go from 0 to 1.

## What comes out

The Export panel gives you Kotlin for Android, AHAP for Core Haptics on iOS, and HAfx's own JSON.

This is the Kotlin that HAfx's exporter writes for the file above.

```kotlin
/** Generated from "Knock twice". */
fun knockTwiceEffect(): VibrationEffect =
    run {
        val timings = longArrayOf(15L, 145L, 15L, 145L, 250L, 1L)
        val amplitudes = intArrayOf(229, 0, 153, 0, 89, 0)
        VibrationEffect.createWaveform(timings, amplitudes, -1)
    }
```

An Android waveform carries time and strength only. Sharpness is lost here and kept in AHAP.

## Under Clackpad's keys

Clackpad plays a waveform on each key press. Copy the two lists from the Kotlin into this.

```json file=clackpad/knock.json
```

Import it in Clackpad's settings: search for **Custom haptic import**. It plays up to 64 steps of up to 2 seconds each, and strengths go from 0 to 255. Keep it short, because it runs on every key.

## Its own format

HAfx saves effects as JSON with haptic and audio tracks on one timeline. It holds more than AHAP does, such as sound that drives the haptics. The app can export this and can't open it from outside yet, so share AHAP for now.

The engine is open source under Apache 2.0, [in its repository](https://github.com/mbaliga/hnm_playground).
