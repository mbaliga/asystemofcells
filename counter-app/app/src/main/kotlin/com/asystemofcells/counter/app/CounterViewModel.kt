package com.asystemofcells.counter.app

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.asystemofcells.counter.BuildConfig
import com.asystemofcells.counter.core.*
import com.asystemofcells.counter.data.*
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.io.IOException

/** An order on screen. [detail] is null until there is something to show; [offline] marks the phone's own copy. */
data class OpenOrder(val id: String, val detail: OrderDetail? = null, val loading: Boolean = false, val offline: Boolean = false, val problem: String? = null)

data class UiState(
    val connected: Boolean = false, val orders: List<OrderSummary> = emptyList(), val closed: List<OrderSummary> = emptyList(), val at: Long? = null,
    val queue: List<QueuedAction> = emptyList(), val cabinet: SavedCabinet? = null, val cabinetProblem: String? = null, val cabinetLoading: Boolean = false,
    val loading: Boolean = false, val offline: Boolean = false, val problem: String? = null,
    val open: OpenOrder? = null, val busy: Boolean = false, val message: String? = null,
    val settings: Settings = Settings(), val alertsOn: Boolean = false, val connecting: Boolean = false, val connectProblem: String? = null, val hasNtfyToken: Boolean = false,
)

/** What the owner typed into a confirm screen. */
data class ActionForm(val total: Int? = null, val note: String? = null, val reason: String? = null, val carrier: String? = null, val tracking: String? = null)

/** Everything a screen can ask for. The defaults do nothing, so a screen can be drawn without an app around it. */
interface CounterActions {
    fun refresh() {}
    fun open(id: String) {}
    fun close() {}
    fun act(id: String, action: OwnerAction, form: ActionForm) {}
    fun undo(key: String) {}
    fun openModel(id: String) {}
    fun refreshCabinet() {}
    fun markSold(item: String) {}
    fun rebuild() {}
    fun loadClosed() {}
    fun connect(address: String, token: String) {}
    fun setPoll(minutes: Int) {}
    fun setNtfy(url: String, topic: String, token: String) {}
    fun setTicks(on: Boolean) {}
    fun askForAlerts() {}
    fun forget() {}
    fun dismissMessage() {}
}

class CounterViewModel(app: Application) : AndroidViewModel(app), CounterActions {
    private val g = Graph.of(app)
    private val _state = MutableStateFlow(UiState(connected = g.connected, settings = g.settings.load(), alertsOn = Notify.allowed(app), hasNtfyToken = !g.tokens.get(TokenStore.NTFY).isNullOrBlank()))
    val state: StateFlow<UiState> = _state.asStateFlow()

    /** The activity's part: a web page to open, a permission to ask for. */
    var openLink: (String) -> Unit = {}
    var requestAlerts: () -> Unit = {}

    init {
        viewModelScope.launch { g.repo.state.collect { r -> _state.update { it.copy(orders = r.orders, at = r.at, queue = r.queue, closed = r.closed, cabinet = r.cabinet) } } }
        if (g.connected) Jobs.poll(app, _state.value.settings.pollMinutes)
    }

    private fun words(e: Throwable): String = if (e is ApiError) e.message.orEmpty() else "No connection."
    private fun say(m: String) = _state.update { it.copy(message = m) }
    override fun dismissMessage() = _state.update { it.copy(message = null, connectProblem = null) }

    // ---- inbox ----

    /** On coming back to the screen: read again unless the list is fresh. */
    fun resumed() {
        _state.update { it.copy(alertsOn = Notify.allowed(getApplication())) }
        val at = _state.value.at
        if (_state.value.connected && (at == null || System.currentTimeMillis() - at > 60_000 || _state.value.queue.isNotEmpty())) refresh()
    }

    override fun refresh() {
        if (!_state.value.connected || _state.value.loading) return
        _state.update { it.copy(loading = true) }
        viewModelScope.launch {
            try {
                if (_state.value.queue.any { it.refused == null }) g.repo.flush()
                g.repo.refresh()
                _state.update { it.copy(offline = false, problem = null) }
            } catch (e: CancellationException) { throw e } catch (e: ApiError) { _state.update { it.copy(offline = false, problem = words(e)) } } catch (e: IOException) { _state.update { it.copy(offline = true, problem = null) } }
            finally { _state.update { it.copy(loading = false) } }
        }
    }

    /** A push arrived while the app is on screen. */
    fun pushed(p: Push) { refresh(); p.orderId?.let { if (_state.value.open?.id == it) open(it) } }

    // ---- one order ----

    override fun open(id: String) {
        if (Search.orderId(id) != id || !_state.value.connected) return
        Notify.clear(getApplication(), id)
        val had = _state.value.open?.takeIf { it.id == id }?.detail ?: g.repo.saved(id)
        _state.update { it.copy(open = OpenOrder(id, had, loading = true)) }
        viewModelScope.launch { load(id) }
    }

    private suspend fun load(id: String) {
        val next: (OpenOrder) -> OpenOrder = try { val d = g.repo.order(id); { it.copy(detail = d, loading = false, offline = false, problem = null) } }
        catch (e: ApiError) { { it.copy(loading = false, offline = false, problem = words(e)) } }
        catch (e: IOException) { { it.copy(loading = false, offline = true, problem = null) } }
        _state.update { s -> if (s.open?.id == id) s.copy(open = next(s.open)) else s }
    }

    override fun close() = _state.update { it.copy(open = null) }

