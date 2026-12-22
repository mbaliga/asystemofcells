package com.asystemofcells.counter.data

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.asystemofcells.counter.core.Alert
import com.asystemofcells.counter.core.AlertKind
import com.asystemofcells.counter.core.QueuedAction
import com.asystemofcells.counter.core.Words

/** Paid is loud, a new order is ordinary, a closed one is quiet. Tapping any of them opens the order. */
object Notify {
    private const val NEW = "new"; private const val PAID = "paid"; private const val CLOSED = "closed"; private const val TROUBLE = "trouble"
    private val CHANNELS = listOf(NEW, PAID, CLOSED, TROUBLE)
    const val SCHEME = "asoc-counter"

    fun channels(ctx: Context) = ctx.getSystemService(NotificationManager::class.java).createNotificationChannels(listOf(
        NotificationChannel(NEW, "New orders", NotificationManager.IMPORTANCE_DEFAULT),
        NotificationChannel(PAID, "Payments", NotificationManager.IMPORTANCE_HIGH),
        NotificationChannel(CLOSED, "Cancelled and expired", NotificationManager.IMPORTANCE_LOW),
        NotificationChannel(TROUBLE, "Actions that did not go through", NotificationManager.IMPORTANCE_HIGH),
    ))

    fun allowed(ctx: Context): Boolean = NotificationManagerCompat.from(ctx).areNotificationsEnabled() &&
        (Build.VERSION.SDK_INT < 33 || ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED)

    fun alert(ctx: Context, a: Alert) = post(ctx, when (a.kind) { AlertKind.NEW_ORDER -> NEW; AlertKind.PAID -> PAID; AlertKind.GONE -> CLOSED }, a.orderId, a.title, a.text)

    fun refused(ctx: Context, queue: List<QueuedAction>) = queue.filter { it.refused != null }.forEach {
        post(ctx, TROUBLE, it.orderId, "Not sent: ${Words.event(it.target).lowercase()}", it.refused.orEmpty())
    }

    private fun post(ctx: Context, channel: String, orderId: String, title: String, text: String) {
        if (!allowed(ctx)) return
        channels(ctx)
        val go = Intent(Intent.ACTION_VIEW, Uri.parse("$SCHEME://orders/$orderId")).setPackage(ctx.packageName)
        val tap = PendingIntent.getActivity(ctx, orderId.hashCode(), go, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val n = NotificationCompat.Builder(ctx, channel).setSmallIcon(R.drawable.ic_notify).setContentTitle(title).setContentText(text)
            .setContentIntent(tap).setAutoCancel(true).setOnlyAlertOnce(true).setVisibility(NotificationCompat.VISIBILITY_PRIVATE).build()
        try { NotificationManagerCompat.from(ctx).notify(orderId, CHANNELS.indexOf(channel), n) } catch (_: SecurityException) { /* turned off between the check and here */ }
    }

    fun clear(ctx: Context, orderId: String) = CHANNELS.indices.forEach { NotificationManagerCompat.from(ctx).cancel(orderId, it) }
}
