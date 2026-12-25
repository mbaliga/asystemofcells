package com.asystemofcells.counter.core

import java.io.File
import java.nio.file.Files
import kotlin.test.*

private fun o(id: String, kind: String, status: Status, total: Int = 1000, name: String = "Asha", city: String = "Pune", what: String = "cube.stl") =
    OrderSummary(id, kind, status.wire, "2026-11-01T00:00:00Z", Machine.nextAction(kind, status), SummaryCustomer(name, city, "IN"), total, summary = what)
private fun q(id: String, target: Status, key: String = id + target, total: Int? = null, refused: String? = null) = QueuedAction(key, id, target.wire, "print", 0, total = total, refused = refused)

class QueueTest {
    @Test fun `a retry sends only what the server does not have yet`() {
        assertEquals(Replay.SEND, Actions.replay("print", Status.REVIEWING, Status.ACCEPTED))
        assertEquals(Replay.ALREADY_DONE, Actions.replay("print", Status.ACCEPTED, Status.ACCEPTED))
        assertEquals(Replay.ALREADY_DONE, Actions.replay("print", Status.PAID, Status.ACCEPTED), "accepted, and paid since")
        assertEquals(Replay.ALREADY_DONE, Actions.replay("print", Status.REJECTED, Status.REJECTED), "a second reject would write to the customer twice")
        assertEquals(Replay.NO_LONGER_POSSIBLE, Actions.replay("print", Status.CANCELLED, Status.ACCEPTED))
        assertEquals(Replay.NO_LONGER_POSSIBLE, Actions.replay("print", Status.PAID, Status.REJECTED))
        assertEquals(Replay.NO_LONGER_POSSIBLE, Actions.replay("print", Status.PAID, Status.DISPATCHED), "a step is missing")
        assertEquals(Replay.SEND, Actions.replay("cabinet", Status.PAID, Status.DISPATCHED))
    }

    @Test fun `every owner action has a target its state allows`() {
        for (kind in listOf("print", "cabinet")) for (s in Status.entries) for (a in OwnerAction.available(kind, s)) assertEquals(Replay.SEND, Actions.replay(kind, s, Actions.target(a)), "$kind $s $a")
    }

    @Test fun `queued actions move the inbox on at once`() {
        val list = listOf(o("a", "print", Status.REVIEWING), o("b", "print", Status.PAID), o("c", "cabinet", Status.PLACED))
        val seen = Actions.apply(list, listOf(q("a", Status.ACCEPTED, total = 1200), q("b", Status.IN_PRODUCTION), q("b", Status.FINISHING), q("c", Status.REJECTED)))
        assertEquals(listOf("a", "b"), seen.map { it.id }, "a rejected order leaves the list")
        assertEquals("waiting-for-payment", seen[0].nextAction); assertEquals(1200, seen[0].total)
        assertEquals("finishing", seen[1].status); assertEquals("make", seen[1].nextAction)
        assertEquals(list, Actions.apply(list, listOf(q("a", Status.ACCEPTED, refused = "no"))), "a refused action changes nothing")
        assertEquals(Status.FINISHING, Actions.expected("b", listOf(q("b", Status.IN_PRODUCTION), q("b", Status.FINISHING)))); assertNull(Actions.expected("z", emptyList()))
    }

    private val quote = Quote(total = 1477, bandInr = 295)
    @Test fun `accepting checks the total the way the server does`() {
        assertNull(Forms.accept(quote, "", "")); assertNull(Forms.accept(quote, "1772", "")); assertNull(Forms.accept(quote, "900", ""))
        assertNotNull(Forms.accept(quote, "1773", "")); assertNull(Forms.accept(quote, "1773", "Thicker walls"))
        assertNotNull(Forms.accept(quote, "0", "")); assertNotNull(Forms.accept(quote, "12.5", "")); assertNotNull(Forms.accept(quote, "10000001", "x")); assertNotNull(Forms.accept(quote, "", "x".repeat(1001)))
    }

