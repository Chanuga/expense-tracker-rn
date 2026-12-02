import FontAwesome from "@expo/vector-icons/FontAwesome";
import { Tabs } from "expo-router";
import { useTheme } from "react-native-paper";

export default function TabsLayout() {
  const theme = useTheme();

  return (
    <Tabs
      //   screenOptions={{
      //     t
      //     tabBarActiveTintColor: theme.colors.primary, // #16a34a
      //     tabBarInactiveTintColor: "#9ca3af",
      //     tabBarLabelStyle: { fontSize: 12, fontWeight: "600" },
      //     tabBarStyle: {
      //       backgroundColor: "#ffffff",
      //       borderTopColor: "#e3f2e8",
      //       height: 64,
      //       paddingTop: 6,
      //       paddingBottom: 8,
      //     },
      //   }}
      screenOptions={{
        tabBarActiveTintColor: theme.colors.primary,
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => (
            <FontAwesome name="home" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: "Stats",
          tabBarIcon: ({ color, size }) => (
            <FontAwesome name="pie-chart" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="budget"
        options={{
          title: "Budget",
          tabBarIcon: ({ color, size }) => (
            <FontAwesome name="bullseye" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
