package com.gglee.wangwangholdings.ui

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ShowChart
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.PieChart
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.gglee.wangwangholdings.data.remote.LiveMarketRepository
import com.gglee.wangwangholdings.ui.compare.CompareScreen
import com.gglee.wangwangholdings.ui.detail.DetailScreen
import com.gglee.wangwangholdings.ui.holdings.HoldingsScreen
import com.gglee.wangwangholdings.ui.overview.OverviewScreen
import com.gglee.wangwangholdings.ui.theme.Accent
import com.gglee.wangwangholdings.ui.theme.Bg
import com.gglee.wangwangholdings.ui.theme.Muted
import com.gglee.wangwangholdings.ui.theme.Surface
import com.gglee.wangwangholdings.ui.theme.TextPrimary
import com.gglee.wangwangholdings.ui.theme.WangWangTheme
import kotlinx.coroutines.launch

private sealed class Tab(val route: String, val label: String, val icon: ImageVector) {
    data object Overview : Tab("tab_overview", "总览", Icons.Outlined.Home)
    data object Holdings : Tab("tab_holdings", "持仓", Icons.Outlined.PieChart)
    data object Compare : Tab("tab_compare", "对比", Icons.AutoMirrored.Outlined.ShowChart)
}

@Composable
fun WangWangApp() {
    WangWangTheme {
        val context = LocalContext.current
        val repo = remember { LiveMarketRepository(context) }
        var live by remember { mutableStateOf<LiveMarketRepository.LiveState?>(null) }
        var error by remember { mutableStateOf<String?>(null) }
        var loading by remember { mutableStateOf(true) }
        val scope = rememberCoroutineScope()

        fun refresh() {
            loading = true
            error = null
            scope.launch {
                try {
                    live = repo.load()
                } catch (e: Exception) {
                    error = e.message ?: "行情拉取失败"
                } finally {
                    loading = false
                }
            }
        }

        LaunchedEffect(Unit) { refresh() }

        val navController = rememberNavController()
        val backStack by navController.currentBackStackEntryAsState()
        val currentRoute = backStack?.destination?.route
        val tabs = listOf(Tab.Overview, Tab.Holdings, Tab.Compare)
        val showBottomBar = currentRoute in tabs.map { it.route }

        Scaffold(
            containerColor = Bg,
            bottomBar = {
                if (showBottomBar) {
                    NavigationBar(containerColor = Surface) {
                        tabs.forEach { tab ->
                            NavigationBarItem(
                                selected = currentRoute == tab.route,
                                onClick = {
                                    navController.navigate(tab.route) {
                                        popUpTo(navController.graph.findStartDestination().id) {
                                            saveState = true
                                        }
                                        launchSingleTop = true
                                        restoreState = true
                                    }
                                },
                                icon = { Icon(tab.icon, contentDescription = tab.label) },
                                label = { Text(tab.label) },
                                colors = NavigationBarItemDefaults.colors(
                                    selectedIconColor = Accent,
                                    selectedTextColor = Accent,
                                    unselectedIconColor = Muted,
                                    unselectedTextColor = Muted,
                                    indicatorColor = Accent.copy(alpha = 0.16f),
                                ),
                            )
                        }
                    }
                }
            },
        ) { padding ->
            when {
                loading && live == null -> {
                    Box(
                        Modifier
                            .padding(padding)
                            .fillMaxSize(),
                        contentAlignment = Alignment.Center,
                    ) { CircularProgressIndicator(color = Accent) }
                }
                error != null && live == null -> {
                    Box(
                        Modifier
                            .padding(padding)
                            .fillMaxSize(),
                        contentAlignment = Alignment.Center,
                    ) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text("真实行情拉取失败", color = TextPrimary)
                            Text(error ?: "", color = Muted, modifier = Modifier.padding(top = 8.dp, bottom = 12.dp))
                            TextButton(onClick = { refresh() }) { Text("重试") }
                        }
                    }
                }
                live != null -> {
                    val state = live!!
                    NavHost(
                        navController = navController,
                        startDestination = Tab.Overview.route,
                        modifier = Modifier.padding(padding),
                    ) {
                        composable(Tab.Overview.route) {
                            OverviewScreen(
                                overview = state.overview,
                                compare = state.compare,
                                fetchedAt = state.fetchedAtText,
                                onRefresh = { refresh() },
                                onOpenDetail = { code -> navController.navigate("detail/$code") },
                            )
                        }
                        composable(Tab.Holdings.route) {
                            HoldingsScreen(
                                holdings = state.overview.holdings,
                                onOpenDetail = { code -> navController.navigate("detail/$code") },
                            )
                        }
                        composable(Tab.Compare.route) {
                            CompareScreen(compare = state.compare)
                        }
                        composable(
                            route = "detail/{code}",
                            arguments = listOf(navArgument("code") { type = NavType.StringType }),
                        ) { entry ->
                            DetailScreen(
                                code = entry.arguments?.getString("code").orEmpty(),
                                overview = state.overview,
                                onBack = { navController.popBackStack() },
                            )
                        }
                    }
                }
            }
        }
    }
}
