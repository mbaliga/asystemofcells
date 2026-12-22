package com.asystemofcells.counter.data

import android.content.Context

/** Plain settings, no secrets. The address has the www because the bare domain only redirects there. */
data class Settings(
    val apiBase: String = "https://www.asystemofcells.com", val ntfyUrl: String = "https://ntfy.sh", val ntfyTopic: String = "",
    val pollMinutes: Int = 15, val ticks: Boolean = false,
)

class SettingsStore(context: Context) {
    private val p = context.getSharedPreferences("counter_settings", Context.MODE_PRIVATE)
    private val d = Settings()
    fun load() = Settings(
        p.getString("apiBase", d.apiBase)!!, p.getString("ntfyUrl", d.ntfyUrl)!!, p.getString("ntfyTopic", d.ntfyTopic)!!,
        p.getInt("pollMinutes", d.pollMinutes), p.getBoolean("ticks", d.ticks),
    )
    fun save(s: Settings) = p.edit().putString("apiBase", s.apiBase).putString("ntfyUrl", s.ntfyUrl.trim().trimEnd('/')).putString("ntfyTopic", s.ntfyTopic.trim())
        .putInt("pollMinutes", s.pollMinutes.coerceIn(15, 24 * 60)).putBoolean("ticks", s.ticks).apply()
    fun clear() = p.edit().clear().apply()
}
