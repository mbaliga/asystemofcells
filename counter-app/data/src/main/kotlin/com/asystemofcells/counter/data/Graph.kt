package com.asystemofcells.counter.data

import android.content.Context
import java.io.File

/** The one set of objects the screens and the background jobs share. */
class Graph private constructor(app: Context) {
    val settings = SettingsStore(app)
    val tokens = TokenStore(app)
    val api = OwnerApi({ settings.load().apiBase }, { tokens.get(TokenStore.OWNER) })
    val repo = CounterRepo(File(app.filesDir, "counter"), api)
    val connected: Boolean get() = !tokens.get(TokenStore.OWNER).isNullOrBlank()

    companion object {
        @Volatile private var one: Graph? = null
        fun of(context: Context): Graph = one ?: synchronized(this) { one ?: Graph(context.applicationContext).also { one = it } }
    }
}
