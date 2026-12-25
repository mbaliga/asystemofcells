package com.asystemofcells.counter.core

import kotlinx.serialization.Serializable

/**
 * One thing the owner did, kept until the server has it. It is written to disk before it is sent, so a lost
 * connection or a closed app never loses it, and [key] stays the same through every retry.
 */
@Serializable data class QueuedAction(
    val key: String, val orderId: String, /** The status the order should end in, in the server's own words. */ val target: String,
    val kind: String, val createdAt: Long, val total: Int? = null, val note: String? = null, val reason: String? = null,
    val carrier: String? = null, val tracking: String? = null,
    /** Counted up before each send: above zero, the server may already have it. */ val attempts: Int = 0,
    /** Set when the server refused it for good; the owner clears it. */ val refused: String? = null,
)

enum class Replay { SEND, ALREADY_DONE, NO_LONGER_POSSIBLE }

object Actions {
    private val PATH = listOf(Status.PLACED, Status.REVIEWING, Status.ACCEPTED, Status.PAID, Status.IN_PRODUCTION, Status.FINISHING, Status.DISPATCHED, Status.DELIVERED)

    /**
     * What to do with an action that may have reached the server already. The owner endpoints do not know the
     * idempotency key, and a second reject would write to the customer twice, so a retry looks at the order first.
     */
    fun replay(kind: String, current: Status, target: Status): Replay = when {
        current == target -> Replay.ALREADY_DONE
        Machine.canTransition(kind, current, target) -> Replay.SEND
        current in PATH && target in PATH && PATH.indexOf(current) > PATH.indexOf(target) -> Replay.ALREADY_DONE
        else -> Replay.NO_LONGER_POSSIBLE
    }

    /** The status an order will have once its queued actions are sent; null when nothing is queued for it. */
    fun expected(id: String, queue: List<QueuedAction>): Status? =
        queue.lastOrNull { it.orderId == id && it.refused == null }?.let { Status.of(it.target) }

    /** The list as it will be, so the inbox moves on at once instead of waiting for a connection. */
    fun apply(orders: List<OrderSummary>, queue: List<QueuedAction>): List<OrderSummary> = orders.mapNotNull { o ->
        val s = expected(o.id, queue) ?: return@mapNotNull o
        val accept = queue.lastOrNull { it.orderId == o.id && it.target == Status.ACCEPTED.wire && it.refused == null }
        if (!Machine.isOpen(s)) null
        else o.copy(status = s.wire, nextAction = Machine.nextAction(o.kind, s), total = accept?.total ?: o.total)
    }

    fun target(a: OwnerAction): Status = when (a) {
        OwnerAction.Accept -> Status.ACCEPTED; OwnerAction.Reject -> Status.REJECTED; OwnerAction.StartMaking -> Status.IN_PRODUCTION
        OwnerAction.Finishing -> Status.FINISHING; OwnerAction.Dispatch -> Status.DISPATCHED; OwnerAction.Delivered -> Status.DELIVERED
    }
}

/** The same checks the server makes, so the owner hears about a mistake before the call and not after it. */
object Forms {
    /** Null when the form is fine. [total] blank means the quoted total. */
    fun accept(quote: Quote, total: String, note: String): String? {
        val t = if (total.isBlank()) quote.total else total.trim().toIntOrNull() ?: return "The total must be a whole number of rupees."
        return when {
            t < 1 -> "The total must be at least ₹1."
            t > 10_000_000 -> "That total is too large."
            t > quote.total + quote.bandInr && note.isBlank() -> "Above ${Money.inr(quote.total + quote.bandInr)}, the customer needs a note saying why."
            note.trim().length > 1000 -> "The note is too long."
            else -> null
        }
    }

    fun reject(reason: String): String? = when {
        reason.isBlank() -> "The customer needs a reason."
        reason.trim().length > 1000 -> "The reason is too long."
        else -> null
    }

    fun dispatch(carrier: String, tracking: String): String? = when {
        carrier.isBlank() -> "Who is carrying it?"
        tracking.isBlank() -> "The customer needs a tracking number."
        carrier.trim().length > 80 || tracking.trim().length > 80 -> "Keep both under 80 characters."
        else -> null
    }

    /** Tidies a typed address to an origin, or explains what is wrong. The token goes there, so it has to be https. */
    fun address(raw: String, allowLocalHttp: Boolean = false): Result<String> {
        val s = raw.trim().trimEnd('/')
        if (s.isEmpty()) return Result.failure(IllegalArgumentException("Enter the shop's address."))
        val full = if (s.contains("://")) s else "https://$s"
        val m = Regex("^(https?)://([A-Za-z0-9.-]+(?::[0-9]{1,5})?)(/.*)?$").find(full) ?: return Result.failure(IllegalArgumentException("That does not look like a web address."))
        val (scheme, host, path) = m.destructured
        val local = allowLocalHttp && host.substringBefore(':') in setOf("localhost", "127.0.0.1", "10.0.2.2")
        if (scheme.lowercase() == "http" && !local) return Result.failure(IllegalArgumentException("The address must start with https, because the token is sent to it."))
        if (!local && '.' !in host) return Result.failure(IllegalArgumentException("That does not look like a web address."))
        if (path.isNotEmpty()) return Result.failure(IllegalArgumentException("Only the site's address, with nothing after it."))
        return Result.success("${scheme.lowercase()}://${host.lowercase()}")
    }
}
