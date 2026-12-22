package com.asystemofcells.counter.core

import kotlinx.serialization.KSerializer
import java.io.File
import java.nio.file.Files
import java.nio.file.StandardCopyOption

/** One value in one file. A write lands whole or not at all; a damaged file reads as nothing. */
class JsonFile<T : Any>(private val file: File, private val serializer: KSerializer<T>) {
    fun read(): T? = runCatching { CounterJson.decodeFromString(serializer, file.readText()) }.getOrNull()

    fun write(value: T) {
        file.parentFile?.mkdirs()
        val tmp = File(file.parentFile, file.name + ".tmp")
        tmp.writeText(CounterJson.encodeToString(serializer, value))
        Files.move(tmp.toPath(), file.toPath(), StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE)
    }

    fun clear() { file.delete() }
}
