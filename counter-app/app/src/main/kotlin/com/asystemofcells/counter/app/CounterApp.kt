package com.asystemofcells.counter.app

import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.PagerState
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

enum class Room(val label: String) { CABINET("Cabinet"), INBOX("Orders"), SETTINGS("Settings") }

/** Rooms side by side: orders in the middle, the Cabinet to the left, settings to the right. Search comes over the top, and so does an order. */
@Composable fun CounterApp(s: UiState, on: CounterActions, start: Room = Room.INBOX, startSearch: Boolean = false) {
    val pager = rememberPagerState(start.ordinal) { Room.entries.size }
    val scope = rememberCoroutineScope()
    var searching by rememberSaveable { mutableStateOf(startSearch) }
    val tick = rememberTick(s.settings.ticks)
    LaunchedEffect(pager) { var last = pager.currentPage; snapshotFlow { pager.currentPage }.collect { if (it != last) { last = it; tick(it) } } }

    Box(Modifier.fillMaxSize().background(Tok.ground)) {
        when {
            !s.connected -> Connect(s, on)
            s.open != null -> OrderScreen(s.open, s, on)
            searching -> { BackHandler { searching = false }; SearchScreen(s, on) { searching = false } }
            else -> {
                BackHandler(pager.currentPage != Room.INBOX.ordinal) { scope.launch { pager.animateScrollToPage(Room.INBOX.ordinal) } }
                Column(Modifier.fillMaxSize()) {
                    Box(Modifier.weight(1f)) { HorizontalPager(pager) { page ->
                        when (Room.entries[page]) { Room.CABINET -> CabinetRoom(s, on, pager.currentPage == page); Room.INBOX -> InboxRoom(s, on) { searching = true }; Room.SETTINGS -> SettingsRoom(s, on) }
                    }
                        Box(Modifier.align(Alignment.BottomCenter).fillMaxWidth().height(36.dp).background(Brush.verticalGradient(listOf(Color.Transparent, Tok.ground)))) }
                    Rooms(pager) { r -> scope.launch { pager.animateScrollToPage(r.ordinal) } }
                }
            }
        }
        s.message?.let { m -> Said(m, Modifier.align(Alignment.BottomCenter), on::dismissMessage) }
    }
}

/** The three room names on a shallow arc, set apart by space alone. The cell sits over the room you are in. */
@Composable private fun Rooms(pager: PagerState, go: (Room) -> Unit) {
    val here = pager.currentPage + pager.currentPageOffsetFraction
    Box(Modifier.fillMaxWidth().navigationBarsPadding().padding(bottom = 10.dp), contentAlignment = Alignment.BottomCenter) {
        Row(Modifier.widthIn(max = 420.dp).fillMaxWidth().padding(horizontal = 20.dp), horizontalArrangement = Arrangement.SpaceEvenly) {
            Room.entries.forEach { r ->
                val near = (1f - kotlin.math.abs(here - r.ordinal)).coerceIn(0f, 1f)
                Column(Modifier.weight(1f).heightIn(min = 60.dp).offset(y = if (r == Room.INBOX) 0.dp else 8.dp).semantics { selected = pager.currentPage == r.ordinal }
                    .clickable(remember { MutableInteractionSource() }, null, role = Role.Tab) { go(r) }, horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
                    CellMark(Stage.DECIDE, Modifier.graphicsLayer { alpha = near; scaleX = .5f + near / 2; scaleY = scaleX }, size = 12.dp, color = Tok.violet)
                    Text(r.label, style = Type.section, color = androidx.compose.ui.graphics.lerp(Tok.muted, Tok.ink, near), modifier = Modifier.graphicsLayer { rotationZ = (r.ordinal - 1) * 4f })
                }
            }
        }
    }
}

/** A line that says what just happened, and leaves. */
@Composable private fun Said(text: String, modifier: Modifier, gone: () -> Unit) {
    LaunchedEffect(text) { delay(6_000); gone() }
    Box(modifier.navigationBarsPadding().imePadding().padding(start = 20.dp, end = 20.dp, bottom = 92.dp).clip(RoundedCornerShape(26.dp)).background(Tok.ink).clickable(onClickLabel = "Dismiss", onClick = gone)
        .padding(horizontal = 22.dp, vertical = 14.dp).semantics { liveRegion = LiveRegionMode.Polite }) { Text(text, color = Tok.ground) }
}

/** One scrolling column with room around it, no wider than reads well on a tablet. */
@Composable fun Page(modifier: Modifier = Modifier, content: @Composable ColumnScope.() -> Unit) {
    BoxWithConstraints(modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
        val h = maxHeight
        Column(Modifier.widthIn(max = 620.dp).fillMaxWidth().imePadding().verticalScroll(rememberScrollState()).heightIn(min = h).statusBarsPadding().navigationBarsPadding().padding(horizontal = 24.dp), content = content)
    }
}
