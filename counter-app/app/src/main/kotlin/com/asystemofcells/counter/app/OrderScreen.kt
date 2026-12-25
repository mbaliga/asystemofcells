package com.asystemofcells.counter.app

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.asystemofcells.counter.core.*

private fun Context.go(i: Intent) { try { startActivity(i) } catch (_: ActivityNotFoundException) { } }

@OptIn(ExperimentalLayoutApi::class)
@Composable fun OrderScreen(o: OpenOrder, s: UiState, on: CounterActions, startAsk: OwnerAction? = null) {
    val d = o.detail
    var asking by remember(o.id) { mutableStateOf(startAsk) }
    BackHandler { on.close() }
    if (d == null) {
        Page { Row(Modifier.padding(top = 14.dp)) { Act("Back", Modifier.offset(x = (-6).dp), color = Tok.muted, onClick = on::close) }; Spacer(Modifier.weight(1f))
            Text(when { o.problem != null -> o.problem; o.offline -> "No connection, and this order is not on the phone yet."; else -> "Opening the order" }, color = Tok.muted, textAlign = TextAlign.Center, modifier = Modifier.align(Alignment.CenterHorizontally).widthIn(max = 300.dp))
            if (!o.loading) Act("Try again", Modifier.align(Alignment.CenterHorizontally)) { on.open(o.id) }
            Spacer(Modifier.weight(1.4f)) }
        return
    }
    val order = d.order; val held = s.queue.filter { it.orderId == o.id && it.refused == null }
    val status = Actions.expected(o.id, s.queue) ?: Status.of(order.status)
    asking?.let { a -> ActionScreen(a, order, s.busy, { f -> on.act(o.id, a, f); asking = null }) { asking = null }; return }

    // An accept that has not left the phone is taken back with Undo; a reject on top of it would mail the customer twice.
    val actions = if (held.lastOrNull()?.target == Status.ACCEPTED.wire) emptyList() else status?.let { OwnerAction.available(order.kind, it) }.orEmpty()
    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
        Column(Modifier.widthIn(max = 620.dp).fillMaxSize().verticalScroll(rememberScrollState()).statusBarsPadding().navigationBarsPadding().padding(horizontal = 24.dp)) {
            Row(Modifier.fillMaxWidth().padding(top = 14.dp), verticalAlignment = Alignment.CenterVertically) {
                Act("Back", Modifier.offset(x = (-6).dp), color = Tok.muted, onClick = on::close); Spacer(Modifier.weight(1f))
                CellMark(stageOf(status?.let { Machine.nextAction(order.kind, it) }), size = 20.dp); Spacer(Modifier.width(10.dp)); Text(status?.let { Words.status(it.wire) } ?: order.status)
            }
            if (o.offline) Notice("No connection. This is the copy on this phone.")
            if (o.problem != null) Notice(o.problem)
            held.forEach { q -> Row(verticalAlignment = Alignment.CenterVertically) { Box(Modifier.weight(1f)) { Notice((if (s.busy) "Sending: " else "To send: ") + Words.step(q.target)) }; if (!s.busy) Act("Undo") { on.undo(q.key) } } }
            s.queue.filter { it.orderId == o.id && it.refused != null }.forEach { Refused(it, on) }
            Words.trouble(d.events).forEach { Notice(it) }

            Text(order.customer.name, style = Type.room, modifier = Modifier.padding(top = 22.dp).semantics { heading() })
            Price(order)
            order.customerNote?.let { Text("“$it”", modifier = Modifier.padding(top = 18.dp)) }

            Spacer(Modifier.height(26.dp))
            order.printItem()?.let { PrintPart(it, order, d.modelUrl != null || o.offline) { on.openModel(o.id) } }
            order.cabinetItems().forEach { i ->
                Row(Modifier.padding(vertical = 4.dp)) { Text(i.title + if (i.qty > 1) "  × ${i.qty}" else "", Modifier.weight(1f).alignByBaseline()); Text(Money.inr(i.unitInr * i.qty), Modifier.alignByBaseline(), style = Type.money) }
            }
            if ("intl" in order.flags) Text("Ships abroad", color = Tok.muted)

            val ctx = LocalContext.current; val clip = LocalClipboardManager.current
            Head("Send to")
            Text(listOf(order.shipTo.line1, order.shipTo.line2, "${order.shipTo.city} ${order.shipTo.postcode}", "${order.shipTo.state}, ${order.shipTo.country}").filter { it.isNotBlank() }.joinToString("\n"))
            FlowRow(horizontalArrangement = Arrangement.spacedBy(20.dp), modifier = Modifier.offset(x = (-6).dp)) {
                Act("Copy address") { clip.setText(AnnotatedString(order.customer.name + "\n" + order.shipTo.oneLine() + (order.customer.phone?.let { "\n$it" } ?: ""))) }
                order.customer.phone?.let { p -> Act("Call") { ctx.go(Intent(Intent.ACTION_DIAL, Uri.fromParts("tel", p, null))) } }
                if (order.customer.email.isNotBlank()) Act("Email") { ctx.go(Intent(Intent.ACTION_SENDTO, Uri.fromParts("mailto", order.customer.email, null)).putExtra(Intent.EXTRA_SUBJECT, "Your order ${order.id}")) }
            }
            if (!order.emailVerified) Text("The email address is not confirmed yet.", style = Type.small, color = Tok.muted)
            order.fulfilment.tracking?.let { Head(order.fulfilment.carrier ?: "Tracking"); Row(verticalAlignment = Alignment.CenterVertically) { Text(it, Modifier.weight(1f)); Act("Copy") { clip.setText(AnnotatedString(it)) } } }
            if (status == Status.ACCEPTED) order.payment?.shortUrl?.let { url ->
                Head("Payment link"); Text("The customer has it by email. It closes 72 hours after you accepted.", color = Tok.muted, style = Type.small)
                Act("Send it again yourself", Modifier.offset(x = (-6).dp)) { ctx.go(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, url), null)) }
            }

            Head("So far")
            d.events.forEach { e ->
                Row(Modifier.padding(vertical = 5.dp)) { Text(When.stamp(e.at), Modifier.width(112.dp), color = Tok.muted, style = Type.small)
                    Column(Modifier.weight(1f)) { Text(Words.event(e.type), style = Type.small); e.note?.let { Text(it, color = Tok.muted, style = Type.small) } } }
            }
            Text(order.id, color = Tok.off, style = Type.small, modifier = Modifier.padding(top = 18.dp))
            Spacer(Modifier.height(if (actions.isEmpty()) 40.dp else 130.dp))
        }
        if (actions.isNotEmpty()) Row(Modifier.align(Alignment.BottomCenter).fillMaxWidth().background(Brush.verticalGradient(0f to Color.Transparent, .35f to Tok.ground)).navigationBarsPadding().padding(start = 24.dp, end = 24.dp, top = 40.dp, bottom = 18.dp),
            horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
            // The step forward is the button; turning the order down is only a word beside it.
            if (OwnerAction.Reject in actions) { Act("Reject", color = Tok.ink, enabled = !s.busy) { asking = OwnerAction.Reject }; if (actions.size > 1) Spacer(Modifier.width(28.dp)) }
            actions.firstOrNull { it != OwnerAction.Reject }?.let { a -> Go(label(a), Modifier.widthIn(min = 200.dp), busy = s.busy) { asking = a } }
        }
    }
}

