package com.asystemofcells.counter.app

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** A word that does something. Tall enough for a thumb without looking like a button. */
@Composable fun Act(label: String, modifier: Modifier = Modifier, color: Color = Tok.violet, enabled: Boolean = true, style: TextStyle = Type.body, onClick: () -> Unit) {
    Box(modifier.heightIn(min = 48.dp).clip(RoundedCornerShape(16.dp)).clickable(enabled = enabled, role = Role.Button, onClick = onClick).padding(horizontal = 6.dp), contentAlignment = Alignment.CenterStart) {
        Text(label, style = style, color = if (enabled) color else Tok.off, fontWeight = FontWeight.Medium)
    }
}

/** The one thing to do next. Uneven corners, like a cell pressed against its neighbours. */
@Composable fun Go(label: String, modifier: Modifier = Modifier, enabled: Boolean = true, busy: Boolean = false, onClick: () -> Unit) {
    val on = enabled && !busy
    Box(modifier.heightIn(min = 56.dp).clip(RoundedCornerShape(topStart = 30.dp, topEnd = 22.dp, bottomEnd = 30.dp, bottomStart = 18.dp)).background(if (on) Tok.violet else Tok.well)
        .clickable(enabled = on, role = Role.Button, onClick = onClick).padding(horizontal = 30.dp), contentAlignment = Alignment.Center) {
        Text(if (busy) "Sending" else label, color = if (on) Tok.ground else Tok.muted, fontSize = 17.sp, fontWeight = FontWeight.SemiBold)
    }
}

/** The explanation stays folded behind the mark until it is asked for. */
@Composable fun WithInfo(info: String, modifier: Modifier = Modifier, startOpen: Boolean = false, content: @Composable RowScope.() -> Unit) {
    var open by rememberSaveable { mutableStateOf(startOpen) }
    Column(modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            content()
            Box(Modifier.offset(x = 14.dp).size(48.dp).clip(CellShape).clickable(role = Role.Button) { open = !open }.semantics { contentDescription = if (open) "Hide the explanation" else "Explain" }, contentAlignment = Alignment.Center) {
                Canvas(Modifier.size(20.dp)) {
                    drawPath(cellPath(androidx.compose.ui.geometry.Rect(Offset.Zero, size)), Tok.muted, style = androidx.compose.ui.graphics.drawscope.Stroke(1.3.dp.toPx()))
                    val x = size.width / 2; drawCircle(Tok.muted, 1.1.dp.toPx(), Offset(x, size.height * .33f)); drawLine(Tok.muted, Offset(x, size.height * .47f), Offset(x, size.height * .7f), 1.6.dp.toPx())
                }
            }
        }
        AnimatedVisibility(open) { Text(info, style = Type.small, color = Tok.muted, modifier = Modifier.padding(bottom = 10.dp)) }
    }
}