    @Test fun `rejecting needs a reason, sending needs a carrier and a number`() {
        assertNotNull(Forms.reject("  ")); assertNull(Forms.reject("Too thin to print."))
        assertNotNull(Forms.dispatch("", "EE1")); assertNotNull(Forms.dispatch("India Post", " ")); assertNull(Forms.dispatch("India Post", "EE1")); assertNotNull(Forms.dispatch("x".repeat(81), "EE1"))
    }

    @Test fun `the address must be a plain https origin`() {
        assertEquals("https://www.example.com", Forms.address(" www.Example.com/ ").getOrThrow())
        assertEquals("https://shop.example.com:8443", Forms.address("https://shop.example.com:8443").getOrThrow())
        for (bad in listOf("", "http://example.com", "example", "https://example.com/api", "ftp://example.com", "https://a b.com", "https://user:pw@example.com", "http://10.0.2.2:8789")) assertTrue(Forms.address(bad).isFailure, bad)
        assertEquals("http://10.0.2.2:8789", Forms.address("http://10.0.2.2:8789", allowLocalHttp = true).getOrThrow())
        assertTrue(Forms.address("http://example.com", allowLocalHttp = true).isFailure)
    }

    @Test fun `money and time read the way they are said here`() {
        assertEquals(listOf("₹0", "₹999", "₹1,477", "₹12,345", "₹1,47,700", "₹1,23,45,678", "-₹2,000"), listOf(0, 999, 1477, 12345, 147700, 12345678, -2000).map(Money::inr))
        val t = java.time.Instant.parse("2026-11-05T09:00:00Z").toEpochMilli()
        fun age(min: Long) = When.age("2026-11-05T09:00:00.000Z", t + min * 60_000)
        assertEquals(listOf("now", "12 min", "5 h", "47 h", "2 d", "10 d"), listOf(0L, 12, 5 * 60, 47 * 60, 48 * 60, 10 * 24 * 60).map(::age))
        assertEquals("now", age(-30)); assertEquals("", When.age("nonsense", t))
        assertEquals("5 Nov, 14:30", When.stamp("2026-11-05T09:00:00Z", java.time.ZoneId.of("Asia/Kolkata")))
        assertEquals(listOf("45 min", "2 h", "4 h 20 min"), listOf(45.0, 120.0, 260.0).map(Words::minutes))
    }

    @Test fun `alerts say what is new and nothing twice`() {
        val a = o("a", "print", Status.REVIEWING); val b = o("b", "cabinet", Status.ACCEPTED); val c = o("c", "cabinet", Status.DISPATCHED)
        assertEquals(emptyList(), Alerts.diff(null, listOf(a, b)), "the first list is the starting point")
        assertEquals(emptyList(), Alerts.diff(listOf(a, b), listOf(a, b)))
        assertEquals(listOf(AlertKind.NEW_ORDER to "a"), Alerts.diff(listOf(b), listOf(a, b)).map { it.kind to it.orderId })
        assertEquals(listOf(AlertKind.PAID to "b"), Alerts.diff(listOf(a, b), listOf(a, o("b", "cabinet", Status.PAID))).map { it.kind to it.orderId })
        assertEquals(listOf(AlertKind.NEW_ORDER), Alerts.diff(listOf(o("p", "print", Status.PLACED)), listOf(o("p", "print", Status.REVIEWING))).map { it.kind }, "a print waits for its file first")
        assertEquals(emptyList(), Alerts.diff(emptyList(), listOf(o("p", "print", Status.PLACED))))
        assertEquals(listOf(AlertKind.GONE to "b"), Alerts.diff(listOf(b, c), emptyList()).map { it.kind to it.orderId }, "a delivered order leaving is no news")
    }

