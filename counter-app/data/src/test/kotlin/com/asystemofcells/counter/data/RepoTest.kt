package com.asystemofcells.counter.data

import com.asystemofcells.counter.core.*
import kotlinx.coroutines.flow.take
import kotlinx.coroutines.flow.toList
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withTimeout
import okhttp3.mockwebserver.Dispatcher
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import okhttp3.mockwebserver.RecordedRequest
import okhttp3.mockwebserver.SocketPolicy
import org.junit.After
import org.junit.Before
import org.junit.Test
import java.io.File
import java.io.IOException
import java.nio.file.Files
import java.util.concurrent.TimeUnit
import kotlin.test.*

private const val ID = "01M6NEZEM0484K9J3H01KDEPTV"

/** The client and the queue against a stand-in server whose answers have the real server's shape. */
class RepoTest {
    private val server = MockWebServer(); private lateinit var dir: File
    private var status = "reviewing"; private var token: String? = "secret"
    /** What to answer to the next writes; empty means the write works. */ private val writes = ArrayDeque<MockResponse>()
    private val sent = mutableListOf<RecordedRequest>()

    private fun json(body: String, code: Int = 200) = MockResponse().setResponseCode(code).setHeader("Content-Type", "application/json").setBody(body)
    private fun error(code: Int, name: String, message: String) = json("""{"error":{"code":"$name","message":"$message"}}""", code)
    private fun next() = Machine.nextAction("print", Status.of(status)!!)
    private fun summary() = """{"id":"$ID","kind":"print","status":"$status","createdAt":"2026-11-05T09:00:00.000Z","nextAction":${next()?.let { "\"$it\"" }},"customer":{"firstName":"Asha","city":"Hyderabad","country":"IN"},"total":1477,"flags":[],"summary":"cube.stl"}"""
    private fun detail() = """{"order":{"id":"$ID","kind":"print","createdAt":"2026-11-05T09:00:00.000Z","status":"$status","customer":{"name":"Asha Rao","email":"a@example.com","phone":null},"shipTo":{"line1":"1 Road","city":"Hyderabad"},"items":[],"quote":{"total":1477,"bandInr":295},"accepted":null,"payment":null},"events":[],"modelUrl":"https://files.example/x?sig=1"}"""

    @Before fun up() {
        dir = Files.createTempDirectory("repo").toFile()
        server.dispatcher = object : Dispatcher() {
            override fun dispatch(r: RecordedRequest): MockResponse {
                val route = r.requestUrl!!.queryParameter("__p")
                if (route != null && route.startsWith("owner/") && r.getHeader("Authorization") != "Bearer secret") return error(401, "unauthorized", "Not allowed.")
                if (r.method == "POST") {
                    sent += r
                    writes.removeFirstOrNull()?.let { return it }
                    status = when { route!!.endsWith("accept") -> "accepted"; route.endsWith("reject") -> "rejected"; route.endsWith("status") -> Regex("\"status\":\"(\\w+)\"").find(r.body.clone().readUtf8())!!.groupValues[1]; else -> status }
                    return json(if (route!!.endsWith("accept")) """{"shortUrl":"https://rzp.io/x"}""" else """{"ok":true,"orders":4}""")
                }
                return when (route) {
                    "owner/orders" -> json(if (Status.of(status)!!.let(Machine::isOpen) || r.requestUrl!!.queryParameter("all") == "1") """{"orders":[${summary()}]}""" else """{"orders":[]}""")
                    "owner/orders/$ID" -> json(detail())
                    "catalog-state" -> json("""{"items":{},"updatedAt":null}""")
                    null -> json("""{"ink":{"title":"Inkwell","kind":"curiosity","status":"available","priceInr":1800}}""")
                    else -> error(404, "not_found", "No such counter route.")
                }
            }
        }
        server.start()
    }
    @After fun down() { server.shutdown(); dir.deleteRecursively() }

    private fun api() = OwnerApi({ server.url("/").toString().trimEnd('/') }, { token })
    private fun repo() = CounterRepo(dir, api())
    private fun order(r: CounterRepo) = r.state.value.orders.single()

    @Test fun `the address, the route and the token travel as the server expects`() = runBlocking {
        val r = repo(); r.refresh(); r.act(order(r), OwnerAction.Accept, total = 1500, note = " Thicker ")
        val get = server.takeRequest(); assertEquals("/api/counter/?__p=owner/orders", get.path); assertEquals("Bearer secret", get.getHeader("Authorization"))
        val post = sent.single(); assertEquals("owner/orders/$ID/accept", post.requestUrl!!.queryParameter("__p")); assertEquals("""{"total":1500,"note":"Thicker"}""", post.body.readUtf8()); assertTrue(post.getHeader("Idempotency-Key")!!.length >= 32)
    }

