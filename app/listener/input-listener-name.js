import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { ref, set } from "firebase/database";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { db } from "../../services/firebase";

export default function InputListenerName({}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [errorText, setErrorText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const trimmedName = name.trim();
  const isDisabled = trimmedName.length < 2;

  const handlePressSave = async () => {
    setErrorText("");

    if (trimmedName.length < 2) {
      setErrorText("Nama minimal 2 karakter agar mudah dikenali.");
      return;
    }
    if (trimmedName.length > 24) {
      setErrorText("Nama tidak boleh melebihi 24 karakter.");
      return;
    }

    setIsSubmitting(true);

    const randomChar = Math.random().toString(36).substring(2, 10);
    const listenerId = `listener-${Date.now()}_${randomChar}`;

    const listenerData = {
      id: listenerId,
      name: trimmedName,
      status: "available",
      rating: 0,
      reviewCount: 0,
      updatedAt: Date.now(),
    };

    try {
      const listenerRef = ref(db, `availableListener/${listenerId}`);
      await set(listenerRef, listenerData);

      const parseName = JSON.stringify(listenerData);
      await AsyncStorage.setItem("listener", parseName);

      setIsSubmitting(false);
      setErrorText("");
      router.replace("/listener/listener-chat-history");
    } catch (error) {
      console.log("Gagal menyimpan listener:", error);
      setErrorText("Kesalahan server!");
      setIsSubmitting(false);
      return;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.header}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Text style={styles.backText}>Kembali</Text>
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Profil Listener</Text>

          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.content}>
          <View style={styles.card}>
            <Text style={styles.title}>Masukkan Nama Panggilanmu</Text>
            <Text style={styles.description}>
              Nama ini akan ditampilkan kepada user di daftar listener yang
              tersedia dan disimpan di perangkat ini sehingga kamu tidak perlu
              mengisinya lagi saat masuk kembali.
            </Text>

            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.counterText}>{name.length}/24</Text>
              </View>

              <TextInput
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  if (errorText) setErrorText("");
                }}
                placeholder="Contoh: Raka, Nadia, atau Kak Dimas"
                placeholderTextColor="#64748B"
                maxLength={24}
                autoFocus
                autoCorrect={false}
                returnKeyType="done"
                editable={!isSubmitting}
                onSubmitEditing={handlePressSave}
                style={[styles.input, errorText ? styles.inputError : null]}
              />

              {errorText ? (
                <Text style={styles.errorText}>{errorText}</Text>
              ) : (
                <Text style={styles.helperText}>
                  Boleh menggunakan nama samaran demi kenyamanan dan privasi.
                </Text>
              )}
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handlePressSave}
              disabled={isDisabled}
              style={[
                styles.submitButton,
                isDisabled && styles.submitButtonDisabled,
              ]}
            >
              <Text
                style={[
                  styles.submitButtonText,
                  isDisabled && styles.submitButtonTextDisabled,
                ]}
              >
                {isSubmitting ? "Menyimpan..." : "Simpan"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F172A",
  },
  flexOne: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "#1E293B",
    borderBottomWidth: 1,
    borderBottomColor: "#334155",
  },
  backButton: {
    width: 76,
    paddingVertical: 4,
  },
  backText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#94A3B8",
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#F1F5F9",
  },
  headerSpacer: {
    width: 76,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: "#1E293B",
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: "#334155",
  },
  badge: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(56, 189, 248, 0.14)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 12,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#38BDF8",
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: "#F1F5F9",
    marginBottom: 8,
    textAlign: "center",
  },
  description: {
    fontSize: 13,
    lineHeight: 20,
    color: "#94A3B8",
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  labelRow: {
    alignItems: "flex-end",
    marginBottom: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: "#E2E8F0",
  },
  counterText: {
    fontSize: 12,
    color: "#64748B",
  },
  input: {
    backgroundColor: "#0F172A",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    color: "#F1F5F9",
  },
  inputError: {
    borderColor: "#EF4444",
  },
  helperText: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 8,
    lineHeight: 17,
  },
  errorText: {
    fontSize: 12,
    color: "#F87171",
    marginTop: 8,
    lineHeight: 17,
  },
  submitButton: {
    backgroundColor: "#38BDF8",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  submitButtonDisabled: {
    backgroundColor: "#273549",
  },
  submitButtonText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
  },
  submitButtonTextDisabled: {
    color: "#64748B",
  },
});
