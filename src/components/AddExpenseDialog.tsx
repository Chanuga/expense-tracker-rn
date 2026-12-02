import DateTimePicker, {
  DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import { useEffect, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import {
  Button,
  Chip,
  Dialog,
  HelperText,
  Portal,
  Text,
  TextInput,
} from "react-native-paper";

export const CATEGORIES = [
  "Food",
  "Transport",
  "Shopping",
  "Bills",
  "Other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export type NewExpense = {
  title: string;
  amount: number;
  category: Category;
  date: string; // YYYY-MM-DD
};

type Props = {
  visible: boolean;
  onDismiss: () => void;
  onSave: (expense: NewExpense) => void | Promise<void>;
};

// Formats a Date as YYYY-MM-DD in the local timezone
const formatDate = (d: Date) => {
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
};

export default function AddExpenseDialog({
  visible,
  onDismiss,
  onSave,
}: Props) {
  const [title, setTitle] = useState("");
  console.log("title", title);
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<Category>("Food");
  const [date, setDate] = useState(new Date());
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  // Reset the form every time the dialog opens
  useEffect(() => {
    if (visible) {
      setTitle("");
      setAmount("");
      setCategory("Food");
      setDate(new Date());
      setSubmitted(false);
      setLoading(false);
    }
  }, [visible]);

  const parsedAmount = Number(amount.replace(",", "."));
  const titleError = submitted && title.trim().length === 0;
  const amountError =
    submitted && (!amount || isNaN(parsedAmount) || parsedAmount <= 0);

  const onValueChange = (_event: unknown, selected: Date) => {
    setDate(selected);
  };

  const openAndroidPicker = () => {
    DateTimePickerAndroid.open({
      value: date,
      mode: "date",
      maximumDate: new Date(),
      onValueChange,
    });
  };

  const handleSave = async () => {
    setSubmitted(true);

    const valid =
      title.trim().length > 0 &&
      amount !== "" &&
      !isNaN(parsedAmount) &&
      parsedAmount > 0;
    if (!valid) return;

    try {
      setLoading(true);
      await onSave({
        title: title.trim(),
        amount: parsedAmount,
        category,
        date: formatDate(date),
      });
      onDismiss();
    } catch (e) {
      // TODO: show an error message (Snackbar)
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onDismiss} style={styles.dialog}>
        <Dialog.Title style={styles.title}>Add Expense</Dialog.Title>

        <Dialog.ScrollArea style={styles.scrollArea}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.form}>
              <TextInput
                label="Title"
                mode="outlined"
                value={title}
                onChangeText={setTitle}
                error={titleError}
                autoCorrect={false}
                spellCheck={false}
                autoComplete="off"
                importantForAutofill="no"
                autoCapitalize="words"
              />
              <HelperText type="error" visible={titleError}>
                Please enter a title.
              </HelperText>

              <TextInput
                label="Amount"
                mode="outlined"
                value={amount}
                onChangeText={setAmount}
                keyboardType="decimal-pad"
                left={<TextInput.Affix text="Rs" />}
                error={amountError}
              />
              <HelperText type="error" visible={amountError}>
                Enter an amount greater than 0.
              </HelperText>

              <Text variant="labelLarge" style={styles.label}>
                Category
              </Text>
              <View style={styles.chips}>
                {CATEGORIES.map((c) => (
                  <Chip
                    key={c}
                    selected={category === c}
                    onPress={() => setCategory(c)}
                  >
                    {c}
                  </Chip>
                ))}
              </View>

              <Text variant="labelLarge" style={styles.label}>
                Date
              </Text>
              {Platform.OS === "android" ? (
                <Pressable onPress={openAndroidPicker}>
                  <View pointerEvents="none">
                    <TextInput
                      mode="outlined"
                      value={formatDate(date)}
                      editable={false}
                      right={<TextInput.Icon icon="calendar" />}
                    />
                  </View>
                </Pressable>
              ) : (
                <View style={styles.iosDate}>
                  <DateTimePicker
                    value={date}
                    mode="date"
                    display="compact"
                    maximumDate={new Date()}
                    onValueChange={onValueChange}
                  />
                </View>
              )}
            </View>
          </ScrollView>
        </Dialog.ScrollArea>

        <Dialog.Actions>
          <Button onPress={onDismiss} disabled={loading}>
            Cancel
          </Button>
          <Button
            mode="contained"
            onPress={handleSave}
            loading={loading}
            disabled={loading}
          >
            Save
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  dialog: { backgroundColor: "#ffffff", borderRadius: 28 },
  title: { fontWeight: "700", color: "#14532d" },
  scrollArea: { maxHeight: 440, paddingHorizontal: 20 },
  form: { paddingVertical: 4 },
  label: { marginTop: 8, marginBottom: 8, color: "#14532d" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  iosDate: { alignItems: "flex-start", marginBottom: 8 },
});