    @Test fun `search needs every word, and knows an order number`() {
        val list = listOf(o("01M6NEZEM0484K9J3H01KDEPTV", "print", Status.REVIEWING), o("01M6NEZEM0YX6J9WAGYP7JCQSJ", "cabinet", Status.DELIVERED, name = "Farid", city = "Hyderabad", what = "Glass inkwell, 1962"))
        assertEquals(1, Search.find(list, "farid ink").size); assertEquals(1, Search.find(list, "delivered").size); assertEquals(0, Search.find(list, "farid cube").size)
        assertEquals(2, Search.find(list, "01m6nezem0").size); assertEquals(0, Search.find(list, "   ").size)
        assertEquals("01M6NEZEM0484K9J3H01KDEPTV", Search.orderId(" 01m6nezem0484k9j3h01kdeptv ")); assertNull(Search.orderId("../../etc")); assertNull(Search.orderId("01M6"))
    }

    @Test fun `the cabinet joins the page and the ledger`() {
        val cat = mapOf("ink" to CatalogEntry("Inkwell", "curiosity", priceInr = 1800), "compass" to CatalogEntry("Compass", "curiosity", priceInr = 3200), "cell" to CatalogEntry("Hyle cell", "made", priceInr = 2400, editionSize = 12, editionSold = 3), "full" to CatalogEntry("Full", "made", editionSize = 2, editionSold = 0), "map" to CatalogEntry("Map", "curiosity"))
        val st = CatalogState(mapOf("ink" to PieceState("reserved", "2026-11-07T09:00:00Z"), "compass" to PieceState("sold"), "cell" to PieceState("available", soldQty = 5), "full" to PieceState(soldQty = 3)))
        val p = Cabinet.merge(cat, st, setOf("map")).associateBy { it.item }
        assertEquals("reserved", p["ink"]!!.status); assertEquals("2026-11-07T09:00:00Z", p["ink"]!!.reservedUntil); assertFalse(p["ink"]!!.canMarkSold)
        assertEquals("sold", p["compass"]!!.status); assertEquals(7, p["cell"]!!.left); assertFalse(p["cell"]!!.canMarkSold); assertEquals("sold", p["full"]!!.status); assertEquals(0, p["full"]!!.left)
        assertEquals("sold", p["map"]!!.status, "sold from this phone before the site caught up")
        assertTrue(Cabinet.merge(cat, CatalogState()).single { it.item == "ink" }.canMarkSold)
        assertEquals("ink", Cabinet.merge(cat, st).first().item, "what is on hold comes first")
    }

    @Test fun `unknown words are shown, not hidden, and trouble with money is said`() {
        assertEquals("something-new", Words.event("something-new")); assertEquals("odd", Words.status("odd")); assertEquals("new-flag", Words.flag("new-flag"))
        assertEquals(1, Words.trouble(listOf(Event("t", "double-sale"), Event("t", "double-sale"), Event("t", "paid"))).size)
    }

    @Test fun `the tick is short, never clips and ends in silence`() {
        for (step in 0..2) { val s = Tick.samples(step); assertTrue(s.size < Tick.RATE / 20); assertTrue(s.maxOf { kotlin.math.abs(it.toInt()) } in 1500..20000); assertTrue(kotlin.math.abs(s.last().toInt()) < 60) }
    }

    @Test fun `a saved file survives damage and is replaced whole`() {
        val dir = Files.createTempDirectory("counter").toFile(); val file = File(dir, "sub/state.json"); val f = JsonFile(file, CatalogState.serializer())
        assertNull(f.read()); f.write(CatalogState(mapOf("a" to PieceState("sold")))); assertEquals("sold", f.read()!!.items["a"]!!.status)
        assertEquals(listOf("state.json"), file.parentFile.list()!!.toList(), "no half-written file is left behind")
        file.writeText("{ broken"); assertNull(f.read()); f.clear(); assertFalse(file.exists()); dir.deleteRecursively()
    }
}
