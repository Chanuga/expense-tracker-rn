import { Category } from "@/components/AddExpenseDialog";
import { useStats } from "@/hooks/useStats";
import type { MonthStats } from "@/types/expense";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Button, IconButton, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

const CATEGORY_COLORS: Record<Category, string> = {
  Food: "#15803d",
  Transport: "#22c55e",
  Shopping: "#0d9488",
  Bills: "#84cc16",
  Other: "#86efac",
};

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const EMPTY_STATS: MonthStats = {
  month: "",
  total: 0,
  count: 0,
  avgPerDay: 0,
  byCategory: [],
  weekly: [],
};

const Stats = () => {
  const theme = useTheme();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());

  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();
  const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;

  const {
    data,
    isPending,
    isError,
    error,
    refetch,
    isRefetching,
    isPlaceholderData,
  } = useStats(monthKey);
  const stats = data ?? EMPTY_STATS;

  const goPrev = () => {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const goNext = () => {
    if (isCurrentMonth) return;
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const maxWeek = Math.max(...stats.weekly, 1);
  const topWeekIndex = stats.weekly.indexOf(Math.max(...stats.weekly));

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      edges={["top"]}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching && !isPlaceholderData}
            onRefresh={refetch}
          />
        }
      >
        {/* Title */}
        <Text variant="headlineSmall" style={styles.pageTitle}>
          Statistics
        </Text>

        {/* Month selector */}
        <View style={styles.monthRow}>
          <IconButton
            icon="chevron-left"
            size={22}
            iconColor="#14532d"
            containerColor="#ffffff"
            style={styles.monthButton}
            onPress={goPrev}
          />
          <Text variant="titleMedium" style={styles.monthLabel}>
            {MONTHS[month]} {year}
          </Text>
          <IconButton
            icon="chevron-right"
            size={22}
            iconColor={isCurrentMonth ? "#b6c9bc" : "#14532d"}
            containerColor="#ffffff"
            style={styles.monthButton}
            disabled={isCurrentMonth}
            onPress={goNext}
          />
        </View>

        {/* Summary card */}
        <LinearGradient
          colors={["#14532d", "#15803d", "#22c55e"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.summaryCard, isPlaceholderData && styles.dimmed]}
        >
          <View style={styles.circleLarge} />
          <Text variant="labelLarge" style={styles.summaryLabel}>
            Spent this month
          </Text>
          <Text variant="displaySmall" style={styles.summaryValue}>
            Rs {stats.total.toFixed(2)}
          </Text>

          <View style={styles.pillRow}>
            <View style={styles.pill}>
              <Text style={styles.pillLabel}>Avg / day</Text>
              <Text style={styles.pillValue}>
                Rs {stats.avgPerDay.toFixed(2)}
              </Text>
            </View>
            <View style={styles.pill}>
              <Text style={styles.pillLabel}>Transactions</Text>
              <Text style={styles.pillValue}>{stats.count}</Text>
            </View>
          </View>
        </LinearGradient>

        {isPending ? (
          <ActivityIndicator style={styles.loader} color="#16a34a" />
        ) : isError ? (
          <View style={styles.empty}>
            <IconButton icon="wifi-off" size={48} iconColor="#86efac" />
            <Text variant="bodyLarge" style={styles.muted}>
              {error.message}
            </Text>
            <Button onPress={() => refetch()} style={styles.retry}>
              Try again
            </Button>
          </View>
        ) : stats.count === 0 ? (
          <View style={styles.empty}>
            <IconButton
              icon="chart-box-outline"
              size={48}
              iconColor="#86efac"
            />
            <Text variant="bodyLarge" style={styles.muted}>
              No expenses in {MONTHS[month]}.
            </Text>
          </View>
        ) : (
          <View style={isPlaceholderData && styles.dimmed}>
            {/* Category breakdown */}
            <View style={styles.card}>
              <Text variant="titleMedium" style={styles.cardTitle}>
                By category
              </Text>

              {/* Stacked share bar */}
              <View style={styles.stackBar}>
                {stats.byCategory.map((c) => (
                  <View
                    key={c.category}
                    style={{
                      width: `${c.percent}%`,
                      backgroundColor: CATEGORY_COLORS[c.category],
                    }}
                  />
                ))}
              </View>

              {stats.byCategory.map((c) => (
                <View key={c.category} style={styles.catRow}>
                  <View style={styles.catHeader}>
                    <View style={styles.catLeft}>
                      <View
                        style={[
                          styles.dot,
                          { backgroundColor: CATEGORY_COLORS[c.category] },
                        ]}
                      />
                      <Text variant="bodyMedium" style={styles.catName}>
                        {c.category}
                      </Text>
                    </View>
                    <Text variant="bodyMedium" style={styles.catAmount}>
                      Rs {c.amount.toFixed(2)}{" "}
                      <Text style={styles.muted}>
                        ({c.percent.toFixed(0)}%)
                      </Text>
                    </Text>
                  </View>
                  <View style={styles.track}>
                    <View
                      style={[
                        styles.fill,
                        {
                          width: `${c.percent}%`,
                          backgroundColor: CATEGORY_COLORS[c.category],
                        },
                      ]}
                    />
                  </View>
                </View>
              ))}
            </View>

            {/* Weekly chart */}
            <View style={styles.card}>
              <Text variant="titleMedium" style={styles.cardTitle}>
                Weekly spending
              </Text>

              <View style={styles.chart}>
                {stats.weekly.map((value, i) => (
                  <View key={i} style={styles.barCol}>
                    <Text style={styles.barValue}>
                      {value > 0 ? `Rs ${value.toFixed(0)}` : ""}
                    </Text>
                    <View style={styles.barTrack}>
                      <View
                        style={[
                          styles.bar,
                          {
                            height: `${(value / maxWeek) * 100}%`,
                            backgroundColor:
                              i === topWeekIndex ? "#15803d" : "#86efac",
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.barLabel}>W{i + 1}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Top category highlight */}
            <View style={styles.highlight}>
              <IconButton
                icon="trophy-outline"
                size={22}
                iconColor="#15803d"
                containerColor="#dcfce7"
              />
              <View style={styles.highlightText}>
                <Text variant="bodySmall" style={styles.muted}>
                  Top category
                </Text>
                <Text variant="titleMedium" style={styles.catName}>
                  {stats.byCategory[0].category} · Rs{" "}
                  {stats.byCategory[0].amount.toFixed(2)}
                </Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export default Stats;

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  muted: { color: "#6b7f72" },
  dimmed: { opacity: 0.5 },

  pageTitle: {
    fontWeight: "700",
    color: "#14532d",
    marginTop: 8,
    marginBottom: 8,
  },

  monthRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  monthButton: { margin: 0 },
  monthLabel: { fontWeight: "700", color: "#14532d" },

  summaryCard: { borderRadius: 28, padding: 24, overflow: "hidden" },
  circleLarge: {
    position: "absolute",
    top: -50,
    right: -40,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: "rgba(255,255,255,0.10)",
  },
  summaryLabel: { color: "rgba(255,255,255,0.8)" },
  summaryValue: { color: "#ffffff", fontWeight: "800", marginTop: 4 },
  pillRow: { flexDirection: "row", gap: 12, marginTop: 20 },
  pill: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  pillLabel: { color: "rgba(255,255,255,0.75)", fontSize: 12 },
  pillValue: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 16,
    marginTop: 2,
  },

  card: {
    backgroundColor: "#ffffff",
    borderRadius: 24,
    padding: 18,
    marginTop: 16,
    borderWidth: 1,
    borderColor: "#e3f2e8",
  },
  cardTitle: { fontWeight: "700", color: "#14532d", marginBottom: 14 },

  stackBar: {
    flexDirection: "row",
    height: 14,
    borderRadius: 7,
    overflow: "hidden",
    marginBottom: 18,
    backgroundColor: "#e3f2e8",
  },
  catRow: { marginBottom: 14 },
  catHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  catLeft: { flexDirection: "row", alignItems: "center" },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  catName: { fontWeight: "600", color: "#0f2a1a" },
  catAmount: { fontWeight: "700", color: "#0f2a1a" },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: "#eef7f1",
    overflow: "hidden",
  },
  fill: { height: "100%", borderRadius: 4 },

  chart: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    height: 170,
  },
  barCol: { flex: 1, alignItems: "center", height: "100%" },
  barValue: { fontSize: 11, color: "#6b7f72", marginBottom: 4, height: 14 },
  barTrack: {
    flex: 1,
    width: 28,
    justifyContent: "flex-end",
    backgroundColor: "#f1f8f3",
    borderRadius: 10,
    overflow: "hidden",
  },
  bar: { width: "100%", borderRadius: 10 },
  barLabel: { marginTop: 6, fontSize: 12, color: "#6b7f72", fontWeight: "600" },

  highlight: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 10,
    marginTop: 16,
    borderWidth: 1,
    borderColor: "#e3f2e8",
  },
  highlightText: { marginLeft: 6 },

  empty: { alignItems: "center", marginTop: 60 },
  loader: { marginTop: 60 },
  retry: { marginTop: 12 },
});
