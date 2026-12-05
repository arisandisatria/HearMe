import { SafeAreaView } from "react-native-safe-area-context";
import { StyleSheet, Text, View, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { db, push } from "../services/firebase";
import { ref, set } from "firebase/database";

export default function App() {
  const router = useRouter();

  async function handleCreateUserRoom() {
    try {
      const roomRef = ref(db, "rooms");

      const newRoomRef = push(roomRef);
      const roomId = newRoomRef.key;

      await set(newRoomRef, {
        status: "waiting",
        createdAt: Date.now(),
      });

      router.push({
        pathname: "/chat",
        params: { role: "user", roomId },
      });
    } catch (error) {
      console.log("Failed making room:", error);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>HearMe</Text>
        <Text style={styles.subtitle}>
          Tempat aman untuk cerita dan didengar secara real-time.
        </Text>

        <View style={styles.roleButtonContainer}>
          <TouchableOpacity
            style={styles.button}
            onPress={() =>
              router.push({
                pathname: "/listener/listener-chat-history",
                params: { role: "listener" },
              })
            }
          >
            <Text style={styles.buttonText}>Mulai sebagai Listener</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.button}
            onPress={() =>
              router.push({
                pathname: "/user/available-listener",
                params: { role: "user" },
              })
            }
          >
            <Text style={styles.buttonText}>Mulai sebagai User</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F172A",
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#F1F5F9",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#94A3B8",
    textAlign: "center",
    marginBottom: 32,
  },
  roleButtonContainer: {
    width: "100%",
    gap: 8,
  },
  button: {
    backgroundColor: "#38BDF8",
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    width: "100%",
    alignItems: "center",
  },
  buttonText: {
    color: "#0F172A",
    fontSize: 16,
    fontWeight: "600",
  },
});
