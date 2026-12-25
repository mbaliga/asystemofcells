package com.asystemofcells.counter.app

import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.sp
import com.asystemofcells.counter.R

/** Hyle's ground, violet and radium, written out here until the design system is a library this app can depend on. */
object Tok {
    val ground = Color(0xFF07070A); val ink = Color(0xFFEDEBF5); val muted = Color(0xFF9C9AA8)
    val well = Color(0xFF17161F)     // where typing goes
    val violet = Color(0xFF8E7BFF)   // what the owner does
    val radium = Color(0xFFCCEC75)   // money arrived
    val on = Color(0xFF3FBF7F); val off = Color(0xFF4A4955)
}

val Deco = FontFamily(Font(R.font.hyle_deco))

object Type {
    val room = TextStyle(fontFamily = Deco, fontSize = 40.sp, lineHeight = 46.sp)
    val lead = TextStyle(fontFamily = Deco, fontSize = 32.sp, lineHeight = 38.sp)
    val money = TextStyle(fontFamily = Deco, fontSize = 22.sp, lineHeight = 26.sp)
    val section = TextStyle(fontFamily = Deco, fontSize = 20.sp, lineHeight = 26.sp)
    val body = TextStyle(fontSize = 16.sp, lineHeight = 23.sp)
    val small = TextStyle(fontSize = 14.sp, lineHeight = 20.sp)
}

@Composable fun CounterTheme(content: @Composable () -> Unit) =
    MaterialTheme(colorScheme = darkColorScheme(background = Tok.ground, surface = Tok.ground, onBackground = Tok.ink, onSurface = Tok.ink, primary = Tok.violet, onPrimary = Tok.ground, surfaceContainerHigh = Tok.well)) {
        CompositionLocalProvider(LocalContentColor provides Tok.ink, LocalTextStyle provides Type.body, content = content)
    }
