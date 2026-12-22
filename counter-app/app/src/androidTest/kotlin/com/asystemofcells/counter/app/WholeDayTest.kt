package com.asystemofcells.counter.app

import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.ParcelFileDescriptor
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.asystemofcells.counter.data.Graph
import com.asystemofcells.counter.data.Jobs
import com.asystemofcells.counter.data.TokenStore
import org.junit.After
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.junit.rules.TestName
import java.net.HttpURLConnection
import java.net.URL

/**
 * The installed app on an Android emulator, against the shop's real server code on the machine that runs the emulator
 * (tools/dev-counter.mjs). It needs both.
 */
@OptIn(ExperimentalTestApi::class)
@RunWith(AndroidJUnit4::class)
class WholeDayTest {
    @get:Rule(order = 1) val rule = createEmptyComposeRule()
    @get:Rule val name = TestName()
    private var screen: ActivityScenario<MainActivity>? = null
    @After fun down() {
        shell("screencap -p /sdcard/Download/counter-end-${name.methodName}.png")
        println("END ${name.methodName}: online ${online()}, queue ${Graph.of(ctx).repo.state.value.queue}, orders ${Graph.of(ctx).repo.state.value.server?.map { it.id to it.status }}")
        screen?.close()
    }
    private val base = "http://10.0.2.2:8789"
    private val inst = InstrumentationRegistry.getInstrumentation(); private val ctx: Context = inst.targetContext

    private fun play(path: String): String = (URL("$base/dev/$path").openConnection() as HttpURLConnection).run { requestMethod = "POST"; connectTimeout = 5000; doOutput = true; outputStream.close(); inputStream.bufferedReader().readText() }
    private fun online() = ctx.getSystemService(android.net.ConnectivityManager::class.java).activeNetwork != null
    private fun shell(cmd: String) = ParcelFileDescriptor.AutoCloseInputStream(inst.uiAutomation.executeShellCommand(cmd)).use { it.readBytes().decodeToString() }
    private fun see(text: String, ms: Long = 20_000) = rule.waitUntilAtLeastOneExists(hasText(text, substring = true), ms)
    private fun tap(text: String) { rule.waitUntilAtLeastOneExists(hasText(text) and hasClickAction() and isEnabled(), 20_000); rule.onAllNodes(hasText(text) and hasClickAction()).onFirst().performClick() }
    private fun type(field: String, text: String) = rule.onNodeWithContentDescription(field).performTextReplacement(text)
    private fun snap(name: String) { rule.waitForIdle(); shell("screencap -p /sdcard/Download/counter-$name.png") }

    @Before fun up() {
        shell("cmd connectivity airplane-mode disable"); rule.waitUntil(60_000) { runCatching { play("reset") }.isSuccess }
        Graph.of(ctx).run { Jobs.stop(ctx); repo.wipe(); tokens.clear(); settings.clear() }
        shell("pm grant ${ctx.packageName} android.permission.POST_NOTIFICATIONS"); ctx.getSystemService(NotificationManager::class.java).cancelAll()
    }

    @Test fun aDayAtTheCounter() {
        screen = ActivityScenario.launch(MainActivity::class.java)
        // First run: a wrong token is refused, the right one goes in.
        type("Shop address", base); type("Owner token", "wrong"); rule.onNodeWithContentDescription("Owner token").performImeAction(); see("did not accept this token"); snap("1-connect")
        type("Owner token", "dev-token"); tap("Connect"); see("3 need you"); snap("2-orders")

        // A print order, from the decision to the door.
        tap("Asha, Hyderabad"); tap("Accept"); see("Accept for"); type("Note to the customer", "Two perimeters more"); tap("Accept"); see("Waiting for payment"); snap("3-accepted")
        val id = Graph.of(ctx).repo.state.value.orders.single { it.customer.firstName == "Asha" }.id
        play("pay?id=$id"); tap("Back"); tap("Refresh"); see("Make"); tap("Asha, Hyderabad"); tap("Start making"); tap("Start"); see("Being made")
        tap("Start finishing"); tap("Start finishing"); see("Mark as sent"); tap("Mark as sent"); type("Carrier", "India Post"); type("Tracking number", "EE123"); tap("Mark as sent"); see("EE123"); snap("4-sent")
        tap("Delivered"); tap("Delivered"); see("Order placed"); tap("Back")

        // The Cabinet, and settings.
        tap("Cabinet"); see("Pocket compass"); tap("Mark sold"); see("Sold: Pocket compass"); tap("Mark sold"); see("Marked sold"); snap("5-cabinet"); tap("Settings"); see("10.0.2.2"); snap("6-settings")
    }

    @Test fun offlineThenBack() {
        screen = ActivityScenario.launch(MainActivity::class.java); type("Shop address", base); type("Owner token", "dev-token"); tap("Connect"); see("3 need you")
        tap("Meera, Chennai"); see("Hyle cell, brass"); see("Accept")
        shell("cmd connectivity airplane-mode enable"); rule.waitUntil(30_000) { !online() }
        try { tap("Accept"); see("Accept for"); tap("Accept"); see("To send: accept", 70_000); see("Waiting for payment"); snap("7-offline") } finally { shell("cmd connectivity airplane-mode disable") }
        // WorkManager sends it by itself once there is a network again.
        rule.waitUntil(150_000) { Graph.of(ctx).repo.state.value.queue.isEmpty() }
        rule.waitUntil(20_000) { runCatching { "\"status\":\"accepted\"" in read("owner/orders") }.getOrDefault(false) }
    }

    @Test fun aPaymentRaisesAnAlertThatOpensTheOrder() {
        val g = Graph.of(ctx); g.settings.save(g.settings.load().copy(apiBase = base)); g.tokens.put(TokenStore.OWNER, "dev-token")
        val id = kotlinx.coroutines.runBlocking { g.repo.refresh(); g.repo.act(g.repo.state.value.orders.single { it.customer.firstName == "Farid" }, com.asystemofcells.counter.core.OwnerAction.Accept); g.repo.refresh(); g.repo.state.value.orders.single { it.customer.firstName == "Farid" }.id }
        play("pay?id=$id"); Jobs.pollNow(ctx)
        val nm = ctx.getSystemService(NotificationManager::class.java)
        rule.waitUntil(60_000) { nm.activeNotifications.any { it.tag == id } }
        nm.activeNotifications.single { it.tag == id }.notification.contentIntent.send(); see("Mark as sent"); see("Farid Khan"); snap("8-from-alert")
    }

    @Test fun aLinkFromOutsideOpensOnlyAnOrder() {
        val g = Graph.of(ctx); g.settings.save(g.settings.load().copy(apiBase = base)); g.tokens.put(TokenStore.OWNER, "dev-token")
        screen = ActivityScenario.launch(Intent(Intent.ACTION_VIEW, Uri.parse("asoc-counter://orders/..%2F..%2Fowner")).setPackage(ctx.packageName)); see("3 need you")
    }

    private fun read(route: String) = (URL("$base/api/counter/?__p=$route").openConnection() as HttpURLConnection).run { setRequestProperty("Authorization", "Bearer dev-token"); inputStream.bufferedReader().readText() }
}
