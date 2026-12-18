package com.todo.widget

import android.content.Context
import android.database.Cursor
import android.database.sqlite.SQLiteDatabase
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import java.util.TimeZone

object WidgetData {
    enum class ItemKind(val prefix: String) {
        TASK("task"),
        HABIT("habit"),
    }

    data class Item(
        val key: String,
        val kind: ItemKind,
        val id: String,
        val title: String,
        val done: Boolean,
    )

    data class Summary(
        val error: Boolean = false,
        val todayDone: Int = 0,
        val todayTotal: Int = 0,
        val weekDone: Int = 0,
        val weekTotal: Int = 0,
        val monthDone: Int = 0,
        val monthTotal: Int = 0,
        val items: List<Item> = emptyList(),
        val hiddenCount: Int = 0,
    ) {
        val empty: Boolean get() = items.isEmpty()

        val summaryLine: String
            get() = "Today $todayDone/$todayTotal  ·  Week $weekDone/$weekTotal  ·  Month $monthDone/$monthTotal"
    }

    private data class DateRange(val start: String, val end: String)

    private const val DATABASE_NAME = "todo.db"

    private val dateFormat = SimpleDateFormat("yyyy-MM-dd", Locale.US)
    private val timestampFormat = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US)

    init {
        timestampFormat.timeZone = TimeZone.getTimeZone("UTC")
    }

    private fun formatDate(date: Date): String = dateFormat.format(date)

    private fun clearTime(calendar: Calendar) {
        calendar.set(Calendar.HOUR_OF_DAY, 0)
        calendar.set(Calendar.MINUTE, 0)
        calendar.set(Calendar.SECOND, 0)
        calendar.set(Calendar.MILLISECOND, 0)
    }

    private fun weekRange(now: Date): DateRange {
        val calendar = Calendar.getInstance(Locale.US).apply {
            time = now
            firstDayOfWeek = Calendar.MONDAY
        }
        clearTime(calendar)

        // Calendar uses Sunday = 1; convert Monday = 0.
        val mondayOffset = (calendar.get(Calendar.DAY_OF_WEEK) + 5) % 7
        calendar.add(Calendar.DAY_OF_MONTH, -mondayOffset)
        val start = formatDate(calendar.time)
        calendar.add(Calendar.DAY_OF_MONTH, 6)
        return DateRange(start, formatDate(calendar.time))
    }

    private fun monthRange(now: Date): DateRange {
        val calendar = Calendar.getInstance(Locale.US).apply { time = now }
        clearTime(calendar)
        calendar.set(Calendar.DAY_OF_MONTH, 1)
        val start = formatDate(calendar.time)
        calendar.set(Calendar.DAY_OF_MONTH, calendar.getActualMaximum(Calendar.DAY_OF_MONTH))
        return DateRange(start, formatDate(calendar.time))
    }

    private fun openDatabase(context: Context, writable: Boolean): SQLiteDatabase? {
        val path = context.getDatabasePath(DATABASE_NAME)
        if (!path.exists()) {
            return null
        }

        val flags = if (writable) {
            SQLiteDatabase.OPEN_READWRITE
        } else {
            SQLiteDatabase.OPEN_READONLY
        }
        val database = SQLiteDatabase.openDatabase(path.absolutePath, null, flags)
        database.execSQL("PRAGMA busy_timeout = 5000;")
        database.execSQL("PRAGMA foreign_keys = ON;")
        return database
    }

    private fun hasRow(database: SQLiteDatabase, sql: String, args: Array<String>): Boolean {
        database.rawQuery(sql, args).use { cursor -> return cursor.moveToFirst() }
    }

    private data class TaskRecord(
        val id: String,
        val title: String,
        val done: Boolean,
    )

    private fun queryTasks(
        database: SQLiteDatabase,
        type: String,
        range: DateRange,
    ): List<TaskRecord> {
        val sql = """
            SELECT id, title, done_at
            FROM tasks
            WHERE type = ? AND start_date <= ? AND end_date >= ?
            ORDER BY created_at ASC, id ASC
        """.trimIndent()

        database.rawQuery(
            sql,
            arrayOf(type, range.end, range.start),
        ).use { cursor: Cursor ->
            val results = mutableListOf<TaskRecord>()
            val idIndex = cursor.getColumnIndexOrThrow("id")
            val titleIndex = cursor.getColumnIndexOrThrow("title")
            val doneIndex = cursor.getColumnIndexOrThrow("done_at")
            while (cursor.moveToNext()) {
                results += TaskRecord(
                    id = cursor.getString(idIndex),
                    title = cursor.getString(titleIndex),
                    done = !cursor.isNull(doneIndex),
                )
            }
            return results
        }
    }

    private data class HabitRecord(val id: String, val title: String)

    private fun queryHabits(database: SQLiteDatabase): List<HabitRecord> {
        database.rawQuery(
            "SELECT id, title FROM habits WHERE active = 1 ORDER BY created_at ASC, id ASC",
            null,
        ).use { cursor: Cursor ->
            val results = mutableListOf<HabitRecord>()
            val idIndex = cursor.getColumnIndexOrThrow("id")
            val titleIndex = cursor.getColumnIndexOrThrow("title")
            while (cursor.moveToNext()) {
                results += HabitRecord(cursor.getString(idIndex), cursor.getString(titleIndex))
            }
            return results
        }
    }

    private fun queryLoggedHabitIds(database: SQLiteDatabase, date: String): Set<String> {
        database.rawQuery(
            "SELECT habit_id FROM habit_logs WHERE date = ?",
            arrayOf(date),
        ).use { cursor: Cursor ->
            val results = mutableSetOf<String>()
            val index = cursor.getColumnIndexOrThrow("habit_id")
            while (cursor.moveToNext()) {
                results += cursor.getString(index)
            }
            return results
        }
    }

    /** Reads the same SQLite file the React Native app uses, including WAL data. */
    fun loadSummary(context: Context): Summary {
        val database = try {
            openDatabase(context, writable = false)
        } catch (_: Exception) {
            return Summary(error = true)
        } ?: return Summary()

        return try {
            val now = Date()
            val today = formatDate(now)
            val habits = queryHabits(database)
            val loggedHabits = queryLoggedHabitIds(database, today)
            val dailyTasks = queryTasks(
                database,
                "daily",
                DateRange(today, today),
            )
            val weeklyTasks = queryTasks(database, "weekly", weekRange(now))
            val monthlyTasks = queryTasks(database, "monthly", monthRange(now))

            val items = habits.map { habit ->
                Item(
                    key = "${ItemKind.HABIT.prefix}:${habit.id}",
                    kind = ItemKind.HABIT,
                    id = habit.id,
                    title = habit.title,
                    done = loggedHabits.contains(habit.id),
                )
            } + dailyTasks.map { task ->
                Item(
                    key = "${ItemKind.TASK.prefix}:${task.id}",
                    kind = ItemKind.TASK,
                    id = task.id,
                    title = task.title,
                    done = task.done,
                )
            }

            Summary(
                todayDone = items.count { it.done },
                todayTotal = items.size,
                weekDone = weeklyTasks.count { it.done },
                weekTotal = weeklyTasks.size,
                monthDone = monthlyTasks.count { it.done },
                monthTotal = monthlyTasks.size,
                items = items,
            )
        } catch (_: Exception) {
            Summary(error = true)
        } finally {
            database.close()
        }
    }

    private fun nowTimestamp(): String = timestampFormat.format(Date())

    /** Toggles a checkbox directly in SQLite so the app sees the same state. */
    fun toggle(context: Context, key: String): Boolean {
        val separator = key.indexOf(':')
        if (separator <= 0) {
            return false
        }

        val kind = key.substring(0, separator)
        val id = key.substring(separator + 1)
        val database = try {
            openDatabase(context, writable = true)
        } catch (_: Exception) {
            return false
        } ?: return false

        return try {
            database.beginTransaction()
            val today = formatDate(Date())

            when (kind) {
                ItemKind.TASK.prefix -> {
                    val done = hasRow(
                        database,
                        "SELECT done_at FROM tasks WHERE id = ? AND type = 'daily' AND done_at IS NOT NULL",
                        arrayOf(id),
                    )
                    val nextValue: String? = if (done) null else nowTimestamp()
                    database.execSQL(
                        "UPDATE tasks SET done_at = ? WHERE id = ? AND type = 'daily'",
                        arrayOf<Any?>(nextValue, id),
                    )
                }

                ItemKind.HABIT.prefix -> {
                    val done = hasRow(
                        database,
                        "SELECT habit_id FROM habit_logs WHERE habit_id = ? AND date = ?",
                        arrayOf(id, today),
                    )
                    if (done) {
                        database.execSQL(
                            "DELETE FROM habit_logs WHERE habit_id = ? AND date = ?",
                            arrayOf<Any?>(id, today),
                        )
                    } else {
                        database.execSQL(
                            "INSERT OR IGNORE INTO habit_logs (habit_id, date) VALUES (?, ?)",
                            arrayOf<Any?>(id, today),
                        )
                    }
                }

                else -> return false
            }

            database.setTransactionSuccessful()
            true
        } catch (_: Exception) {
            false
        } finally {
            if (database.inTransaction()) {
                database.endTransaction()
            }
            database.close()
        }
    }
}
