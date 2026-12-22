package com.asystemofcells.counter.app

import android.graphics.Bitmap
import android.graphics.Canvas
import androidx.activity.ComponentActivity
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import com.asystemofcells.counter.core.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.io.File
import java.util.TimeZone
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/** Draws every main screen, checks that its buttons do what they say, and leaves a small picture of each for a person to look at. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "w411dp-h891dp-420dpi")
class ScreensTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()
    private val did = mutableListOf<String>()
    private val on = object : CounterActions {
        override fun refresh() { did += "refresh" }
        override fun open(id: String) { did += "open $id" }
        override fun close() { did += "close" }
        override fun act(id: String, action: OwnerAction, form: ActionForm) { did += "act $action $form" }
        override fun undo(key: String) { did += "undo $key" }
        override fun openModel(id: String) { did += "model" }
        override fun markSold(item: String) { did += "sold $item" }
        override fun rebuild() { did += "rebuild" }
        override fun connect(address: String, token: String) { did += "connect $address $token" }
        override fun setPoll(minutes: Int) { did += "poll $minutes" }
        override fun setNtfy(url: String, topic: String, token: String) { did += "ntfy $url $topic" }
        override fun setTicks(on: Boolean) { did += "ticks $on" }
        override fun askForAlerts() { did += "alerts" }
        override fun forget() { did += "forget" }
    }

    init { TimeZone.setDefault(TimeZone.getTimeZone("Asia/Kolkata")) }
    private fun show(name: String, content: @Composable () -> Unit) { rule.setContent { CounterTheme { Box(Modifier.fillMaxSize().background(Tok.ground)) { content() } } }; shot(name) }
    private fun shot(name: String) {
        rule.waitForIdle()
        val v = rule.activity.window.decorView; val full = Bitmap.createBitmap(v.width, v.height, Bitmap.Config.ARGB_8888); rule.runOnUiThread { v.draw(Canvas(full)) }
        val dir = File(System.getProperty("shots") ?: "build/shots").apply { mkdirs() }
        val w = 480; val small = Bitmap.createScaledBitmap(full, w, full.height * w / full.width, true)
        File(dir, "$name.jpg").outputStream().use { small.compress(Bitmap.CompressFormat.JPEG, 82, it) }
        assertTrue(full.getPixel(full.width / 2, 2) != 0, "$name drew nothing")
    }
    private fun tap(text: String) { rule.onNodeWithText(text).performClick(); rule.waitForIdle() }
    private fun app(s: UiState, start: Room = Room.INBOX, search: Boolean = false): @Composable () -> Unit = { CounterApp(s, on, start, search) }

    @Test fun `01 connect`() {
        show("01-connect", app(UiState(connectProblem = "The counter did not accept this token.")))
        rule.onNodeWithText("Connect").assertIsNotEnabled(); rule.onNodeWithContentDescription("Owner token").performTextInput("abc"); tap("Connect")
        assertEquals("connect https://www.asystemofcells.com abc", did.last())
    }

    @Test fun `02 inbox`() {
        show("02-inbox") { InboxRoom(Samples.state, on, Samples.now) {} }
        rule.onNodeWithText("4 need you").assertExists(); for (h in listOf("Decide", "Waiting for payment", "Make")) rule.onNodeWithText(h).assertExists()
        tap("Farid, Pune"); assertEquals("open ${Samples.orders[1].id}", did.last())
    }

    @Test fun `03 rooms`() {
        show("03-rooms", app(Samples.state)); tap("Cabinet"); rule.onNodeWithText("On hold").assertExists(); shot("04-cabinet")
        tap("Mark sold"); shot("05-cabinet-sold"); rule.onNodeWithText("Sold: Pocket compass, brass").assertExists(); rule.onNodeWithText("Mark sold").performClick(); assertEquals("sold pocket-compass", did.last())
        tap("Rebuild the site"); tap("Rebuild"); assertEquals("rebuild", did.last())
        tap("Settings"); shot("06-settings"); tap("30 min"); assertEquals("poll 30", did.last()); tap("ntfy"); shot("07-settings-ntfy")
    }

    @Test fun `04 empty and offline`() {
        show("08-empty", app(Samples.state.copy(orders = emptyList()))); rule.onNodeWithText("No open orders").assertExists()
    }

    @Test fun `05 offline with actions waiting`() {
        val q = listOf(QueuedAction("k1", Samples.orders[0].id, "accepted", "print", 0), QueuedAction("k2", Samples.orders[3].id, "finishing", "print", 0, refused = "The order changed before this could be sent."))
        show("09-offline", app(Samples.state.copy(offline = true, queue = q, orders = Actions.apply(Samples.orders, q), message = "No connection. It goes out when there is one.")))
        tap("Dismiss"); assertEquals("undo k2", did.last()); tap("Try again"); assertEquals("refresh", did.last())
    }

    @Test fun `06 order to decide`() {
        show("10-order", app(Samples.state.copy(open = OpenOrder(Samples.orders[0].id, Samples.print())))); tap("Accept"); shot("11-accept")
        rule.onNodeWithContentDescription("Total in rupees").performTextInput("1900"); shot("12-accept-over"); tap("Accept"); assertTrue(did.isEmpty(), "over the band without a note")
        rule.onNodeWithContentDescription("Note to the customer").performTextInput("Thicker walls"); tap("Accept"); assertEquals("act Accept ${ActionForm(total = 1900, note = "Thicker walls")}", did.last())
        tap("Reject"); tap("Reject"); rule.onNodeWithText("The customer needs a reason.").assertExists(); shot("13-reject"); rule.onNodeWithContentDescription("Reason").performTextInput("Too thin"); tap("Reject"); assertEquals("act Reject ${ActionForm(reason = "Too thin")}", did.last())
        rule.onNodeWithText("Download the model").performScrollTo().performClick(); assertEquals("model", did.last()); tap("Back"); assertEquals("close", did.last())
    }

    @Test fun `07 paid cabinet order with trouble`() {
        show("14-cabinet-order", app(Samples.state.copy(open = OpenOrder(Samples.orders[4].id, Samples.cabinet)))); tap("Mark as sent"); tap("Mark as sent"); assertTrue(did.isEmpty()); shot("15-dispatch")
        rule.onNodeWithContentDescription("Carrier").performTextInput("India Post"); rule.onNodeWithContentDescription("Tracking number").performTextInput("EE1"); tap("Mark as sent"); assertEquals("act Dispatch ${ActionForm(carrier = "India Post", tracking = "EE1")}", did.last())
    }

    @Test fun `08 accepted order, offline, with a held step`() {
        show("16-accepted", app(Samples.state.copy(open = OpenOrder(Samples.orders[0].id, Samples.print(Status.PAID), offline = true), queue = listOf(QueuedAction("k", Samples.orders[0].id, "in_production", "print", 0)))))
        rule.onNodeWithText("Start finishing").assertExists(); tap("Undo"); assertEquals("undo k", did.last())
    }

    @Test fun `09 search`() {
        show("17-search") { SearchScreen(Samples.state, on, "ash", Samples.now) { did += "closed" } }
        rule.onNodeWithText("Asha, Warangal").performClick(); assertEquals("open ${Samples.closed[0].id}", did.last()); tap("Close"); assertEquals("closed", did.last())
    }

    @Test fun `10 an order that cannot be opened`() { show("18-order-missing", app(Samples.state.copy(open = OpenOrder("x", offline = true)))); tap("Try again"); assertEquals("open x", did.last()) }

    @Test @Config(sdk = [36], qualifiers = "w360dp-h640dp-320dpi", fontScale = 1.6f) fun `11 small phone, large text`() { show("19-large-text", app(Samples.state)); assertTrue(rule.onAllNodesWithText("Orders").fetchSemanticsNodes().size == 2) }
    @Test @Config(sdk = [36], qualifiers = "w360dp-h640dp-320dpi", fontScale = 1.6f) fun `12 order, large text`() = show("20-order-large-text", app(Samples.state.copy(open = OpenOrder(Samples.orders[0].id, Samples.print()))))
    @Test @Config(sdk = [36], qualifiers = "w900dp-h600dp-land-240dpi") fun `13 tablet`() = show("21-tablet", app(Samples.state))
    @Test @Config(sdk = [26]) fun `14 the oldest Android it installs on`() = show("22-android-8", app(Samples.state))
}
