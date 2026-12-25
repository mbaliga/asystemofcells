package com.asystemofcells.counter.app

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Outline
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp

/** The house cell: the same six points, on a 24 by 24 grid, that the site's CellMark joins with a closed spline. */
private val POINTS = listOf(12f to 2.6f, 20.4f to 6.2f, 21.6f to 14.6f, 14.4f to 21.4f, 5.4f to 19.2f, 2.6f to 10.4f)

fun cellPath(box: Rect): Path {
    fun p(i: Int): Offset { val (x, y) = POINTS[(i + POINTS.size) % POINTS.size]; return Offset(box.left + x / 24f * box.width, box.top + y / 24f * box.height) }
    return Path().apply {
        moveTo(p(0).x, p(0).y)
        for (i in POINTS.indices) {
            val c1 = p(i + 1) - p(i - 1); val c2 = p(i + 2) - p(i); val a = p(i); val b = p(i + 1)
            cubicTo(a.x + c1.x / 6f, a.y + c1.y / 6f, b.x - c2.x / 6f, b.y - c2.y / 6f, b.x, b.y)
        }
        close()
    }
}

object CellShape : Shape {
    override fun createOutline(size: Size, layoutDirection: LayoutDirection, density: Density) = Outline.Generic(cellPath(Rect(Offset.Zero, size)))
}

/** How far an order is, told by the cell itself: empty, alive, waiting, dividing, full, gone in two. Never by colour. */
enum class Stage { EMPTY, DECIDE, WAIT, MAKE, PACK, SENT, CLOSED }

fun stageOf(nextAction: String?): Stage = when (nextAction) {
    "wait-for-model" -> Stage.EMPTY; "decide" -> Stage.DECIDE; "waiting-for-payment" -> Stage.WAIT; "make" -> Stage.MAKE; "pack" -> Stage.PACK; "sent" -> Stage.SENT; else -> Stage.CLOSED
}
fun Stage.needsOwner() = this == Stage.DECIDE || this == Stage.MAKE || this == Stage.PACK

@Composable fun CellMark(stage: Stage, modifier: Modifier = Modifier, size: Dp = 26.dp, color: Color = if (stage.needsOwner()) Tok.violet else Tok.muted) =
    Canvas(modifier.size(size)) { cell(stage, color) }

private fun DrawScope.cell(stage: Stage, color: Color) {
    val u = size.minDimension / 24f
    val line = Stroke(1.6f * u, join = StrokeJoin.Round)
    fun at(x: Float, y: Float, d: Float) = cellPath(Rect(Offset((x - d / 2) * u, (y - d / 2) * u), Size(d * u, d * u)))
    val whole = cellPath(Rect(Offset.Zero, Size(24 * u, 24 * u)))
    when (stage) {
        Stage.EMPTY -> drawPath(whole, color, style = line)
        Stage.DECIDE -> { drawPath(whole, color, style = line); drawPath(at(12.4f, 12f, 9f), color) }
        Stage.WAIT -> { drawPath(whole, color, style = line); drawPath(at(12.4f, 12f, 8f), color, style = line) }
        Stage.MAKE -> { drawPath(whole, color, style = line); drawPath(at(8.4f, 13.6f, 6.6f), color); drawPath(at(15.8f, 10.2f, 6.6f), color) }
        Stage.PACK -> { drawPath(whole, color); drawPath(at(12.4f, 12f, 8.5f), Tok.ground) }
        Stage.SENT -> { drawPath(at(8f, 15f, 13f), color, style = line); drawPath(at(18.4f, 6.6f, 9.6f), color) }
        Stage.CLOSED -> drawPath(at(12f, 12f, 11f), color, style = line)
    }
}
