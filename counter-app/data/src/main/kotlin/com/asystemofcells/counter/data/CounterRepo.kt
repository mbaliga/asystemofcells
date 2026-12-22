package com.asystemofcells.counter.data

import com.asystemofcells.counter.core.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.serialization.Serializable
import kotlinx.serialization.builtins.ListSerializer
import java.io.File
import java.io.IOException
import java.util.UUID

@Serializable data class SavedOrders(val orders: List<OrderSummary>, val at: Long)
@Serializable data class SavedCabinet(val pieces: List<Piece>, val at: Long, val soldHere: Set<String> = emptySet())

data class RepoState(
    /** The server's list as last seen, before queued actions are laid over it. Null until the first fetch. */ val server: List<OrderSummary>? = null,
    val at: Long? = null, val queue: List<QueuedAction> = emptyList(), val closed: List<OrderSummary> = emptyList(), val cabinet: SavedCabinet? = null,
) {
    val orders: List<OrderSummary> get() = Actions.apply(server.orEmpty(), queue)
}

sealed interface Sent {
    data object Done : Sent
    /** Kept on the phone; it goes out when there is a connection. */ data object Waiting : Sent
    data class Refused(val why: String) : Sent
}

/** The orders on this phone, and the queue of what the owner did. No Android in here, so all of it is tested on the JVM. */
class CounterRepo(private val dir: File, private val api: OwnerApi, private val now: () -> Long = System::currentTimeMillis) {
    private val ordersFile = JsonFile(File(dir, "orders.json"), SavedOrders.serializer())
    private val closedFile = JsonFile(File(dir, "closed.json"), SavedOrders.serializer())
    private val queueFile = JsonFile(File(dir, "queue.json"), ListSerializer(QueuedAction.serializer()))
    private val cabinetFile = JsonFile(File(dir, "cabinet.json"), SavedCabinet.serializer())
    private fun detailFile(id: String) = JsonFile(File(File(dir, "orders"), "$id.json"), OrderDetail.serializer())

    private val sending = Mutex()
    private val _state = MutableStateFlow(load())
    val state: StateFlow<RepoState> = _state.asStateFlow()

    private fun load(): RepoState {
        val o = ordersFile.read()
        return RepoState(o?.orders, o?.at, queueFile.read().orEmpty(), closedFile.read()?.orders.orEmpty(), cabinetFile.read())
    }

    // ---- reading ----

    /** Fetches the open orders and returns what is new since the list this phone last had. */
    suspend fun refresh(): List<Alert> {
        val before = _state.value.orders.takeIf { _state.value.server != null }
        val fresh = api.orders(); val at = now()
        ordersFile.write(SavedOrders(fresh, at))
        _state.update { it.copy(server = fresh, at = at) }
        return Alerts.diff(before, _state.value.orders)
    }

    /** Every order of the last 14 months, for search. */
    suspend fun refreshClosed() {
        val open = _state.value.server.orEmpty().map { it.id }.toSet()
        val closed = api.orders(all = true).filter { it.id !in open }
        closedFile.write(SavedOrders(closed, now())); _state.update { it.copy(closed = closed) }
    }

    fun saved(id: String): OrderDetail? = if (Search.orderId(id) == id) detailFile(id).read() else null
    /** The download link lives 15 minutes, so it is never saved. */
    suspend fun order(id: String): OrderDetail = api.order(id).also { detailFile(id).write(it.copy(modelUrl = null)) }

    suspend fun refreshCabinet() {
        val catalog = api.catalog(); val st = api.catalogState()
        val stillLagging = _state.value.cabinet?.soldHere.orEmpty().filter { st.items[it]?.status != "sold" }.toSet()
        saveCabinet(SavedCabinet(Cabinet.merge(catalog, st, stillLagging), now(), stillLagging))
    }
    private fun saveCabinet(c: SavedCabinet) { cabinetFile.write(c); _state.update { it.copy(cabinet = c) } }

    // ---- doing ----