    @Test fun `an accepted order leaves the queue and moves in the list`() = runBlocking {
        val r = repo(); r.refresh()
        assertEquals(Sent.Done, r.act(order(r), OwnerAction.Accept)); assertEquals(emptyList(), r.state.value.queue); assertEquals("waiting-for-payment", order(r).nextAction)
    }

    @Test fun `without a connection the action waits, survives a restart, and goes out once with the same key`() = runBlocking {
        val r = repo(); r.refresh()
        writes += MockResponse().setSocketPolicy(SocketPolicy.DISCONNECT_AFTER_REQUEST)
        assertEquals(Sent.Waiting, r.act(order(r), OwnerAction.Accept)); assertEquals("waiting-for-payment", order(r).nextAction, "the inbox moves on at once")
        val again = repo(); assertEquals(1, again.state.value.queue.size, "it was written down")
        sent.clear(); assertTrue(again.flush())
        assertEquals(again.state.value.queue, emptyList()); assertEquals("accepted", status); assertEquals(r.state.value.queue.single().key, sent.single().getHeader("Idempotency-Key"))
    }

    @Test fun `an answer lost on the way back is not sent a second time`() = runBlocking {
        val r = repo(); r.refresh()
        writes += MockResponse().setSocketPolicy(SocketPolicy.DISCONNECT_AFTER_REQUEST)
        assertEquals(Sent.Waiting, r.act(order(r), OwnerAction.Reject, reason = "Too thin"))
        assertEquals(1, sent.size, "one try is one request"); status = "rejected"; sent.clear() // the server had it after all
        assertTrue(r.flush()); assertEquals(0, sent.size, "the customer must not get two mails"); assertEquals(emptyList(), r.state.value.queue)
    }

    @Test fun `a no is shown and not kept`() = runBlocking {
        val r = repo(); r.refresh(); writes += error(409, "reservation_lost", "This piece is no longer reserved for this order.")
        val s = r.act(order(r), OwnerAction.Accept)
        assertEquals("This piece is no longer reserved for this order.", assertIs<Sent.Refused>(s).why); assertEquals(emptyList(), r.state.value.queue); assertEquals("decide", order(r).nextAction)
    }

    @Test fun `when the order changed while the phone was offline, the owner is told`() = runBlocking {
        val r = repo(); r.refresh(); writes += MockResponse().setSocketPolicy(SocketPolicy.DISCONNECT_AFTER_REQUEST); r.act(order(r), OwnerAction.Accept)
        status = "cancelled"; sent.clear(); assertTrue(r.flush()); assertEquals(0, sent.size)
        val q = r.state.value.queue.single(); assertNotNull(q.refused); r.discard(q.key); assertEquals(emptyList(), r.state.value.queue)
    }

    @Test fun `a server in trouble keeps the queue for later`() = runBlocking {
        val r = repo(); r.refresh(); writes += MockResponse().setSocketPolicy(SocketPolicy.DISCONNECT_AFTER_REQUEST); r.act(order(r), OwnerAction.Accept)
        writes += error(500, "internal", "Something went wrong on the counter."); assertFalse(r.flush()); assertNull(r.state.value.queue.single().refused)
        assertTrue(r.flush()); assertEquals("accepted", status)
    }

    @Test fun `steps done offline go out in order, and undo takes the later ones too`() = runBlocking {
        status = "paid"; val r = repo(); r.refresh()
        repeat(2) { writes += MockResponse().setSocketPolicy(SocketPolicy.DISCONNECT_AFTER_REQUEST) }
        r.act(order(r), OwnerAction.StartMaking); r.act(order(r), OwnerAction.Finishing); assertEquals("finishing", order(r).status); assertEquals(2, r.state.value.queue.size)
        val twin = CounterRepo(File(dir, "twin").also { File(dir, "queue.json").copyTo(File(it, "queue.json")) }, api()); twin.discard(twin.state.value.queue.first().key); assertEquals(emptyList(), twin.state.value.queue)
        writes.clear(); sent.clear(); assertTrue(r.flush()); assertEquals("finishing", status); assertEquals(2, sent.size)
    }

    @Test fun `new and paid orders are announced once`() = runBlocking {
        val r = repo(); assertEquals(emptyList(), r.refresh()); status = "paid"; assertEquals(listOf(AlertKind.PAID), r.refresh().map { it.kind }); assertEquals(emptyList(), r.refresh())
    }

