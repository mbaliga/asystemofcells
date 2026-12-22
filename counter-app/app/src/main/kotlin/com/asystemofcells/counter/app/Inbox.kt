package com.asystemofcells.counter.app

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalInspectionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.asystemofcells.counter.core.*

/** First run: two things to enter, checked against the shop before they are kept. */
@Composable fun Connect(s: UiState, on: CounterActions) {
    var address by rememberSaveable { mutableStateOf(s.settings.apiBase) }
    var token by remember { mutableStateOf("") } // never into saved state: that can be written to disk in the clear
    val focus = androidx.compose.ui.platform.LocalFocusManager.current
    val go = { focus.clearFocus(); if (!s.connecting) on.connect(address, token) } // the keyboard would cover the answer
    Page {
        Spacer(Modifier.weight(1f).heightIn(min = 56.dp))
        CellMark(Stage.DECIDE, size = 44.dp)
        Text("Counter", style = Type.room, modifier = Modifier.padding(top = 14.dp).semantics { heading() })
        WithInfo("The token is COUNTER_OWNER_TOKEN in the site's settings. It is encrypted on this phone and sent only to the address you enter here.") { Text("Enter your shop's address and its owner token.", Modifier.weight(1f), color = Tok.muted) }
        Spacer(Modifier.height(22.dp))
        Field(address, { address = it }, "Shop address", needed = true, keyboard = androidx.compose.ui.text.input.KeyboardType.Uri)
        Spacer(Modifier.height(18.dp))
        Field(token, { token = it }, "Owner token", needed = true, secret = true, last = true, onDone = go)
        if (s.connectProblem != null) Text(s.connectProblem, modifier = Modifier.padding(start = 18.dp, top = 16.dp))
        Spacer(Modifier.height(28.dp))
        Go(if (s.connecting) "Checking" else "Connect", enabled = !s.connecting && address.isNotBlank() && token.isNotBlank(), onClick = go)
        Spacer(Modifier.weight(1.4f).heightIn(min = 40.dp))
    }
}

/** Room title, with whatever sits to its right. */
@Composable fun RoomTitle(text: String, end: @Composable RowScope.() -> Unit = {}) = Row(Modifier.fillMaxWidth().padding(top = 26.dp), verticalAlignment = Alignment.CenterVertically) {
    Text(text, style = Type.room, modifier = Modifier.weight(1f).semantics { heading() }); end()
}

