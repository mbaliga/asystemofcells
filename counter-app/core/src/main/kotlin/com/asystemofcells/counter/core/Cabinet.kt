package com.asystemofcells.counter.core

import kotlinx.serialization.Serializable

/** One entry of the site's /cabinet/catalog.json. */
@Serializable data class CatalogEntry(
    val title: String, val kind: String = "curiosity", val status: String = "available", val priceInr: Int = 0,
    val editionSize: Int? = null, val editionSold: Int? = null,
)
/** One entry of the ledger's catalog-state.json. */
@Serializable data class PieceState(val status: String = "available", val reservedUntil: String? = null, val soldQty: Int? = null)
@Serializable data class CatalogState(val items: Map<String, PieceState> = emptyMap(), val updatedAt: String? = null)

@Serializable data class Piece(
    val item: String, val title: String, val priceInr: Int, val edition: Boolean, val status: String,
    val reservedUntil: String? = null, val left: Int? = null, val size: Int? = null,
) {
    /** The server can only mark one-offs sold; an edition is counted from its orders. */
    val canMarkSold get() = !edition && status == "available"
}

object Cabinet {
    /** The page's own words are the start; the ledger's state wins. [soldHere] covers the minute the site's copy lags behind a sale made from this phone. */
    fun merge(catalog: Map<String, CatalogEntry>, state: CatalogState, soldHere: Set<String> = emptySet()): List<Piece> =
        catalog.map { (key, c) ->
            val st = state.items[key]; val edition = c.kind == "made"
            val left = c.editionSize?.let { (it - (st?.soldQty ?: c.editionSold ?: 0)).coerceAtLeast(0) }
            val status = when {
                key in soldHere || st?.status == "sold" -> "sold"
                edition -> if (left == 0) "sold" else c.status
                st?.status == "reserved" -> "reserved"
                else -> c.status
            }
            Piece(key, c.title, c.priceInr, edition, status, st?.reservedUntil.takeIf { status == "reserved" }, left, c.editionSize)
        }.sortedWith(compareBy({ listOf("reserved", "available", "sold").indexOf(it.status).let { i -> if (i < 0) 3 else i } }, { it.title.lowercase() }))
}
