import { SafeAreaView } from "react-native-safe-area-context";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { get, ref } from "firebase/database";
import { db } from "../services/firebase";
import { useState } from "react";

export default function App() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  async function handleListenerEnter() {
    setIsLoading(true);
    try {
      const listenerData = await AsyncStorage.getItem("listener");
      const parseData = listenerData != null ? JSON.parse(listenerData) : null;

      if (!parseData) {
        await AsyncStorage.removeItem("listener");
        router.push("/listener/input-listener-name");
        setIsLoading(false);
        return;
      }

      const listenerSnap = await get(
        ref(db, `availableListener/${parseData.id}`),
      );

      if (!listenerSnap.exists()) {
        await AsyncStorage.removeItem("listener");
        router.push("/listener/input-listener-name");
        setIsLoading(false);
        return;
      }

      router.push({
        pathname: "/listener/listener-chat-history",
        params: parseData,
      });
    } catch (error) {
      console.log("Gagal memeriksa data listener:", error);
      router.push("/listener/input-listener-name");
    }
    setIsLoading(false);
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
            onPress={() => handleListenerEnter()}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#F1F5F9" />
            ) : (
              <Text style={styles.buttonText}>Mulai sebagai Listener</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.button}
            onPress={() => router.push("/user/available-listener")}
          >
            <Text style={styles.buttonText}>Mulai sebagai User</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.roleButtonContainer, { marginTop: 60 }]}>
          <Text style={[styles.title, { textAlign: "center" }]}>
            Developer Mode
          </Text>
          <TouchableOpacity
            style={styles.button}
            onPress={async () => await AsyncStorage.removeItem("listener")}
          >
            <Text style={styles.buttonText}>
              Hapus key item dari AsyncStorage
            </Text>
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
