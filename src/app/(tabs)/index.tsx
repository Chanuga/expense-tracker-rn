import AddExpenseDialog, { Category } from "@/components/AddExpenseDialog";
import { expensesService } from "@/services/expenses";
import type { Expense, NewExpense } from "@/types/expense";
import { toMonthKey } from "@/utils/date";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  View,
} from "react-native";
import { Button, FAB, IconButton, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

const CATEGORY_STYLES: Record<
  Category,
  { icon: string; bg: string; fg: string }
> = {
  Food: { icon: "food", bg: "#dcfce7", fg: "#15803d" },
  Transport: { icon: "bus", bg: "#d1fae5", fg: "#047857" },
  Shopping: { icon: "shopping", bg: "#ccfbf1", fg: "#0f766e" },
  Bills: { icon: "receipt", bg: "#ecfccb", fg: "#4d7c0f" },
  Other: { icon: "dots-horizontal", bg: "#e7f5ec", fg: "#166534" },
};

const Home = () => {
  const theme = useTheme();
  const queryClient = useQueryClient();
  const [dialogVisible, setDialogVisible] = useState(false);
  const monthKey = toMonthKey();

  const { data, isPending, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ["expenses", monthKey],
    queryFn: () => expensesService.getAll(monthKey),
  });

  // Stable reference, so the useMemo below doesn't recompute on every render
  const expenses = useMemo(() => data ?? [], [data]);

  const addExpense = useMutation({
    mutationFn: (expense: NewExpense) => expensesService.create(expense),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });

  const deleteExpense = useMutation({
    mutationFn: (id: string) => expensesService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
    onError: (err) => Alert.alert("Couldn't delete", err.message),
  });

  const { total, biggest } = useMemo(() => {
    const amounts = expenses.map((e) => e.amount);
    return {
      total: amounts.reduce((sum, a) => sum + a, 0),
      biggest: amounts.length ? Math.max(...amounts) : 0,
    };
  }, [expenses]);

  const handleDelete = (id: string) => {
    deleteExpense.mutate(id);
  };

  // The dialog awaits this: it stays open and shows its spinner until the API
  // call finishes, and stays open if the call throws
  const handleAdd = async (newExpense: NewExpense) => {
    await addExpense.mutateAsync(newExpense);
  };

  const renderHeader = () => (
    <View>
      <View style={styles.topRow}>
        <View>
          <Text variant="bodyMedium" style={styles.muted}>
            Welcome back
          </Text>
          <Text variant="headlineSmall" style={styles.pageTitle}>
            My Expenses
          </Text>
        </View>
      </View>

      <LinearGradient
        colors={["#14532d", "#15803d", "#22c55e"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.balanceCard}
      >
        <View style={styles.circleLarge} />
        <View style={styles.circleSmall} />

        <Text variant="labelLarge" style={styles.balanceLabel}>
          Total spent
        </Text>
        <Text variant="displaySmall" style={styles.balanceValue}>
          Rs {total.toFixed(2)}
        </Text>

        <View style={styles.statsRow}>
          <View style={styles.statPill}>
            <Text style={styles.statLabel}>Expenses</Text>
            <Text style={styles.statValue}>{expenses.length}</Text>
          </View>
          <View style={styles.statPill}>
            <Text style={styles.statLabel}>Biggest</Text>
            <Text style={styles.statValue}>Rs {biggest.toFixed(2)}</Text>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.sectionRow}>
        <Text variant="titleMedium" style={styles.sectionTitle}>
          Recent expenses
        </Text>
        <Text variant="bodySmall" style={styles.muted}>
          {expenses.length} items
        </Text>
      </View>
    </View>
  );

  const renderItem = ({ item }: { item: Expense }) => {
    const cat = CATEGORY_STYLES[item.category];
    const deletingThis =
      deleteExpense.isPending && deleteExpense.variables === item.id;

    return (
      <View style={styles.row}>
        <View style={[styles.iconTile, { backgroundColor: cat.bg }]}>
          <IconButton
            icon={cat.icon}
            iconColor={cat.fg}
            size={22}
            style={styles.iconInner}
          />
        </View>

        <View style={styles.rowText}>
          <Text variant="titleSmall" style={styles.rowTitle}>
            {item.title}
          </Text>
          <Text variant="bodySmall" style={styles.muted}>
            {item.category} · {item.date}
          </Text>
        </View>

        <Text variant="titleMedium" style={styles.rowAmount}>
          - Rs {item.amount.toFixed(2)}
        </Text>

        <IconButton
          icon="trash-can-outline"
          size={18}
          iconColor="#dc2626"
          disabled={deletingThis}
          onPress={() => handleDelete(item.id)}
        />
      </View>
    );
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      edges={["top"]}
    >
      <FlatList
        data={expenses}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshing={isRefetching}
        onRefresh={refetch}
        ListEmptyComponent={
          isPending ? (
            <ActivityIndicator style={{ marginTop: 60 }} color="#16a34a" />
          ) : isError ? (
            <View style={styles.empty}>
              <IconButton icon="wifi-off" size={48} iconColor="#86efac" />
              <Text variant="bodyLarge" style={styles.muted}>
                {error.message}
              </Text>
              <Button onPress={() => refetch()} style={{ marginTop: 12 }}>
                Try again
              </Button>
            </View>
          ) : (
            <View style={styles.empty}>
              <IconButton icon="wallet-outline" size={48} iconColor="#86efac" />
              <Text variant="bodyLarge" style={styles.muted}>
                No expenses yet. Tap "Add expense" to start.
              </Text>
            </View>
          )
        }
      />

      <FAB
        icon="plus"
        label="Add expense"
        color="#ffffff"
        style={styles.fab}
        onPress={() => setDialogVisible(true)}
      />

      <AddExpenseDialog
        visible={dialogVisible}
        onDismiss={() => setDialogVisible(false)}
        onSave={handleAdd}
      />
    </SafeAreaView>
  );
};

export default Home;

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { paddingHorizontal: 20, paddingBottom: 120 },

  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
    marginBottom: 16,
  },
  pageTitle: { fontWeight: "700", color: "#14532d" },
  muted: { color: "#6b7f72" },

  balanceCard: {
    borderRadius: 28,
    padding: 24,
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
  circleSmall: {
    position: "absolute",
    bottom: -40,
    left: -20,
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  balanceLabel: { color: "rgba(255,255,255,0.8)" },
  balanceValue: { color: "#ffffff", fontWeight: "800", marginTop: 4 },
  statsRow: { flexDirection: "row", gap: 12, marginTop: 20 },
  statPill: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  statLabel: { color: "rgba(255,255,255,0.75)", fontSize: 12 },
  statValue: {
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
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderRadius: 20,
    paddingVertical: 10,
    paddingLeft: 12,
    paddingRight: 4,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#e3f2e8",
  },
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
  rowAmount: { fontWeight: "700", color: "#15803d" },

  empty: { alignItems: "center", marginTop: 60 },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 24,
    backgroundColor: "#16a34a",
    borderRadius: 20,
  },
});