/** The capsule field: a badge on the left tells the state by its glyph (* needed, ! wrong, tick filled). */
@Composable fun Field(
    value: String, onValue: (String) -> Unit, label: String, modifier: Modifier = Modifier, needed: Boolean = false, problem: String? = null, secret: Boolean = false,
    hint: String = "", keyboard: KeyboardType = KeyboardType.Text, lines: Int = 1, last: Boolean = false, onDone: () -> Unit = {},
) {
    var shown by remember { mutableStateOf(false) }
    val glyph = when { problem != null -> "!"; value.isNotBlank() -> "✓"; needed -> "*"; else -> "" }
    Column(modifier.fillMaxWidth()) {
        Text(label, style = Type.small, color = Tok.muted, modifier = Modifier.padding(start = 18.dp, bottom = 6.dp))
        BasicTextField(value, onValue, singleLine = lines == 1, minLines = lines, textStyle = Type.body.copy(color = Tok.ink), cursorBrush = SolidColor(Tok.violet),
            visualTransformation = if (secret && !shown) PasswordVisualTransformation() else VisualTransformation.None,
            keyboardOptions = KeyboardOptions(keyboardType = if (secret) KeyboardType.Password else keyboard, autoCorrectEnabled = if (secret || keyboard != KeyboardType.Text) false else null, imeAction = if (lines > 1) ImeAction.Default else if (last) ImeAction.Done else ImeAction.Next),
            keyboardActions = KeyboardActions(onDone = { onDone() }),
            modifier = Modifier.fillMaxWidth().semantics { contentDescription = label; if (problem != null) error(problem) },
            decorationBox = { inner ->
                Row(Modifier.fillMaxWidth().heightIn(min = 54.dp).clip(RoundedCornerShape(27.dp)).background(Tok.well).padding(start = 14.dp, end = 8.dp, top = if (lines > 1) 14.dp else 0.dp, bottom = if (lines > 1) 14.dp else 0.dp),
                    verticalAlignment = if (lines > 1) Alignment.Top else Alignment.CenterVertically) {
                    Box(Modifier.size(24.dp).clip(CellShape).background(if (glyph.isEmpty()) Tok.off.copy(alpha = .35f) else if (glyph == "✓") Tok.off else Tok.violet), contentAlignment = Alignment.Center) {
                        Text(glyph, fontSize = 13.sp, lineHeight = 14.sp, color = if (glyph == "✓") Tok.ink else Tok.ground, fontWeight = FontWeight.Bold)
                    }
                    Spacer(Modifier.width(12.dp))
                    Box(Modifier.weight(1f)) { if (value.isEmpty() && hint.isNotEmpty()) Text(hint, color = Tok.muted, maxLines = if (lines > 1) 2 else 1); inner() }
                    if (secret && value.isNotEmpty()) Act(if (shown) "Hide" else "Show", color = Tok.muted, style = Type.small) { shown = !shown }
                }
            })
        if (problem != null) Text(problem, style = Type.small, color = Tok.ink, modifier = Modifier.padding(start = 18.dp, top = 6.dp))
    }
}

/** Hyle's round switch: the bar lies flat when off and stands up, on green, when on. */
@Composable fun Switch(on: Boolean, label: String, modifier: Modifier = Modifier, onChange: (Boolean) -> Unit) {
    val turn by animateFloatAsState(if (on) 90f else 0f, label = "turn")
    Row(modifier.fillMaxWidth().heightIn(min = 56.dp).toggleable(on, role = Role.Switch, onValueChange = onChange), verticalAlignment = Alignment.CenterVertically) {
        Text(label, Modifier.weight(1f)); Text(if (on) "On" else "Off", style = Type.small, color = Tok.muted); Spacer(Modifier.width(14.dp))
        Canvas(Modifier.size(32.dp)) {
            drawCircle(if (on) Tok.on else Tok.off)
            rotate(turn) { val w = size.width * .56f; val h = size.height * .2f; drawRoundRect(Color.White, Offset((size.width - w) / 2, (size.height - h) / 2), Size(w, h), CornerRadius(h / 2)) }
        }
    }
}

/** A full screen that asks once before something reaches a customer. */
@Composable fun Ask(title: String, line: String?, go: String, busy: Boolean, onGo: () -> Unit, onBack: () -> Unit, fields: @Composable ColumnScope.() -> Unit = {}) {
    androidx.activity.compose.BackHandler { onBack() }
    Page {
        Spacer(Modifier.weight(1f).heightIn(min = 40.dp))
        Text(title, style = Type.lead, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth())
        if (line != null) Text(line, color = Tok.muted, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(top = 12.dp))
        Spacer(Modifier.height(28.dp))
        fields()
        Spacer(Modifier.height(28.dp))
        Go(go, Modifier.align(Alignment.CenterHorizontally).widthIn(min = 220.dp), busy = busy, onClick = onGo)
        Act("Go back", Modifier.align(Alignment.CenterHorizontally).padding(top = 8.dp), color = Tok.muted, onClick = onBack)
        Spacer(Modifier.weight(1f).heightIn(min = 40.dp))
    }
}
