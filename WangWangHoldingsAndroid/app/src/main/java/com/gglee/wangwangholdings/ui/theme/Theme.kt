package com.gglee.wangwangholdings.ui.theme

import android.app.Activity
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat

val Bg = Color(0xFF07101C)
val Surface = Color(0xFF0E1C30)
val Surface2 = Color(0xFF13243D)
val TextPrimary = Color(0xFFE8EEF6)
val Muted = Color(0xFF8AA0B8)
val Accent = Color(0xFF3ECFBF)
val AccentDim = Color(0x293ECFBF)
val Gold = Color(0xFFD4A84B)
val Up = Color(0xFFE85D5D)
val Down = Color(0xFF2EC27E)
val Line = Color(0x2E7896B4)

private val Scheme = darkColorScheme(
    primary = Accent,
    onPrimary = Bg,
    secondary = Gold,
    onSecondary = Bg,
    background = Bg,
    onBackground = TextPrimary,
    surface = Surface,
    onSurface = TextPrimary,
    surfaceVariant = Surface2,
    onSurfaceVariant = Muted,
    outline = Line,
    error = Up,
    onError = TextPrimary,
)

@Composable
fun WangWangTheme(content: @Composable () -> Unit) {
    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as Activity).window
            window.statusBarColor = Bg.toArgb()
            window.navigationBarColor = Color(0xFF0A1628).toArgb()
            WindowCompat.getInsetsController(window, view).isAppearanceLightStatusBars = false
            WindowCompat.getInsetsController(window, view).isAppearanceLightNavigationBars = false
        }
    }
    MaterialTheme(colorScheme = Scheme, content = content)
}

fun changeColor(n: Double): Color = when {
    n > 0 -> Up
    n < 0 -> Down
    else -> Muted
}
