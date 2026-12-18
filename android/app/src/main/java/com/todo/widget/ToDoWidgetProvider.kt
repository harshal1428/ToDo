package com.todo.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.view.View
import android.widget.RemoteViews
import com.todo.MainActivity
import com.todo.R

class ToDoWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray,
    ) {
        for (appWidgetId in appWidgetIds) {
            updateWidget(context, appWidgetManager, appWidgetId)
        }
        WidgetScheduler.scheduleMidnightRefresh(context)
    }

    override fun onAppWidgetOptionsChanged(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetId: Int,
        newOptions: android.os.Bundle?,
    ) {
        updateWidget(context, appWidgetManager, appWidgetId)
        WidgetScheduler.scheduleMidnightRefresh(context)
    }

    override fun onEnabled(context: Context) {
        WidgetScheduler.scheduleMidnightRefresh(context)
    }

    override fun onDisabled(context: Context) {
        WidgetScheduler.cancelMidnightRefresh(context)
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)

        if (intent.action == ACTION_TOGGLE) {
            val key = intent.getStringExtra(EXTRA_ITEM_KEY)
            if (key != null) {
                WidgetData.toggle(context, key)
            }
            refreshAll(context)
        }
    }

    companion object {
        const val ACTION_TOGGLE = "com.todo.widget.TOGGLE_ITEM"
        const val EXTRA_ITEM_KEY = "item_key"

        private data class RowIds(val root: Int, val check: Int, val text: Int)

        private fun rows(layout: Int): List<RowIds> = if (layout == R.layout.widget_medium) {
            listOf(
                RowIds(R.id.widget_row_0, R.id.widget_check_0, R.id.widget_text_0),
                RowIds(R.id.widget_row_1, R.id.widget_check_1, R.id.widget_text_1),
                RowIds(R.id.widget_row_2, R.id.widget_check_2, R.id.widget_text_2),
                RowIds(R.id.widget_row_3, R.id.widget_check_3, R.id.widget_text_3),
                RowIds(R.id.widget_row_4, R.id.widget_check_4, R.id.widget_text_4),
                RowIds(R.id.widget_row_5, R.id.widget_check_5, R.id.widget_text_5),
                RowIds(R.id.widget_row_6, R.id.widget_check_6, R.id.widget_text_6),
            )
        } else {
            listOf(
                RowIds(R.id.widget_row_0, R.id.widget_check_0, R.id.widget_text_0),
                RowIds(R.id.widget_row_1, R.id.widget_check_1, R.id.widget_text_1),
                RowIds(R.id.widget_row_2, R.id.widget_check_2, R.id.widget_text_2),
            )
        }

        private fun truncate(title: String, maxLength: Int): String {
            if (maxLength <= 1 || title.length <= maxLength) {
                return title
            }
            return "${title.take(maxLength - 1).trimEnd()}…"
        }

        fun refreshAll(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val component = ComponentName(context, ToDoWidgetProvider::class.java)
            val ids = manager.getAppWidgetIds(component)
            for (appWidgetId in ids) {
                updateWidget(context, manager, appWidgetId)
            }
            if (ids.isNotEmpty()) {
                WidgetScheduler.scheduleMidnightRefresh(context)
            }
        }

        private fun updateWidget(
            context: Context,
            manager: AppWidgetManager,
            appWidgetId: Int,
        ) {
            val options = manager.getAppWidgetOptions(appWidgetId)
            val minWidth = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0)
            val layout = if (minWidth >= 180) R.layout.widget_medium else R.layout.widget_small
            val views = RemoteViews(context.packageName, layout)

            val openIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or
                    Intent.FLAG_ACTIVITY_CLEAR_TOP or
                    Intent.FLAG_ACTIVITY_SINGLE_TOP
            }
            val openPendingIntent = PendingIntent.getActivity(
                context,
                0,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
            )
            views.setOnClickPendingIntent(R.id.widget_title, openPendingIntent)

            val summary = WidgetData.loadSummary(context)
            val visibleRows = rows(layout)

            for (row in visibleRows) {
                views.setViewVisibility(row.root, View.GONE)
            }
            views.setViewVisibility(R.id.widget_more, View.GONE)
            views.setViewVisibility(R.id.widget_empty, View.GONE)

            if (summary.error) {
                views.setTextViewText(R.id.widget_summary, "Data unavailable")
                views.setTextViewText(R.id.widget_empty, "Open ToDo and try again")
                views.setViewVisibility(R.id.widget_empty, View.VISIBLE)
                manager.updateAppWidget(appWidgetId, views)
                return
            }

            views.setTextViewText(R.id.widget_summary, summary.summaryLine)

            if (summary.empty) {
                views.setTextViewText(R.id.widget_empty, "Nothing for today")
                views.setViewVisibility(R.id.widget_empty, View.VISIBLE)
                manager.updateAppWidget(appWidgetId, views)
                return
            }

            val hasMore = summary.items.size > visibleRows.size
            val usableRows = if (hasMore) visibleRows.size - 1 else visibleRows.size
            val maxTitleLength = if (layout == R.layout.widget_medium) 32 else 20

            for (index in 0 until usableRows) {
                val item = summary.items[index]
                val row = visibleRows[index]
                val toggleIntent = Intent(context, ToDoWidgetProvider::class.java).apply {
                    action = ACTION_TOGGLE
                    putExtra(EXTRA_ITEM_KEY, item.key)
                }
                val togglePendingIntent = PendingIntent.getBroadcast(
                    context,
                    item.key.hashCode(),
                    toggleIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
                )

                views.setTextViewText(row.text, truncate(item.title, maxTitleLength))
                views.setBoolean(row.check, "setChecked", item.done)
                views.setOnClickPendingIntent(row.check, togglePendingIntent)
                views.setViewVisibility(row.root, View.VISIBLE)
            }

            if (hasMore) {
                val hidden = summary.items.size - usableRows
                views.setTextViewText(R.id.widget_more, "+$hidden more")
                views.setViewVisibility(R.id.widget_more, View.VISIBLE)
            }

            manager.updateAppWidget(appWidgetId, views)
        }
    }
}