@Composable private fun SearchGlyph(onClick: () -> Unit) = Box(Modifier.offset(x = 13.dp).size(48.dp).clip(CellShape).clickable(role = Role.Button, onClick = onClick).semantics { contentDescription = "Search" }, contentAlignment = Alignment.Center) {
    Canvas(Modifier.size(22.dp)) {
        val w = 1.8.dp.toPx(); val r = size.width * .34f
        drawCircle(Tok.ink, r, Offset(r + w, r + w), style = Stroke(w)); drawLine(Tok.ink, Offset(r * 1.78f + w, r * 1.78f + w), Offset(size.width - w, size.height - w), w, StrokeCap.Round)
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable fun InboxRoom(s: UiState, on: CounterActions, now: Long = System.currentTimeMillis(), search: () -> Unit) {
    val groups = remember(s.orders) { Inbox.group(s.orders) }
    val waiting = Inbox.badge(s.orders)
    PullToRefreshBox(s.loading, on::refresh, Modifier.fillMaxSize().statusBarsPadding()) {
        LazyColumn(Modifier.widthIn(max = 620.dp).fillMaxSize().align(Alignment.TopCenter), contentPadding = PaddingValues(start = 24.dp, end = 24.dp, bottom = 32.dp)) {
            item(key = "top") {
                RoomTitle("Orders") { SearchGlyph(search) }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(when { s.at == null && s.loading -> "Reading the counter"; s.at == null -> "Not read yet"; waiting == 0 -> "Nothing needs you"; waiting == 1 -> "1 needs you"; else -> "$waiting need you" }, Modifier.weight(1f), color = Tok.muted)
                    if (!s.loading) Act(if (s.offline || s.problem != null) "Try again" else "Refresh", Modifier.offset(x = 6.dp), style = Type.small, color = Tok.muted, onClick = on::refresh)
                }
                if (s.offline) Notice("No connection." + (s.at?.let { " This is from ${When.stamp(it)}." } ?: ""))
                if (s.problem != null) Notice(s.problem)
                val held = s.queue.count { it.refused == null }
                if (held > 0) Notice(if (held == 1) "1 action is waiting for a connection." else "$held actions are waiting for a connection.")
            }
            s.queue.filter { it.refused != null }.forEach { q -> item(key = q.key) { Refused(q, on) } }
            if (groups.isEmpty() && s.at != null) item(key = "none") {
                Column(Modifier.fillParentMaxHeight(.6f).fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
                    CellMark(Stage.EMPTY, size = 64.dp, color = Tok.off); Text("No open orders", color = Tok.muted, modifier = Modifier.padding(top = 18.dp))
                }
            }
            groups.forEach { g ->
                item(key = g.section.name) { Text(g.section.label, style = Type.section, modifier = Modifier.padding(top = 30.dp, bottom = 6.dp).semantics { heading() }) }
                items(g.orders, key = { it.id }) { o -> OrderRow(o, now, s.queue.any { it.orderId == o.id && it.refused == null }) { on.open(o.id) } }
            }
        }
    }
}

@Composable fun Notice(text: String) = Row(Modifier.padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
    CellMark(Stage.WAIT, size = 16.dp, color = Tok.ink); Spacer(Modifier.width(12.dp)); Text(text)
}

@Composable fun Refused(q: QueuedAction, on: CounterActions) = Column(Modifier.padding(vertical = 8.dp)) {
    Notice("Not sent: ${Words.step(q.target)}. ${q.refused}")
    Row(Modifier.padding(start = 22.dp)) { Act("Open order") { on.open(q.orderId) }; Spacer(Modifier.width(18.dp)); Act("Dismiss", color = Tok.muted) { on.undo(q.key) } }
}

@Composable fun OrderRow(o: OrderSummary, now: Long, held: Boolean, onClick: () -> Unit) {
    val open = Status.of(o.status)?.let(Machine::isOpen) ?: true
    Row(Modifier.fillMaxWidth().clip(CellRow).clickable(onClick = onClick).padding(vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
        CellMark(stageOf(o.nextAction)); Spacer(Modifier.width(18.dp))
        Column(Modifier.weight(1f)) {
            Text("${o.customer.firstName}, ${o.customer.city}", maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text((if (o.kind == "print") "Print" else "Cabinet") + " / " + o.summary, color = Tok.muted, style = Type.small, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
        Spacer(Modifier.width(14.dp))
        Column(horizontalAlignment = Alignment.End) {
            Text(Money.inr(o.total), style = Type.money)
            Text(if (held) "to send" else if (open) When.age(o.createdAt, now) else Words.status(o.status).substringBefore(" by"), color = Tok.muted, style = Type.small)
        }
    }
}
private val CellRow = androidx.compose.foundation.shape.RoundedCornerShape(18.dp)

/** Search reads what is on the phone at once, and asks the shop for closed orders behind it. */
@Composable fun SearchScreen(s: UiState, on: CounterActions, startQuery: String = "", now: Long = System.currentTimeMillis(), close: () -> Unit) {
    var q by rememberSaveable { mutableStateOf(startQuery) }
    val focus = remember { FocusRequester() }; val still = LocalInspectionMode.current
    LaunchedEffect(Unit) { on.loadClosed(); if (!still) runCatching { focus.requestFocus() } }
    val found = remember(q, s.orders, s.closed) { Search.find((s.orders + s.closed).distinctBy { it.id }, q) }
    val id = Search.orderId(q)
    Box(Modifier.fillMaxSize().statusBarsPadding().imePadding(), contentAlignment = Alignment.TopCenter) {
        LazyColumn(Modifier.widthIn(max = 620.dp).fillMaxSize(), contentPadding = PaddingValues(start = 24.dp, end = 24.dp, top = 26.dp, bottom = 40.dp)) {
            item {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    BasicTextField(q, { q = it }, Modifier.weight(1f).focusRequester(focus).semantics { contentDescription = "Search orders" }, singleLine = true, textStyle = Type.lead.copy(color = Tok.ink), cursorBrush = SolidColor(Tok.violet),
                        keyboardOptions = KeyboardOptions(autoCorrectEnabled = false, imeAction = ImeAction.Search), decorationBox = { inner -> Box(contentAlignment = Alignment.CenterStart) { if (q.isEmpty()) Text("Name, city or item", style = Type.lead, color = Tok.off); inner() } })
                    Act("Close", Modifier.offset(x = 6.dp), color = Tok.muted, onClick = close)
                }
                Spacer(Modifier.height(14.dp))
            }
            if (id != null && found.none { it.id == id }) item { Act("Open order $id") { on.open(id) } }
            else if (q.isNotBlank() && found.isEmpty()) item { Text("Nothing matches. Search covers the last 14 months.", color = Tok.muted, modifier = Modifier.padding(top = 12.dp)) }
            items(found, key = { it.id }) { o -> OrderRow(o, now, false) { on.open(o.id) } }
        }
    }
}
