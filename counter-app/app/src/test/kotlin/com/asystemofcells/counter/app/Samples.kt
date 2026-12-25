package com.asystemofcells.counter.app

import com.asystemofcells.counter.core.*
import com.asystemofcells.counter.data.SavedCabinet
import com.asystemofcells.counter.data.Settings
import java.time.Instant

/** Made-up orders for the screen tests. */
object Samples {
    val now: Long = Instant.parse("2026-12-22T12:00:00Z").toEpochMilli()
    private fun id(n: Int) = "01M6NEZEM0484K9J3H01KDEP%02d".format(n)
    private fun row(n: Int, kind: String, s: Status, at: String, who: String, city: String, total: Int, what: String) = OrderSummary(id(n), kind, s.wire, at, Machine.nextAction(kind, s), SummaryCustomer(who, city, "IN"), total, summary = what)
    val orders = listOf(
        row(1, "print", Status.REVIEWING, "2026-12-22T09:10:00Z", "Asha", "Hyderabad", 1477, "planter-ring.stl"),
        row(2, "cabinet", Status.PLACED, "2026-12-22T11:35:00Z", "Farid", "Pune", 2030, "Glass inkwell, 1962"),
        row(3, "cabinet", Status.ACCEPTED, "2026-12-21T06:00:00Z", "Meera", "Chennai", 6600, "Hyle cell, brass, Glass inkwell, 1962"),
        row(4, "print", Status.IN_PRODUCTION, "2026-12-19T06:00:00Z", "Joseph", "Mangaluru", 14770, "drawer-divider-long-version-final.3mf"),
        row(5, "cabinet", Status.PAID, "2026-12-20T06:00:00Z", "Lakshmi", "Thiruvananthapuram", 2480, "Hyle cell, brass"),
        row(6, "print", Status.DISPATCHED, "2026-12-15T06:00:00Z", "Kabir", "Jaipur", 899, "hook.obj"),
    )
    val closed = listOf(row(7, "cabinet", Status.DELIVERED, "2026-11-02T06:00:00Z", "Asha", "Warangal", 3280, "Pocket compass, brass"), row(8, "print", Status.CANCELLED, "2026-10-21T06:00:00Z", "Ashwin", "Kochi", 512, "clip.stl"))
    val settings = Settings()
    val state = UiState(connected = true, orders = orders, closed = closed, at = now - 120_000, settings = settings, alertsOn = true, cabinet = SavedCabinet(listOf(
        Piece("inkwell-1962", "Glass inkwell, 1962", 1800, false, "reserved", "2026-12-24T09:00:00Z"), Piece("pocket-compass", "Pocket compass, brass", 3200, false, "available"),
        Piece("hyle-cell-brass", "Hyle cell, brass", 2400, true, "available", left = 7, size = 12), Piece("map-1911", "Survey map, 1911", 5400, false, "sold")), now))

    private val item = """{"model":{"name":"planter-ring.stl","sha256":"a","bytes":684,"ext":"stl"},"settings":{},"estimate":{"massG":42.3,"printMin":260,"supports":true,"manifold":true},"tier":"supports-removed","qty":2,"colour":"Black","filament":"PLA"}"""
    fun print(s: Status = Status.REVIEWING, n: Int = 1): OrderDetail {
        val past = s.ordinal >= Status.ACCEPTED.ordinal && s.ordinal <= Status.DELIVERED.ordinal; val paid = past && s != Status.ACCEPTED
        return OrderDetail(Order(id(n), "print", "2026-12-22T09:10:00Z", s.wire, Customer("Asha Rao", "asha@example.com", "+919999999999"), ShipTo("12 Example Road", "Banjara Hills", "Hyderabad", "Telangana", "500034", "IN"),
            items = listOf(CounterJson.parseToJsonElement(item)), quote = Quote(598.0, 758.8, 40.0, 80.0, 1477, 295, grams = 87), accepted = if (past) Accepted("2026-12-22T10:00:00Z", 1600, "Thicker walls, so it will not crack.") else null,
            payment = if (past) Payment(shortUrl = "https://rzp.io/x", status = if (paid) "paid" else "created") else null, fulfilment = if (s >= Status.DISPATCHED && past) Fulfilment(carrier = "India Post", tracking = "EE123456789IN") else Fulfilment(),
            customerNote = "Can the ring fit a 14 cm pot?", flags = listOf("client-estimate", "long-print"), emailVerified = true),
            listOf(Event("2026-12-22T09:10:00Z", "placed", "placed"), Event("2026-12-22T09:12:00Z", "reviewing", "reviewing")) + (if (past) listOf(Event("2026-12-22T10:00:00Z", "accepted", "accepted", "Thicker walls, so it will not crack.")) else emptyList()) + if (paid) listOf(Event("2026-12-22T11:00:00Z", "paid", "paid")) else emptyList(),
            modelUrl = "https://files.example/x")
    }
    val cabinet = OrderDetail(Order(id(5), "cabinet", "2026-12-20T06:00:00Z", "paid", Customer("Lakshmi Narayanan", "l@example.com"), ShipTo("4 Example Lane", "", "Thiruvananthapuram", "Kerala", "695001", "IN"),
        items = listOf(CounterJson.parseToJsonElement("""{"item":"hyle-cell-brass","title":"Hyle cell, brass","qty":2,"unitInr":2400,"kind":"made"}"""), CounterJson.parseToJsonElement("""{"item":"inkwell-1962","title":"Glass inkwell, 1962","qty":1,"unitInr":1800,"kind":"curiosity"}""")),
        quote = Quote(6600.0, total = 6600), accepted = Accepted("2026-12-20T07:00:00Z", 6600), payment = Payment(status = "paid")),
        listOf(Event("2026-12-20T06:00:00Z", "placed"), Event("2026-12-20T07:00:00Z", "accepted"), Event("2026-12-20T08:00:00Z", "paid"), Event("2026-12-20T08:00:01Z", "double-sale")))
}
