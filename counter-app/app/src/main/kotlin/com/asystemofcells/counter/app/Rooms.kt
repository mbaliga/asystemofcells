package com.asystemofcells.counter.app

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.asystemofcells.counter.core.*

/** What the shop has: held, available, sold. */
@Composable fun CabinetRoom(s: UiState, on: CounterActions, visible: Boolean, startAsk: Piece? = null) {
    LaunchedEffect(visible) { if (visible) on.refreshCabinet() }
    var selling by remember { mutableStateOf(startAsk) }; var rebuilding by rememberSaveable { mutableStateOf(false) }
    selling?.let { p -> Ask("Sold: ${p.title}", "The site stops offering it. The app cannot undo this.", "Mark sold", s.busy, { on.markSold(p.item); selling = null }, { selling = null }); return }
    if (rebuilding) { Ask("Rebuild the site", "Orders unpaid past their time are closed, and holds that ran out are freed.", "Rebuild", s.busy, { on.rebuild(); rebuilding = false }, { rebuilding = false }); return }
    Box(Modifier.fillMaxSize().statusBarsPadding(), contentAlignment = Alignment.TopCenter) {
        LazyColumn(Modifier.widthIn(max = 620.dp).fillMaxSize(), contentPadding = PaddingValues(start = 24.dp, end = 24.dp, bottom = 32.dp)) {
            item {
                RoomTitle("Cabinet")
                WithInfo("Mark a piece sold when you sell it in person. Rebuilding also brings the site's stock up to date; the site does it by itself once a day.") {
                    Act(if (s.busy) "Working" else "Rebuild the site", Modifier.offset(x = (-6).dp), enabled = !s.busy) { rebuilding = true }; Spacer(Modifier.weight(1f))
                }
                s.cabinetProblem?.let { Notice(it + (s.cabinet?.let { c -> " This is from ${When.stamp(c.at)}." } ?: "")); Act("Try again", onClick = on::refreshCabinet) }
            }
            val all = s.cabinet?.pieces
            if (all == null && s.cabinetProblem == null) item { Text("Reading the Cabinet", color = Tok.muted, modifier = Modifier.padding(top = 20.dp)) }
            if (all != null && all.isEmpty()) item {
                Column(Modifier.fillParentMaxHeight(.55f).fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
                    CellMark(Stage.EMPTY, size = 64.dp, color = Tok.off); Text("The site lists no pieces yet", color = Tok.muted, modifier = Modifier.padding(top = 18.dp))
                }
            }
            listOf("reserved" to "On hold", "available" to "Available", "sold" to "Sold").forEach { (key, title) ->
                val rows = all.orEmpty().filter { it.status == key }
                if (rows.isNotEmpty()) {
                    item(key = key) { Text(title, style = Type.section, modifier = Modifier.padding(top = 28.dp, bottom = 6.dp).semantics { heading() }) }
                    items(rows, key = { it.item }) { p -> PieceRow(p, !s.busy) { selling = p } }
                }
            }
        }
    }
}

@Composable private fun PieceRow(p: Piece, enabled: Boolean, sell: () -> Unit) = Row(Modifier.fillMaxWidth().heightIn(min = 60.dp).padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
    CellMark(when (p.status) { "sold" -> Stage.CLOSED; "reserved" -> Stage.WAIT; else -> Stage.PACK }, color = if (p.status == "available") Tok.ink else Tok.muted); Spacer(Modifier.width(18.dp))
    Column(Modifier.weight(1f)) {
        Text(p.title, color = if (p.status == "sold") Tok.muted else Tok.ink)
        Text(listOfNotNull(Money.inr(p.priceInr), if (p.edition) p.left?.let { "$it of ${p.size} left" } else "one of one", p.reservedUntil?.let { "until ${When.stamp(it)}" }).joinToString(" / "), color = Tok.muted, style = Type.small)
    }
    if (p.canMarkSold) Act("Mark sold", enabled = enabled, onClick = sell)
}

private val POLLS = listOf(15 to "15 min", 30 to "30 min", 60 to "1 hour", 180 to "3 hours")