    @Test fun `the saved copy opens without a connection, and never keeps the download link`() = runBlocking {
        val r = repo(); assertNull(r.saved(ID)); assertNotNull(r.order(ID).modelUrl); assertEquals("Asha Rao", r.saved(ID)!!.order.customer.name); assertNull(r.saved(ID)!!.modelUrl)
        r.refresh(); val later = repo(); assertEquals(1, later.state.value.orders.size); later.wipe(); assertNull(later.saved(ID)); assertEquals(emptyList(), repo().state.value.orders); assertNull(r.saved("../../x"))
    }

    @Test fun `a sale from this phone shows before the site catches up, and public pages never get the token`() = runBlocking {
        val r = repo(); r.refreshCabinet(); assertTrue(r.state.value.cabinet!!.pieces.single().canMarkSold); r.markSold("ink"); assertEquals("sold", r.state.value.cabinet!!.pieces.single().status)
        r.refreshCabinet(); assertEquals("sold", r.state.value.cabinet!!.pieces.single().status, "catalog-state is cached for a minute")
        repeat(server.requestCount) { val q = server.takeRequest(1, TimeUnit.SECONDS)!!; if (q.requestUrl!!.queryParameter("__p")?.startsWith("owner/") != true) assertNull(q.getHeader("Authorization"), q.path) }
        assertEquals(4, r.rebuild())
    }

    private fun fails(block: suspend () -> Unit): ApiError = runBlocking { assertFailsWith<ApiError> { block() } }
    @Test fun `each failure says what to do about it`() {
        token = "wrong"; assertEquals("The counter did not accept this token.", fails { api().orders() }.message); token = "secret"
        fun answer(r: MockResponse) { server.dispatcher = object : Dispatcher() { override fun dispatch(request: RecordedRequest) = r } }
        answer(error(503, "not_configured", "The counter is not configured.")); assertTrue(fails { api().orders() }.message!!.contains("not switched on"))
        answer(json("<html>not found</html>", 404)); assertEquals("There is no counter at this address.", fails { api().orders() }.message)
        answer(json("<html>hello</html>")); assertEquals("not_a_counter", fails { api().orders() }.code)
        answer(error(500, "internal", "x")); assertTrue(fails { api().orders() }.message!!.contains("error 500"))
        assertEquals("not_found", fails { api().order("../owner") }.code)
        server.shutdown(); val e = runBlocking { assertFailsWith<IOException> { api().orders() } }; assertFalse(e is ApiError, "no answer is not a refusal")
    }

    @Test fun `a redirect to another site never carries the token there`() {
        val other = MockWebServer(); other.enqueue(json("""{"orders":[]}""")); other.start()
        try {
            server.dispatcher = object : Dispatcher() { override fun dispatch(request: RecordedRequest) = MockResponse().setResponseCode(308).setHeader("Location", other.url("/x").newBuilder().host("127.0.0.1").build().toString()) }
            val e = runBlocking { assertFailsWith<ApiError> { OwnerApi({ "http://localhost:${server.port}" }, { token }).orders() } }
            assertEquals("moved", e.code); assertEquals(0, other.requestCount)
        } finally { other.shutdown() }
    }

    @Test fun `a redirect within the site keeps the token`() = runBlocking {
        val old = server.dispatcher
        server.dispatcher = object : Dispatcher() { override fun dispatch(request: RecordedRequest) = if (request.path!!.startsWith("/api/counter/?")) MockResponse().setResponseCode(308).setHeader("Location", "/again/" + request.path!!.substringAfter("counter/")) else old.dispatch(request) }
        assertEquals(1, api().orders().size)
    }

    @Test fun `the live topic is read, and joined again when it drops`() = runBlocking {
        val line = """{"event":"message","title":"Paid","message":"$ID / 1","priority":4,"click":"asoc-counter://orders/$ID"}"""
        var calls = 0
        server.dispatcher = object : Dispatcher() { override fun dispatch(request: RecordedRequest): MockResponse { calls++; assertEquals("/orders-topic/json", request.path); assertEquals("Bearer t", request.getHeader("Authorization")); return MockResponse().setBody("{\"event\":\"open\"}\n$line\n") } }
        val got = withTimeout(10_000) { NtfyStream(server.url("/").toString(), "orders-topic", "t").pushes(firstWaitMs = 20).take(2).toList() }
        assertEquals(listOf(PushKind.PAID, PushKind.PAID), got.map { it.kind }); assertEquals(ID, got[0].orderId); assertTrue(calls >= 2)
    }
}
