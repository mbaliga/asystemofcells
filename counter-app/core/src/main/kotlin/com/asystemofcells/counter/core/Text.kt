package com.asystemofcells.counter.core

import java.time.Duration
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

object Money {
    /** Rupees with Indian grouping: 1477 is ₹1,477 and 147700 is ₹1,47,700. */
    fun inr(n: Int): String {
        val s = kotlin.math.abs(n.toLong()).toString()
        val tail = s.takeLast(3); val head = s.dropLast(3)
        val grouped = if (head.isEmpty()) tail else head.reversed().chunked(2).joinToString(",").reversed() + "," + tail
        return (if (n < 0) "-₹" else "₹") + grouped
    }
}

object When {
    private fun instant(iso: String?): Instant? = iso?.let { runCatching { Instant.parse(it) }.getOrNull() }

    /** How long an order has waited: "now", "12 min", "5 h", "3 d". */
    fun age(iso: String, nowMs: Long): String {
        val t = instant(iso) ?: return ""
        val m = Duration.between(t, Instant.ofEpochMilli(nowMs)).toMinutes()
        return when { m < 1 -> "now"; m < 60 -> "$m min"; m < 48 * 60 -> "${m / 60} h"; else -> "${m / (24 * 60)} d" }
    }

    fun stamp(iso: String?, zone: ZoneId = ZoneId.systemDefault()): String =
        instant(iso)?.atZone(zone)?.format(DateTimeFormatter.ofPattern("d MMM, HH:mm", Locale.ENGLISH)).orEmpty()

    fun stamp(ms: Long, zone: ZoneId = ZoneId.systemDefault()): String =
        Instant.ofEpochMilli(ms).atZone(zone).format(DateTimeFormatter.ofPattern("d MMM, HH:mm", Locale.ENGLISH))
}

/** Plain words for the server's codes. An unknown code is shown as it came: never hide something new. */
object Words {
    fun status(s: String): String = when (Status.of(s)) {
        Status.PLACED -> "Placed"; Status.REVIEWING -> "To decide"; Status.ACCEPTED -> "Waiting for payment"; Status.PAID -> "Paid"
        Status.IN_PRODUCTION -> "Being made"; Status.FINISHING -> "Finishing"; Status.DISPATCHED -> "Sent"; Status.DELIVERED -> "Delivered"
        Status.REJECTED -> "Rejected"; Status.CANCELLED -> "Cancelled by the customer"; Status.EXPIRED -> "Expired"; Status.REFUNDED -> "Refunded"
        null -> s
    }

    fun event(type: String): String = when (type) {
        "placed" -> "Order placed"; "reviewing" -> "Model received"; "accepted" -> "Accepted, payment link sent"; "paid" -> "Paid"
        "in_production" -> "Making started"; "finishing" -> "Finishing started"; "dispatched" -> "Sent"; "delivered" -> "Delivered"
        "rejected" -> "Rejected"; "cancelled" -> "Cancelled by the customer"; "expired" -> "Expired"; "refunded" -> "Refunded"
        "emailVerified" -> "Email confirmed"; "model-deleted" -> "Model deleted from storage"
        "double-sale" -> "Paid, but the piece belongs to another order"; "paid-after-close" -> "Paid after the order closed"
        "paid-unknown-link" -> "Paid on an unknown link"
        else -> type
    }

    /** What the owner asked for, while the server does not have it yet. */
    fun step(target: String): String = when (Status.of(target)) {
        Status.ACCEPTED -> "accept"; Status.REJECTED -> "reject"; Status.IN_PRODUCTION -> "start making"
        Status.FINISHING -> "start finishing"; Status.DISPATCHED -> "mark as sent"; Status.DELIVERED -> "mark as delivered"
        else -> target
    }

    fun flag(f: String): String = when (f) {
        "client-estimate" -> "the estimate came from the customer's browser"
        "non-manifold" -> "the model has holes"; "long-print" -> "a long print"; "intl" -> "ships abroad"
        else -> f
    }

    fun tier(t: String): String = when (t) { "as-is" -> "as it comes"; "supports-removed" -> "supports removed"; "processed" -> "sanded"; else -> t }

    fun minutes(m: Double): String { val t = m.toInt(); return if (t < 60) "$t min" else if (t % 60 == 0) "${t / 60} h" else "${t / 60} h ${t % 60} min" }

    /** Things in an order's history that mean money has to go back or be matched by hand. */
    fun trouble(events: List<Event>): List<String> = events.mapNotNull {
        when (it.type) {
            "double-sale" -> "Two customers paid for one piece. Refund one of them in Razorpay."
            "paid-after-close" -> "The customer paid after this order closed. Refund it in Razorpay."
            "paid-unknown-link" -> "A payment came in on a link this order does not know. Check it in Razorpay."
            else -> null
        }
    }.distinct()
}

object Search {
    val ORDER_ID = Regex("^[0-9A-HJKMNP-TV-Z]{26}$")

    /** Every word has to match somewhere: name, city, item, order id, or the status in plain words. */
    fun find(orders: List<OrderSummary>, query: String): List<OrderSummary> {
        val words = query.lowercase().split(Regex("\\s+")).filter { it.isNotBlank() }
        if (words.isEmpty()) return emptyList()
        return orders.filter { o ->
            val hay = listOf(o.id, o.customer.firstName, o.customer.city, o.summary, o.kind, Words.status(o.status), o.total.toString()).joinToString(" ").lowercase()
            words.all { it in hay }
        }
    }

    /** A pasted order number opens the order even when no list has it. */
    fun orderId(query: String): String? = query.trim().uppercase().takeIf { ORDER_ID.matches(it) }
}