    suspend fun markSold(item: String) {
        api.markSoldOffline(item)
        _state.value.cabinet?.let { c -> saveCabinet(c.copy(pieces = c.pieces.map { if (it.item == item) it.copy(status = "sold", reservedUntil = null) else it }, soldHere = c.soldHere + item)) }
    }
    suspend fun rebuild(): Int? = api.rebuild()

    /** Writes the action down, then tries to send it. */
    suspend fun act(order: OrderSummary, action: OwnerAction, total: Int? = null, note: String? = null, reason: String? = null, carrier: String? = null, tracking: String? = null): Sent {
        val a = QueuedAction(UUID.randomUUID().toString(), order.id, Actions.target(action).wire, order.kind, now(), total, note?.trim()?.ifEmpty { null }, reason?.trim(), carrier?.trim(), tracking?.trim())
        editQueue { q -> q.filterNot { it.orderId == a.orderId && it.refused != null } + a }
        flush(watching = a.key)
        val left = _state.value.queue.firstOrNull { it.key == a.key } ?: return Sent.Done
        // Refused while the owner is looking at it: say so now, and do not keep it.
        return left.refused?.let { why -> discard(a.key); Sent.Refused(why) } ?: Sent.Waiting
    }

    /** Takes back an action that has not been sent, and whatever was queued on top of it. */
    fun discard(key: String) = editQueue { q ->
        val gone = q.firstOrNull { it.key == key } ?: return@editQueue q
        val from = q.indexOf(gone)
        q.filterIndexed { i, it -> !(it.orderId == gone.orderId && i >= from) }
    }

    /** Sends what is waiting, oldest first; an order whose action is stuck keeps its later ones back. True when nothing is left to send. */
    suspend fun flush(watching: String? = null): Boolean = sending.withLock {
        val stuck = mutableSetOf<String>()
        for (key in _state.value.queue.map { it.key }) {
            val a = _state.value.queue.firstOrNull { it.key == key } ?: continue
            if (a.refused != null || a.orderId in stuck) { stuck += a.orderId; continue }
            try {
                val go = if (a.attempts == 0) Replay.SEND else {
                    val o = api.order(a.orderId).order
                    Actions.replay(o.kind, Status.of(o.status) ?: Status.PLACED, Status.of(a.target)!!)
                }
                when (go) {
                    Replay.SEND -> { editQueue { q -> q.map { if (it.key == key) it.copy(attempts = it.attempts + 1) else it } }; api.send(a) }
                    Replay.ALREADY_DONE -> {}
                    Replay.NO_LONGER_POSSIBLE -> throw ApiError(409, "bad_state", "The order changed before this could be sent.")
                }
                landed(a)
            } catch (e: ApiError) {
                stuck += a.orderId
                // Busy, signed out or broken for now: keep it, unless the owner is waiting for the answer. Anything else is the server's final word.
                val later = key != watching && (e.status >= 500 || e.status == 429 || e.status == 401 || e.code == "in_progress")
                if (!later) editQueue { q -> q.map { if (it.key == key) it.copy(refused = e.message) else it } }
            } catch (e: IOException) {
                return@withLock false // no connection: the rest would fail the same way
            }
        }
        _state.value.queue.none { it.refused == null }
    }

    /** The server has it: drop it from the queue and move the saved list on, so nothing flickers back before the next fetch. */
    private fun landed(a: QueuedAction) {
        val moved = _state.value.server?.let { Actions.apply(it, listOf(a)) }
        if (moved != null) { ordersFile.write(SavedOrders(moved, _state.value.at ?: now())); _state.update { it.copy(server = moved) } }
        editQueue { q -> q.filterNot { it.key == a.key } }
    }

    private fun editQueue(f: (List<QueuedAction>) -> List<QueuedAction>) = synchronized(queueFile) {
        val next = f(_state.value.queue); queueFile.write(next); _state.update { it.copy(queue = next) }
    }

    /** Removes every order and queued action from this phone. */
    fun wipe() { dir.deleteRecursively(); _state.value = RepoState() }
}