    override fun act(id: String, action: OwnerAction, form: ActionForm) {
        val o = _state.value.open?.takeIf { it.id == id }?.detail?.order ?: return
        val summary = _state.value.orders.firstOrNull { it.id == id } ?: OrderSummary(id, o.kind, o.status, o.createdAt, null, SummaryCustomer(o.customer.name.substringBefore(' '), o.shipTo.city, o.shipTo.country), o.accepted?.total ?: o.quote.total)
        if (_state.value.busy) return
        _state.update { it.copy(busy = true) }
        viewModelScope.launch {
            try {
                when (val r = g.repo.act(summary, action, form.total, form.note, form.reason, form.carrier, form.tracking)) {
                    Sent.Done -> { load(id); refresh() }
                    Sent.Waiting -> { Jobs.send(getApplication()); say("No connection. It goes out when there is one.") }
                    is Sent.Refused -> { say(r.why); load(id); refresh() }
                }
            } finally { _state.update { it.copy(busy = false) } }
        }
    }

    override fun undo(key: String) { g.repo.discard(key) }

    override fun openModel(id: String) {
        // The link lives 15 minutes, so ask for a new one each time.
        viewModelScope.launch {
            load(id)
            val url = _state.value.open?.takeIf { it.id == id && !it.offline }?.detail?.modelUrl
            if (url != null && url.startsWith("https://")) openLink(url) else say(if (_state.value.open?.offline == true) "The model needs a connection." else "The model is not in storage any more.")
        }
    }

    // ---- cabinet ----

    override fun refreshCabinet() {
        if (!_state.value.connected || _state.value.cabinetLoading) return
        _state.update { it.copy(cabinetLoading = true) }
        viewModelScope.launch {
            val problem = try { g.repo.refreshCabinet(); null } catch (e: IOException) { words(e) }
            _state.update { it.copy(cabinetLoading = false, cabinetProblem = problem) }
        }
    }

    private fun once(block: suspend () -> Unit) {
        if (_state.value.busy) return
        _state.update { it.copy(busy = true) }
        viewModelScope.launch { try { block() } catch (e: IOException) { say(words(e)) } finally { _state.update { it.copy(busy = false) } } }
    }
    override fun markSold(item: String) = once { g.repo.markSold(item); say("Marked sold.") }
    override fun rebuild() = once { val n = g.repo.rebuild(); say(if (n == null) "The site is rebuilding." else "Read $n orders. The site is rebuilding."); refresh(); refreshCabinet() }
    override fun loadClosed() { viewModelScope.launch { try { g.repo.refreshClosed() } catch (_: IOException) { /* search still covers what is on the phone */ } } }

    // ---- settings ----

    override fun connect(address: String, token: String) {
        val base = Forms.address(address, allowLocalHttp = BuildConfig.DEBUG).getOrElse { e -> _state.update { it.copy(connectProblem = e.message) }; return }
        val moved = base != g.settings.load().apiBase
        val secret = token.trim().ifEmpty { g.tokens.get(TokenStore.OWNER).takeUnless { moved }.orEmpty() }
        if (secret.isEmpty()) { _state.update { it.copy(connectProblem = "Enter the owner token for this address.") }; return }
        if (secret.any { it !in '!'..'~' }) { _state.update { it.copy(connectProblem = "The token has a space or a character that cannot be in one.") }; return }
        if (_state.value.connecting) return
        _state.update { it.copy(connecting = true, connectProblem = null) }
        viewModelScope.launch {
            try {
                OwnerApi({ base }, { secret }).orders()
                if (moved) g.repo.wipe()
                val s = g.settings.load().copy(apiBase = base); g.settings.save(s); g.tokens.put(TokenStore.OWNER, secret)
                Jobs.poll(getApplication(), s.pollMinutes)
                _state.update { it.copy(connected = true, settings = s, connecting = false) }
                refresh(); refreshCabinet()
            } catch (e: IOException) { _state.update { it.copy(connecting = false, connectProblem = if (e is ApiError) e.message else "Could not reach $base. Check the address and the connection.") } }
        }
    }

    private fun save(s: Settings) { g.settings.save(s); _state.update { it.copy(settings = g.settings.load()) } }
    override fun setPoll(minutes: Int) { save(_state.value.settings.copy(pollMinutes = minutes)); Jobs.poll(getApplication(), minutes) }
    override fun setTicks(on: Boolean) = save(_state.value.settings.copy(ticks = on))
    override fun setNtfy(url: String, topic: String, token: String) {
        val base = if (topic.isBlank()) _state.value.settings.ntfyUrl else Forms.address(url, allowLocalHttp = BuildConfig.DEBUG).getOrElse { say(it.message.orEmpty()); return }
        if (!topic.trim().matches(Regex("[A-Za-z0-9_-]{0,64}"))) { say("A topic has only letters, numbers, - and _."); return }
        if (token.isNotBlank()) g.tokens.put(TokenStore.NTFY, token.trim())
        save(_state.value.settings.copy(ntfyUrl = base, ntfyTopic = topic)); _state.update { it.copy(hasNtfyToken = !g.tokens.get(TokenStore.NTFY).isNullOrBlank()) }
        say(if (topic.isBlank()) "Live updates are off." else "Saved.")
    }
    override fun askForAlerts() = requestAlerts()
    fun alertsChanged() = _state.update { it.copy(alertsOn = Notify.allowed(getApplication())) }
    fun ntfy(): NtfyStream? = _state.value.settings.takeIf { it.ntfyTopic.isNotBlank() && _state.value.connected }?.let { NtfyStream(it.ntfyUrl, it.ntfyTopic, g.tokens.get(TokenStore.NTFY)) }

    override fun forget() {
        Jobs.stop(getApplication()); g.repo.wipe(); g.tokens.clear(); g.settings.clear()
        _state.value = UiState(settings = g.settings.load(), alertsOn = Notify.allowed(getApplication()))
    }
}
