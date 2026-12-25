package com.asystemofcells.counter.data

import android.content.Context
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.asystemofcells.counter.core.AlertKind
import com.asystemofcells.counter.core.Status
import com.asystemofcells.counter.core.Words
import java.io.IOException
import java.util.concurrent.TimeUnit

/** Looks at the orders every 15 minutes or slower, sends what is waiting, and says what is new. */
class PollWorker(private val ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result {
        val g = Graph.of(ctx)
        if (!g.connected) return Result.success()
        return try {
            g.repo.flush(); Notify.refused(ctx, g.repo.state.value.queue)
            for (a in g.repo.refresh()) {
                if (a.kind != AlertKind.GONE) { Notify.alert(ctx, a); continue }
                val s = runCatching { g.repo.order(a.orderId).order.status }.getOrNull() ?: continue
                if (Status.of(s) == Status.CANCELLED || Status.of(s) == Status.EXPIRED) Notify.alert(ctx, a.copy(title = Words.status(s)))
            }
            Result.success()
        } catch (e: ApiError) { Result.success() /* the app shows the reason; trying harder will not help */ } catch (e: IOException) { Result.retry() }
    }
}

/** Runs once a connection is back, to send what the owner did without one. */
class SendWorker(private val ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result {
        val g = Graph.of(ctx)
        if (!g.connected) return Result.success()
        val done = g.repo.flush()
        Notify.refused(ctx, g.repo.state.value.queue)
        return if (done) Result.success() else Result.retry()
    }
}

object Jobs {
    private val online = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()

    fun poll(ctx: Context, minutes: Int) {
        val req = PeriodicWorkRequestBuilder<PollWorker>(minutes.coerceAtLeast(15).toLong(), TimeUnit.MINUTES).setConstraints(online).setInitialDelay(minutes.coerceAtLeast(15).toLong(), TimeUnit.MINUTES).build()
        WorkManager.getInstance(ctx).enqueueUniquePeriodicWork("poll", ExistingPeriodicWorkPolicy.UPDATE, req)
    }

    /** One look right now, for the emulator test. */
    fun pollNow(ctx: Context) { WorkManager.getInstance(ctx).enqueueUniqueWork("poll-now", ExistingWorkPolicy.REPLACE, OneTimeWorkRequestBuilder<PollWorker>().setConstraints(online).build()) }

    fun send(ctx: Context) {
        val req = OneTimeWorkRequestBuilder<SendWorker>().setConstraints(online).setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS).build()
        WorkManager.getInstance(ctx).enqueueUniqueWork("send", ExistingWorkPolicy.REPLACE, req)
    }

    fun stop(ctx: Context) { WorkManager.getInstance(ctx).run { cancelUniqueWork("poll"); cancelUniqueWork("send") } }
}