@OptIn(ExperimentalLayoutApi::class)
@Composable fun SettingsRoom(s: UiState, on: CounterActions, startNtfy: Boolean = false) {
    var editing by rememberSaveable { mutableStateOf(false) }; var ntfy by rememberSaveable { mutableStateOf(startNtfy) }; var leaving by rememberSaveable { mutableStateOf(false) }
    val focus = androidx.compose.ui.platform.LocalFocusManager.current
    if (leaving) {
        val held = s.queue.count { it.refused == null }
        Ask("Disconnect this phone", "The token and every saved order leave this phone. The shop keeps its own." + if (held > 0) " $held unsent ${if (held == 1) "action is" else "actions are"} lost." else "", "Disconnect", false, { on.forget() }, { leaving = false }); return
    }
    Page {
        RoomTitle("Settings")
        Head("Shop"); Text(s.settings.apiBase.substringAfter("://"))
        if (!editing) Row(Modifier.offset(x = (-6).dp)) { Act("Change") { editing = true }; Spacer(Modifier.width(20.dp)); Act("Disconnect", color = Tok.muted) { leaving = true } }
        else {
            var address by rememberSaveable { mutableStateOf(s.settings.apiBase) }; var token by remember { mutableStateOf("") }; var checked by remember { mutableStateOf(false) }
            LaunchedEffect(s.connecting) { if (s.connecting) checked = true else if (checked) { checked = false; if (s.connectProblem == null) editing = false } }
            Spacer(Modifier.height(14.dp)); Field(address, { address = it }, "Shop address", keyboard = KeyboardType.Uri, needed = true)
            Spacer(Modifier.height(14.dp)); Field(token, { token = it }, "Owner token", secret = true, last = true, hint = "Leave empty to keep the saved one", onDone = { focus.clearFocus() })
            s.connectProblem?.let { Text(it, modifier = Modifier.padding(start = 18.dp, top = 12.dp)) }
            Row(Modifier.padding(top = 18.dp), verticalAlignment = Alignment.CenterVertically) { Go(if (s.connecting) "Checking" else "Check and save", enabled = !s.connecting) { focus.clearFocus(); on.connect(address, token) }; Spacer(Modifier.width(20.dp)); Act("Cancel", color = Tok.muted) { editing = false; on.dismissMessage() } }
        }

        Head("Alerts")
        WithInfo("Counter looks for new orders and payments in the background. Android may stretch the time when the phone is idle.") { Text(if (s.alertsOn) "On" else "Off on this phone", Modifier.weight(1f)); Act(if (s.alertsOn) "Android settings" else "Turn on", onClick = on::askForAlerts) }
        FlowRow(Modifier.offset(x = (-6).dp), horizontalArrangement = Arrangement.spacedBy(18.dp)) {
            POLLS.forEach { (m, name) -> val here = s.settings.pollMinutes == m; Act(name, Modifier.semantics { selected = here }, color = if (here) Tok.violet else Tok.muted) { on.setPoll(m) } }
        }
        WithInfo("With an ntfy topic, orders appear the moment they arrive while Counter is open. For the same speed when it is closed, add the topic to the ntfy app: its alerts open the order here.", Modifier.padding(top = 10.dp)) {
            Text(if (s.settings.ntfyTopic.isBlank()) "No live updates" else "Live from ${s.settings.ntfyTopic}", Modifier.weight(1f)); Act(if (ntfy) "Close" else "ntfy") { ntfy = !ntfy }
        }
        if (ntfy) {
            var url by rememberSaveable { mutableStateOf(s.settings.ntfyUrl) }; var topic by rememberSaveable { mutableStateOf(s.settings.ntfyTopic) }; var token by remember { mutableStateOf("") }
            Field(url, { url = it }, "ntfy server", keyboard = KeyboardType.Uri); Spacer(Modifier.height(14.dp))
            Field(topic, { topic = it }, "Topic", keyboard = KeyboardType.Ascii); Spacer(Modifier.height(14.dp))
            Field(token, { token = it }, "ntfy token, if the topic has one", secret = true, last = true, hint = if (s.hasNtfyToken) "Saved" else "", onDone = { focus.clearFocus() })
            Go("Save", Modifier.padding(top = 18.dp)) { on.setNtfy(url, topic, token); ntfy = false }
        }

        Head("Sound"); Switch(s.settings.ticks, "Tick when moving between rooms", onChange = on::setTicks)

        val ctx = LocalContext.current
        Head("About")
        WithInfo("Orders, names and addresses are kept on this phone so they can be read without a connection. They go nowhere else. Counter has no analytics and sends no crash reports. The lettering is Hyle Deco, under the SIL Open Font License.") {
            Text("Counter " + remember { runCatching { ctx.packageManager.getPackageInfo(ctx.packageName, 0).versionName }.getOrNull().orEmpty() }, Modifier.weight(1f), color = Tok.muted)
        }
        Spacer(Modifier.height(40.dp))
    }
}

@Composable private fun Head(text: String) = Text(text, style = Type.section, modifier = Modifier.padding(top = 30.dp, bottom = 4.dp).semantics { heading() })
