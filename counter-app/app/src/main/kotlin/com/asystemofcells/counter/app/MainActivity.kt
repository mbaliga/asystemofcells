package com.asystemofcells.counter.app

import android.Manifest
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.compose.runtime.getValue
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import com.asystemofcells.counter.data.Notify
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    private val vm: CounterViewModel by viewModels()
    private val askAlerts = registerForActivityResult(ActivityResultContracts.RequestPermission()) { vm.alertsChanged() }
    private var asked = false

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge(SystemBarStyle.dark(0), SystemBarStyle.dark(0))
        super.onCreate(savedInstanceState)
        vm.openLink = ::browse
        // Android shows its own question once or twice; after that only its settings page can turn alerts on.
        vm.requestAlerts = { if (Build.VERSION.SDK_INT >= 33 && !Notify.allowed(this) && !asked) { asked = true; askAlerts.launch(Manifest.permission.POST_NOTIFICATIONS) } else alertSettings() }
        setContent { val s by vm.state.collectAsStateWithLifecycle(); CounterTheme { CounterApp(s, vm) } }
        if (savedInstanceState == null) handle(intent)
        lifecycleScope.launch {
            repeatOnLifecycle(Lifecycle.State.STARTED) {
                vm.resumed()
                // Live updates only while Counter is on screen; the poll covers the rest.
                vm.state.map { Triple(it.connected, it.settings.ntfyUrl, it.settings.ntfyTopic) }.distinctUntilChanged().collectLatest { vm.ntfy()?.pushes()?.collect(vm::pushed) }
            }
        }
    }

    override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); handle(intent) }

    /** asoc-counter://orders/<id>, from a notification or from the ntfy app, opens the order. */
    private fun handle(i: Intent?) { i?.data?.takeIf { it.scheme == Notify.SCHEME && it.host == "orders" }?.lastPathSegment?.let(vm::open) }

    private fun browse(url: String) { try { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) } catch (_: ActivityNotFoundException) { } }
    private fun alertSettings() = startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName))
}
