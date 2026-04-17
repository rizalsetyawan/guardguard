import { Tabs } from "expo-router";
import { useColorScheme } from "react-native";
import { Colors } from "../../constants/Colors";

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors.ui.accent,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarStyle: {
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
          borderTopWidth: 1,
          paddingBottom: 4,
          height: 58,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
          marginTop: -2,
        },
        headerStyle: {
          backgroundColor: theme.bg,
        },
        headerTintColor: theme.text,
        headerTitleStyle: {
          fontWeight: "800",
          fontSize: 18,
        },
        headerShadowVisible: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Periksa",
          tabBarLabel: "Periksa",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon emoji="🛡️" color={color} focused={focused} />
          ),
          headerTitle: "🛡️ GuardGuard",
        }}
      />
      <Tabs.Screen
        name="scanner"
        options={{
          title: "Scanner",
          tabBarLabel: "Scanner",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon emoji="🔗" color={color} focused={focused} />
          ),
          headerTitle: "🔗 Pinjol & Link Scanner",
        }}
      />
      <Tabs.Screen
        name="komunitas"
        options={{
          title: "Komunitas",
          tabBarLabel: "Komunitas",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon emoji="👥" color={color} focused={focused} />
          ),
          headerTitle: "👥 Alert Komunitas",
        }}
      />
      <Tabs.Screen
        name="belajar"
        options={{
          title: "Belajar",
          tabBarLabel: "Belajar",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon emoji="📚" color={color} focused={focused} />
          ),
          headerTitle: "📚 Digital Literacy",
        }}
      />
    </Tabs>
  );
}

function TabIcon({
  emoji,
  focused,
}: {
  emoji: string;
  color: string;
  focused: boolean;
}) {
  const { Text, View } = require("react-native");
  return (
    <View
      style={{
        alignItems: "center",
        justifyContent: "center",
        transform: [{ scale: focused ? 1.15 : 1 }],
      }}
    >
      <Text style={{ fontSize: 20 }}>{emoji}</Text>
    </View>
  );
}
