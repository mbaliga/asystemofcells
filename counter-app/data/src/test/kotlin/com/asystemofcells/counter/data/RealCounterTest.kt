package com.asystemofcells.counter.data

import com.asystemofcells.counter.core.*
import kotlinx.coroutines.runBlocking
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.junit.Assume
import org.junit.Before
import org.junit.Test
import java.nio.file.Files
import kotlin.test.*

/**
 * The app's client against the shop's real server code, running from tools/dev-counter.mjs with an in-memory ledger.
 * CI starts it and sets COUNTER_DEV; without that these are skipped.
 */
class RealCounterTest {
    private val base = System.getenv("COUNTER_DEV").orEmpty()
    private val dir = Files.createTempDirectory("real").toFile()
    private val api = OwnerApi({ base }, { "dev-token" }); private val repo = CounterRepo(dir, api)
    private lateinit var ids: Map<String, String>

    private fun play(path: String): String = OkHttpClient().newCall(Request.Builder().url("$base/dev/$path").post("".toRequestBody()).build()).execute().use { assertTrue(it.isSuccessful, "$path ${it.code}"); it.body!!.string() }
    private fun row(name: String) = repo.state.value.orders.single { it.id == ids[name] }

    @Before fun up() {
        Assume.assumeTrue("COUNTER_DEV is not set", base.isNotEmpty())
        ids = Regex("\"(\\w+)\":\"(\\w+)\"").findAll(play("reset")).associate { it.groupValues[1] to it.groupValues[2] }
        runBlocking { repo.refresh() }
    }

    @Test fun `a print goes from decide to delivered`() = runBlocking {
        assertEquals("decide", row("print").nextAction)
        assertEquals(Sent.Done, repo.act(row("print"), OwnerAction.Accept, total = 1300, note = "Two perimeters more"))
        var d = repo.order(ids["print"]!!); assertEquals("accepted", d.order.status); assertEquals(1300, d.order.accepted!!.total); assertNotNull(d.order.payment!!.shortUrl); assertNotNull(d.modelUrl)
        play("pay?id=${ids["print"]}"); assertEquals(listOf(AlertKind.PAID), repo.refresh().map { it.kind }); assertEquals("make", row("print").nextAction)
        assertEquals(Sent.Done, repo.act(row("print"), OwnerAction.StartMaking)); assertEquals(Sent.Done, repo.act(row("print"), OwnerAction.Finishing))
        assertEquals(Sent.Done, repo.act(row("print"), OwnerAction.Dispatch, carrier = "India Post", tracking = "EE123")); repo.refresh(); assertEquals("sent", row("print").nextAction)
        assertEquals(Sent.Done, repo.act(row("print"), OwnerAction.Delivered)); repo.refresh(); assertTrue(repo.state.value.orders.none { it.id == ids["print"] })
        d = repo.order(ids["print"]!!); assertEquals("EE123", d.order.fulfilment.tracking); assertEquals(listOf("placed", "reviewing", "accepted", "paid", "in_production", "finishing", "dispatched", "delivered"), d.events.map { it.type })
        repo.refreshClosed(); assertTrue(repo.state.value.closed.any { it.id == ids["print"] })
    }

    @Test fun `a cabinet order goes from paid straight to sent`() = runBlocking {
        repo.act(row("cabinet"), OwnerAction.Accept); play("pay?id=${ids["cabinet"]}"); repo.refresh(); assertEquals("pack", row("cabinet").nextAction)
        assertEquals(Sent.Done, repo.act(row("cabinet"), OwnerAction.Dispatch, carrier = "Delhivery", tracking = "D1")); assertEquals(Unit, repo.refreshCabinet())
    }

    @Test fun `the server refuses what the forms refuse`() = runBlocking {
        val q = repo.order(ids["print"]!!).order.quote; val over = q.total + q.bandInr + 1
        assertNotNull(Forms.accept(q, "$over", "")); assertIs<Sent.Refused>(repo.act(row("print"), OwnerAction.Accept, total = over))
        assertNull(Forms.accept(q, "${over - 1}", "")); assertEquals(Sent.Done, repo.act(row("print"), OwnerAction.Accept, total = over - 1))
        assertIs<Sent.Refused>(repo.act(row("second"), OwnerAction.Reject, reason = "")); assertEquals(Sent.Done, repo.act(row("second"), OwnerAction.Reject, reason = "Out of brass"))
    }

    @Test fun `a cancelled order cannot be accepted, and a repeated accept is harmless`() = runBlocking {
        val stale = row("second"); play("cancel?id=${ids["second"]}"); assertIs<Sent.Refused>(repo.act(stale, OwnerAction.Accept))
        repeat(2) { api.send(QueuedAction("k", ids["cabinet"]!!, "accepted", "cabinet", 0)) }
        assertEquals(1, repo.order(ids["cabinet"]!!).events.count { it.type == "accepted" })
    }

    @Test fun `stock, a sale in person, and a rebuild`() = runBlocking {
        repo.refreshCabinet(); fun piece(k: String) = repo.state.value.cabinet!!.pieces.single { it.item == k }
        assertEquals("reserved", piece("inkwell-1962").status); assertTrue(piece("pocket-compass").canMarkSold); assertEquals(9, piece("hyle-cell-brass").left)
        assertEquals(409, assertFailsWith<ApiError> { repo.markSold("inkwell-1962") }.status)
        repo.markSold("pocket-compass"); repo.refreshCabinet(); assertEquals("sold", piece("pocket-compass").status); assertEquals(emptySet(), repo.state.value.cabinet!!.soldHere, "the site has caught up")
        assertEquals(3, repo.rebuild())
    }

    @Test fun `a wrong token is refused`() { assertEquals(401, runBlocking { assertFailsWith<ApiError> { OwnerApi({ base }, { "nope" }).orders() } }.status) }
}
