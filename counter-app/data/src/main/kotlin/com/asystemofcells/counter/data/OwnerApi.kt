package com.asystemofcells.counter.data

import com.asystemofcells.counter.core.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.KSerializer
import kotlinx.serialization.SerializationException
import kotlinx.serialization.builtins.MapSerializer
import kotlinx.serialization.builtins.serializer
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import okhttp3.ConnectionPool
import okhttp3.HttpUrl
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.MediaType
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody
import okio.BufferedSink
import java.io.IOException
import java.util.concurrent.TimeUnit

/** The counter answered, and the answer was no. A plain IOException means it never answered. */
class ApiError(val status: Int, val code: String, message: String) : IOException(message)

/**
 * The owner's side of the Counter: the routes under /api/counter/owner on the site. Every action is one call and
 * appends one event on the server; the app never edits an order file. Payment keys never reach the app: the server
 * makes the payment links.
 */
class OwnerApi(private val base: () -> String, private val token: () -> String?, client: OkHttpClient = OkHttpClient()) {
    // Listing reads one file per order on the server, so it can be slow. Redirects are followed by hand: a redirect
    // that OkHttp follows to another host loses the token, and the bare domain redirects to www.
    private val client = client.newBuilder().callTimeout(60, TimeUnit.SECONDS).readTimeout(60, TimeUnit.SECONDS).followRedirects(false).followSslRedirects(false).build()
    // OkHttp quietly repeats a request when a connection drops, a POST too. An action must go out once per try, so its
    // body may be sent only once (trying the site's other addresses before that is fine), on a connection of its own.
    private val writer = this.client.newBuilder().connectionPool(ConnectionPool(0, 1, TimeUnit.SECONDS)).build()
    private class Once(text: String, private val type: MediaType) : RequestBody() {
        private val bytes = text.toByteArray()
        override fun contentType() = type
        override fun contentLength() = bytes.size.toLong()
        override fun isOneShot() = true
        override fun writeTo(sink: BufferedSink) { sink.write(bytes) }
    }
    private val json = "application/json; charset=utf-8".toMediaType()

    /** The API is one function at /api/counter/ and the route travels as ?__p= (the site's trailing-slash rule breaks dynamic routes). */
    private fun url(route: String, query: Map<String, String> = emptyMap()): HttpUrl = root().newBuilder().addPathSegments("api/counter/").addEncodedQueryParameter("__p", route)
        .apply { query.forEach { (k, v) -> addQueryParameter(k, v) } }.build()

    private fun root(): HttpUrl = base().toHttpUrlOrNull() ?: throw ApiError(0, "bad_address", "That is not a web address. Check it in Settings.")

    private suspend fun fetch(url: HttpUrl, owner: Boolean, body: JsonObject? = null, key: String? = null): String = withContext(Dispatchers.IO) {
        val first = Request.Builder().url(url).header("Accept", "application/json").apply {
            if (owner) header("Authorization", "Bearer ${token().orEmpty()}")
            if (key != null) header("Idempotency-Key", key)
            if (body != null) post(Once(body.toString(), json))
        }.build()
        var req = first; var hops = 0
        while (true) {
            (if (body == null) client else writer).newCall(req).execute().use { res ->
                val to = res.header("Location")?.let { req.url.resolve(it) }
                if (res.code in 300..399 && to != null) {
                    if (hops++ >= 3 || !sameSite(req.url, to)) throw ApiError(res.code, "moved", "This address sends the app to ${to.host}. If that is yours, enter it in Settings.")
                    req = req.newBuilder().url(to).build()
                    return@use
                }
                val text = res.body?.string().orEmpty()
                if (!res.isSuccessful) throw refusal(res.code, text)
                return@withContext text
            }
        }
        @Suppress("UNREACHABLE_CODE") ""
    }

    /** Only between a domain and its own www, and never down from https: the token must not travel further than that. */
    private fun sameSite(a: HttpUrl, b: HttpUrl) = a.host.removePrefix("www.") == b.host.removePrefix("www.") && (b.isHttps || !a.isHttps)

    private fun refusal(status: Int, text: String): ApiError {
        val err = (runCatching { CounterJson.parseToJsonElement(text) }.getOrNull() as? JsonObject)?.get("error") as? JsonObject
        val code = (err?.get("code") as? JsonPrimitive)?.content ?: "http_$status"
        val said = (err?.get("message") as? JsonPrimitive)?.content
        return ApiError(status, code, when {
            status == 401 -> "The counter did not accept this token."
            code == "not_configured" -> "The counter is not switched on yet: the site has no owner token."
            status == 404 && err == null -> "There is no counter at this address."
            status >= 500 -> "The counter has a problem (error $status). If it is new, its settings on the site may not be finished."
            else -> said ?: "The counter said no (error $status)."
        })
    }

    private fun <T> read(s: KSerializer<T>, text: String): T =
        try { CounterJson.decodeFromString(s, text) } catch (e: SerializationException) { throw ApiError(200, "not_a_counter", "This address answered, but not like a counter.") }
        catch (e: IllegalArgumentException) { throw ApiError(200, "not_a_counter", "This address answered, but not like a counter.") }

    private fun id(id: String): String { if (Search.orderId(id) != id) throw ApiError(404, "not_found", "That is not an order number."); return id }

    suspend fun orders(all: Boolean = false): List<OrderSummary> =
        read(OrderList.serializer(), fetch(url("owner/orders", if (all) mapOf("all" to "1") else emptyMap()), true)).orders
    suspend fun order(id: String): OrderDetail = read(OrderDetail.serializer(), fetch(url("owner/orders/${id(id)}"), true))

    /** Sends one action. The key goes along for the day the server can use it; until then [Actions.replay] guards retries. */
    suspend fun send(a: QueuedAction) {
        val path = "owner/orders/${id(a.orderId)}/"
        when (val t = Status.of(a.target)) {
            Status.ACCEPTED -> read(AcceptResult.serializer(), fetch(url(path + "accept"), true, buildJsonObject { a.total?.let { put("total", it) }; if (!a.note.isNullOrBlank()) put("note", a.note) }, a.key))
            Status.REJECTED -> fetch(url(path + "reject"), true, buildJsonObject { put("reason", a.reason.orEmpty()) }, a.key)
            Status.IN_PRODUCTION, Status.FINISHING, Status.DISPATCHED, Status.DELIVERED ->
                fetch(url(path + "status"), true, buildJsonObject { put("status", t.wire); a.carrier?.let { put("carrier", it) }; a.tracking?.let { put("tracking", it) } }, a.key)
            else -> throw ApiError(400, "invalid", "The app cannot set ${a.target}.")
        }
    }

    /** Frees expired holds, closes unpaid orders, recomputes the site's stock, and asks the site to build. Returns how many orders it read. */
    suspend fun rebuild(): Int? = (runCatching { CounterJson.parseToJsonElement(fetch(url("owner/rebuild"), true, buildJsonObject { })) }.getOrElse { if (it is IOException) throw it else null } as? JsonObject)
        ?.get("orders")?.let { (it as? JsonPrimitive)?.content?.toIntOrNull() }
    suspend fun markSoldOffline(item: String) { fetch(url("owner/catalog/sold"), true, buildJsonObject { put("item", item) }) }

    // Both of these are public pages of the site, so the token stays home.
    suspend fun catalogState(): CatalogState = read(CatalogState.serializer(), fetch(url("catalog-state"), false))
    suspend fun catalog(): Map<String, CatalogEntry> =
        read(MapSerializer(String.serializer(), CatalogEntry.serializer()), fetch(root().newBuilder().addPathSegments("cabinet/catalog.json").build(), false))
}
