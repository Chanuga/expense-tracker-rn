import { CATEGORIES, Category } from "@/components/AddExpenseDialog";
import { useBudgets, useSetBudget } from "@/hooks/useBudgets";
import { useExpenses } from "@/hooks/useExpenses";
import { LinearGradient } from "expo-linear-gradient";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import {
  Button,
  Dialog,
  HelperText,
  IconButton,
  Portal,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

const CATEGORY_META: Record<
  Category,
  { icon: string; bg: string; fg: string }
> = {
  Food: { icon: "food", bg: "#dcfce7", fg: "#15803d" },
  Transport: { icon: "bus", bg: "#d1fae5", fg: "#047857" },
  Shopping: { icon: "shopping", bg: "#ccfbf1", fg: "#0f766e" },
  Bills: { icon: "receipt", bg: "#ecfccb", fg: "#4d7c0f" },
  Other: { icon: "dots-horizontal", bg: "#e7f5ec", fg: "#166534" },
};

const statusColor = (percent: number) => {
  if (percent > 100) return "#dc2626";
  if (percent >= 75) return "#f59e0b";
  return "#16a34a";
};

const Budget = () => {
  const theme = useTheme();

  // Edit dialog state
  const [editing, setEditing] = useState<Category | null>(null);
  const [draft, setDraft] = useState("");
  const [draftInvalid, setDraftInvalid] = useState(false);

  const now = new Date();
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const daysInMonth = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    0,
  ).getDate();
  const daysLeft = daysInMonth - now.getDate() + 1;

  // Data
  const budgetsQuery = useBudgets();
  const expensesQuery = useExpenses(monthKey);
  const setBudget = useSetBudget();

  const limits = budgetsQuery.data;
  const expenses = expensesQuery.data;

  // Spent per category for the current month
  const spent = useMemo(() => {
    const totals = {
      Food: 0,
      Transport: 0,
      Shopping: 0,
      Bills: 0,
      Other: 0,
    } as Record<Category, number>;
    (expenses ?? []).forEach((e) => {
      totals[e.category] += e.amount;
    });
    return totals;
  }, [expenses]);

  const { totalBudget, totalSpent, remaining, percent, dailyAllowance } =
    useMemo(() => {
      const totalBudget = CATEGORIES.reduce(
        (s, c) => s + (limits?.[c] ?? 0),
        0,
      );
      const totalSpent = CATEGORIES.reduce((s, c) => s + spent[c], 0);
      const remaining = totalBudget - totalSpent;
      return {
        totalBudget,
        totalSpent,
        remaining,
        percent: totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0,
        dailyAllowance: remaining > 0 ? remaining / daysLeft : 0,
      };
    }, [limits, spent, daysLeft]);

  const isRefetching = budgetsQuery.isRefetching || expensesQuery.isRefetching;

  const refreshAll = () =>
    Promise.all([budgetsQuery.refetch(), expensesQuery.refetch()]);

  const openEdit = (c: Category) => {
    setBudget.reset();
    setDraftInvalid(false);
    setEditing(c);
    setDraft(String(limits?.[c] ?? 0));
  };

  const closeEdit = () => {
    if (!setBudget.isPending) setEditing(null);
  };

  const saveEdit = async () => {
    if (!editing) return;

    const value = Number(draft.replace(",", "."));
    if (draft.trim() === "" || isNaN(value) || value < 0) {
      setDraftInvalid(true);
      return;
    }

    try {
      await setBudget.mutateAsync({ category: editing, limit: value });
      setEditing(null);
    } catch {
      // the error is shown inside the dialog through setBudget.error
    }
  };

  const over = remaining < 0;

  // Loading and error states (after all hooks have been called)
  if (budgetsQuery.isPending || expensesQuery.isPending) {
    return (
      <SafeAreaView
        style={[styles.center, { backgroundColor: theme.colors.background }]}
      >
        <ActivityIndicator size="large" color="#16a34a" />
      </SafeAreaView>
    );
  }

  if (budgetsQuery.isError || expensesQuery.isError) {
    const message =
      budgetsQuery.error?.message ??
      expensesQuery.error?.message ??
      "Something went wrong.";

    return (
      <SafeAreaView
        style={[styles.center, { backgroundColor: theme.colors.background }]}
      >
        <IconButton icon="wifi-off" size={48} iconColor="#86efac" />
        <Text variant="bodyLarge" style={styles.muted}>
          {message}
        </Text>
        <Button onPress={refreshAll} style={styles.retry}>
          Try again
        </Button>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      edges={["top"]}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refreshAll} />
        }
      >
        <Text variant="headlineSmall" style={styles.pageTitle}>
          Budget
        </Text>
        <Text variant="bodyMedium" style={styles.muted}>
          Monthly limits per category
        </Text>

        {/* Summary card */}
        <LinearGradient
          colors={["#14532d", "#15803d", "#22c55e"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.summaryCard}
        >
          <View style={styles.circleLarge} />
          <Text variant="labelLarge" style={styles.summaryLabel}>
            {over ? "Over budget by" : "Left to spend"}
          </Text>
          <Text variant="displaySmall" style={styles.summaryValue}>
            Rs {Math.abs(remaining).toFixed(2)}
          </Text>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.min(percent, 100)}%`,
                  backgroundColor: over ? "#fecaca" : "#ffffff",
                },
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            Rs {totalSpent.toFixed(2)} of Rs {totalBudget.toFixed(2)} ·{" "}
            {percent.toFixed(0)}% used
          </Text>

          <View style={styles.pillRow}>
            <View style={styles.pill}>
              <Text style={styles.pillLabel}>Days left</Text>
              <Text style={styles.pillValue}>{daysLeft}</Text>
            </View>
            <View style={styles.pill}>
              <Text style={styles.pillLabel}>Safe per day</Text>
              <Text style={styles.pillValue}>
                Rs {dailyAllowance.toFixed(2)}
              </Text>
            </View>
          </View>
        </LinearGradient>

        {/* Category budgets */}
        <View style={styles.sectionRow}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Category limits
          </Text>
          <Text variant="bodySmall" style={styles.muted}>
            Tap to edit
          </Text>
        </View>

        {CATEGORIES.map((c) => {
          const categorySpent = spent[c];
          const limit = limits?.[c] ?? 0;
          const pct = limit > 0 ? (categorySpent / limit) * 100 : 0;
          const color = statusColor(pct);
          const meta = CATEGORY_META[c];
          const left = limit - categorySpent;

          return (
            <Pressable key={c} onPress={() => openEdit(c)} style={styles.row}>
              <View style={styles.rowTop}>
                <View style={[styles.iconTile, { backgroundColor: meta.bg }]}>
                  <IconButton
                    icon={meta.icon}
                    iconColor={meta.fg}
                    size={22}
                    style={styles.iconInner}
                  />
                </View>

                <View style={styles.rowText}>
                  <Text variant="titleSmall" style={styles.rowTitle}>
                    {c}
                  </Text>
                  <Text variant="bodySmall" style={styles.muted}>
                    Rs {categorySpent.toFixed(2)} of Rs {limit.toFixed(2)}
                  </Text>
                </View>

                <View style={styles.rowRight}>
                  <Text
                    variant="titleSmall"
                    style={{ fontWeight: "700", color }}
                  >
                    {left >= 0
                      ? `Rs ${left.toFixed(2)} left`
                      : `Rs ${Math.abs(left).toFixed(2)} over`}
                  </Text>
                  <Text variant="bodySmall" style={styles.muted}>
                    {pct.toFixed(0)}%
                  </Text>
                </View>
              </View>

              <View style={styles.track}>
                <View
                  style={[
                    styles.fill,
                    { width: `${Math.min(pct, 100)}%`, backgroundColor: color },
                  ]}
                />
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Edit limit dialog */}
      <Portal>
        <Dialog
          visible={editing !== null}
          onDismiss={closeEdit}
          style={styles.dialog}
        >
          <Dialog.Title>{editing} Limit</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label="Monthly limit"
              mode="outlined"
              value={draft}
              onChangeText={(t) => {
                setDraft(t);
                setDraftInvalid(false);
              }}
              keyboardType="decimal-pad"
              left={<TextInput.Affix text="Rs" />}
              error={draftInvalid}
              autoComplete="off"
              importantForAutofill="no"
              autoFocus
            />
            <HelperText type="error" visible={draftInvalid}>
              Enter a number, 0 or greater.
            </HelperText>
            <HelperText type="error" visible={setBudget.isError}>
              {setBudget.error?.message}
            </HelperText>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={closeEdit} disabled={setBudget.isPending}>
              Cancel
            </Button>
            <Button
              mode="contained"
              onPress={saveEdit}
              loading={setBudget.isPending}
              disabled={setBudget.isPending}
            >
              Save
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SafeAreaView>
  );
};

export default Budget;

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 20 },
  retry: { marginTop: 12 },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  muted: { color: "#6b7f72" },
  pageTitle: { fontWeight: "700", color: "#14532d", marginTop: 8 },

  summaryCard: {
    borderRadius: 28,
    padding: 24,
    marginTop: 16,
    overflow: "hidden",
  },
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
  progressTrack: {
    height: 10,
    borderRadius: 5,
    backgroundColor: "rgba(255,255,255,0.25)",
    marginTop: 18,
    overflow: "hidden",
  },
  progressFill: { height: "100%", borderRadius: 5 },
  progressText: { color: "rgba(255,255,255,0.85)", fontSize: 12, marginTop: 8 },
  pillRow: { flexDirection: "row", gap: 12, marginTop: 18 },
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

  sectionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 28,
    marginBottom: 12,
  },
  sectionTitle: { fontWeight: "700", color: "#14532d" },

  row: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#e3f2e8",
  },
  rowTop: { flexDirection: "row", alignItems: "center" },
  iconTile: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  iconInner: { margin: 0 },
  rowText: { flex: 1, marginLeft: 12 },
  rowTitle: { fontWeight: "700", color: "#0f2a1a" },
  rowRight: { alignItems: "flex-end" },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: "#eef7f1",
    overflow: "hidden",
    marginTop: 12,
  },
  fill: { height: "100%", borderRadius: 4 },

  dialog: { backgroundColor: "#ffffff", borderRadius: 24 },
});