@Composable private fun Head(text: String) = Text(text, style = Type.section, modifier = Modifier.padding(top = 28.dp, bottom = 6.dp).semantics { heading() })

@Composable private fun Price(o: Order) {
    val paid = o.payment?.status == "paid"; val q = o.quote
    val parts = listOf("Goods" to q.subtotal, "Finish" to q.finish, "Packing" to q.packaging, "Shipping" to q.shipping).filter { it.second > 0 }.joinToString(", ") { "${it.first.lowercase()} ${Money.inr(Math.round(it.second).toInt())}" }
    WithInfo("Quoted ${Money.inr(q.total)}: $parts." + if (o.kind == "print") " A print can move by ${Money.inr(q.bandInr)} once it is sliced." else "") {
        Text(Money.inr(o.accepted?.total ?: q.total), style = Type.lead, color = if (paid) Tok.radium else Tok.ink)
        Text(if (paid) "paid" else if (o.accepted != null) "agreed" else "quoted", color = if (paid) Tok.radium else Tok.muted, modifier = Modifier.padding(start = 12.dp))
        Spacer(Modifier.weight(1f))
    }
    o.accepted?.note?.let { Text("You wrote: $it", color = Tok.muted) }
}

@Composable private fun PrintPart(p: PrintItem, o: Order, model: Boolean, open: () -> Unit) {
    Text(p.model.name + if (p.qty > 1) "  × ${p.qty}" else "")
    Text(listOfNotNull(p.filament, p.colour, Words.tier(p.tier)).joinToString(" / "), color = Tok.muted)
    Text("${if (p.estimate.massG < 10) "%.1f".format(p.estimate.massG) else p.estimate.massG.toInt().toString()} g and ${Words.minutes(p.estimate.printMin)}" + (if (p.qty > 1) " each" else "") + if (p.estimate.supports) ", needs supports" else "", color = Tok.muted)
    val look = o.flags.filter { it != "intl" }.map(Words::flag)
    if (look.isNotEmpty()) Text("Check the file: ${look.joinToString(", ")}.", modifier = Modifier.padding(top = 6.dp))
    if (model) Act("Download the model", Modifier.offset(x = (-6).dp), onClick = open)
}

