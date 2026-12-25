package com.asystemofcells.counter.core

enum class AlertKind { NEW_ORDER, PAID, GONE }
data class Alert(val kind: AlertKind, val orderId: String, val title: String, val text: String)

object Alerts {
    /**
     * What changed between the list the owner last saw and a fresh one. The first list ever fetched announces
     * nothing. GONE means an order left the open list without the owner doing it here: cancelled or expired,
     * usually, so the caller looks the order up before it says which.
     */
    fun diff(before: List<OrderSummary>?, now: List<OrderSummary>): List<Alert> {
        if (before == null) return emptyList()
        val old = before.associateBy { it.id }
        val out = mutableListOf<Alert>()
        for (o in now) {
            val was = old[o.id]
            val who = "${o.customer.firstName}, ${o.customer.city}"
            if (o.nextAction == "decide" && was?.nextAction != "decide") out += Alert(AlertKind.NEW_ORDER, o.id, "New order, ${Money.inr(o.total)}", "$who / ${o.summary}")
            else if (o.status == Status.PAID.wire && was?.status != Status.PAID.wire) out += Alert(AlertKind.PAID, o.id, "Paid, ${Money.inr(o.total)}", "$who / ${o.summary}")
        }
        val still = now.map { it.id }.toSet()
        for (o in before) if (o.id !in still && Status.of(o.status)?.let { Machine.isOpen(it) && it != Status.DISPATCHED } == true) {
            out += Alert(AlertKind.GONE, o.id, "Order closed", "${o.customer.firstName}, ${o.customer.city} / ${o.summary}")
        }
        return out
    }
}
