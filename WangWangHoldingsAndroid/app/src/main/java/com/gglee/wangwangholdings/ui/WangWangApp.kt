package com.gglee.wangwangholdings.ui

import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.PieChart
import androidx.compose.material.icons.automirrored.outlined.ShowChart
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.gglee.wangwangholdings.ui.compare.CompareScreen
import com.gglee.wangwangholdings.ui.detail.DetailScreen
import com.gglee.wangwangholdings.ui.holdings.HoldingsScreen
import com.gglee.wangwangholdings.ui.overview.OverviewScreen
import com.gglee.wangwangholdings.ui.theme.Accent
import com.gglee.wangwangholdings.ui.theme.Muted
import com.gglee.wangwangholdings.ui.theme.Surface
import com.gglee.wangwangholdings.ui.theme.WangWangTheme

private sealed class Tab(val route: String, val label: String, val icon: ImageVector) {
    data object Overview : Tab("tab_overview", "总览", Icons.Outlined.Home)
    data object Holdings : Tab("tab_holdings", "持仓", Icons.Outlined.PieChart)
    data object Compare : Tab("tab_compare", "对比", Icons.AutoMirrored.Outlined.ShowChart)
}

private const val ROUTE_DETAIL = "detail/{code}"

@Composable
fun WangWangApp() {
    WangWangTheme {
        val navController = rememberNavController()
        val backStack by navController.currentBackStackEntryAsState()
        val currentRoute = backStack?.destination?.route
        val tabs = listOf(Tab.Overview, Tab.Holdings, Tab.Compare)
        val showBottomBar = currentRoute in tabs.map { it.route }

        fun openDetail(code: String) {
            navController.navigate("detail/$code")
        }

        Scaffold(
            containerColor = com.gglee.wangwangholdings.ui.theme.Bg,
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
            NavHost(
                navController = navController,
                startDestination = Tab.Overview.route,
                modifier = Modifier.padding(padding),
            ) {
                composable(Tab.Overview.route) {
                    OverviewScreen(onOpenDetail = ::openDetail)
                }
                composable(Tab.Holdings.route) {
                    HoldingsScreen(onOpenDetail = ::openDetail)
                }
                composable(Tab.Compare.route) {
                    CompareScreen()
                }
                composable(
                    route = ROUTE_DETAIL,
                    arguments = listOf(navArgument("code") { type = NavType.StringType }),
                ) { entry ->
                    val code = entry.arguments?.getString("code").orEmpty()
                    DetailScreen(code = code, onBack = { navController.popBackStack() })
                }
            }
        }
    }
}