fun label(a: OwnerAction) = when (a) {
    OwnerAction.Accept -> "Accept"; OwnerAction.Reject -> "Reject"; OwnerAction.StartMaking -> "Start making"
    OwnerAction.Finishing -> "Start finishing"; OwnerAction.Dispatch -> "Mark as sent"; OwnerAction.Delivered -> "Delivered"
}

/** One question per step. What the customer will get is said here, before it goes. */
@Composable fun ActionScreen(a: OwnerAction, o: Order, busy: Boolean, go: (ActionForm) -> Unit, back: () -> Unit) {
    var total by rememberSaveable { mutableStateOf("") }; var note by rememberSaveable { mutableStateOf("") }
    var reason by rememberSaveable { mutableStateOf("") }; var carrier by rememberSaveable { mutableStateOf("") }; var tracking by rememberSaveable { mutableStateOf("") }
    var tried by rememberSaveable { mutableStateOf(false) }; val focus = androidx.compose.ui.platform.LocalFocusManager.current
    when (a) {
        OwnerAction.Accept -> {
            val wrong = Forms.accept(o.quote, total, note); val shown = wrong.takeIf { tried || total.isNotBlank() }; val aboutNote = wrong?.contains("note") == true
            Ask("Accept for ${Money.inr(total.trim().toIntOrNull() ?: o.quote.total)}", "The customer gets a payment link by email, open for 72 hours.", "Accept", busy, { tried = true; if (wrong == null) go(ActionForm(total = total.trim().toIntOrNull(), note = note)) }, back) {
                Field(total, { total = it.filter(Char::isDigit).take(8) }, "Total in rupees", hint = o.quote.total.toString(), keyboard = KeyboardType.Number, problem = shown.takeIf { !aboutNote })
                Spacer(Modifier.height(18.dp))
                Field(note, { note = it }, "Note to the customer", lines = 3, needed = aboutNote, problem = shown.takeIf { aboutNote })
            }
        }
        OwnerAction.Reject -> {
            val wrong = Forms.reject(reason)
            Ask("Reject this order", "The customer gets your reason by email." + if (o.kind == "print") " Their model is deleted." else "", "Reject", busy, { tried = true; if (wrong == null) go(ActionForm(reason = reason)) }, back) {
                Field(reason, { reason = it }, "Reason", needed = true, lines = 3, problem = wrong.takeIf { tried })
            }
        }
        OwnerAction.Dispatch -> {
            val wrong = Forms.dispatch(carrier, tracking)
            Ask("Sent to ${o.customer.name.substringBefore(' ')}", "They get the tracking number by email.", "Mark as sent", busy, { tried = true; if (wrong == null) go(ActionForm(carrier = carrier, tracking = tracking)) }, back) {
                Field(carrier, { carrier = it }, "Carrier", needed = true, hint = "India Post", problem = wrong.takeIf { tried && carrier.isBlank() })
                Spacer(Modifier.height(18.dp))
                Field(tracking, { tracking = it }, "Tracking number", needed = true, last = true, onDone = { focus.clearFocus() }, problem = wrong.takeIf { tried && carrier.isNotBlank() })
            }
        }
        OwnerAction.StartMaking -> Ask("Start making it", "The customer's order page will say so.", "Start", busy, { go(ActionForm()) }, back)
        OwnerAction.Finishing -> Ask("The print is done", "The customer's order page will say finishing.", "Start finishing", busy, { go(ActionForm()) }, back)
        OwnerAction.Delivered -> Ask("It has arrived", "This closes the order.", "Delivered", busy, { go(ActionForm()) }, back)
    }
}
