import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { db, onValue, push, ref } from "../services/firebase";
import { update } from "firebase/database";

export default function ChatScreen() {
  const router = useRouter();
  const [inputText, setInputText] = useState("");
  const [messages, setMessages] = useState([]);

  const { roomId, role, listenerId, listenerName } = useLocalSearchParams();

  console.log(listenerName);

  useEffect(() => {
    const chatRef = ref(db, `chat/${roomId}/messages`);

    const unsubscribe = onValue(chatRef, (snapshot) => {
      const data = snapshot.val();

      if (data) {
        const loadedMessages = Object.keys(data).map((key) => ({
          id: key,
          ...data[key],
        }));
        setMessages(loadedMessages);
      } else {
        setMessages([]);
      }
    });

    return () => unsubscribe();
  }, []);

  async function sendMessage() {
    const trimmedText = inputText.trim();
    if (!trimmedText || !roomId) return;

    const chatRef = ref(db, `chat/${roomId}/messages`);
    const roomRef = ref(db, `rooms/${roomId}`);

    try {
      await push(chatRef, {
        sender: role,
        text: trimmedText,
        timestamp: Date.now(),
      });

      await update(roomRef, {
        lastMessage: trimmedText,
        lastMessageAt: Date.now(),
      });

      setInputText("");
    } catch (error) {
      console.log("Gagal mengirim pesan:", error);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.chatHeader}>
        <TouchableOpacity
          onPress={() => {
            role == "user"
              ? router.replace("/user/available-listener")
              : router.replace("/");
          }}
        >
          <Text style={styles.backButton}>Keluar</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() =>
            alert("Nomor Darurat Hotline Kesehatan Mental: 119 (Ext 8)")
          }
        >
          <Text style={styles.sosButton}>SOS</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          style={styles.chatContainer}
          contentContainerStyle={{ paddingVertical: 16 }}
        >
          {messages.map((msg) => {
            const userRole = msg.sender === role;
            return (
              <View
                key={msg.id}
                style={[
                  styles.chatBubble,
                  userRole
                    ? [styles.rightBubble, { alignSelf: "flex-end" }]
                    : [styles.leftBubble, { alignSelf: "flex-start" }],
                ]}
              >
                <Text
                  style={[
                    styles.chatText,
                    userRole ? styles.rightBubbleText : styles.leftBubbleText,
                  ]}
                >
                  {msg.text}
                </Text>
              </View>
            );
          })}
        </ScrollView>

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.textInput}
            placeholder="Tulis pesanmu di sini..."
            placeholderTextColor="#64748B"
            value={inputText}
            onChangeText={setInputText}
          />
          <TouchableOpacity style={styles.sendButton} onPress={sendMessage}>
            <Text style={styles.sendButtonText}>Kirim</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0F19",
  },
  chatHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#1E293B",
    backgroundColor: "#0F172A",
  },
  backButton: {
    fontSize: 14,
    color: "#94A3B8",
    fontWeight: "500",
  },
  headerInfo: {
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#F8FAFC",
  },
  sosButton: {
    color: "#F87171",
    fontWeight: "bold",
    fontSize: 14,
    backgroundColor: "rgba(239, 68, 68, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  chatContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  chatBubble: {
    padding: 12,
    borderRadius: 16,
    marginVertical: 6,
    maxWidth: "75%",
  },
  rightBubble: {
    backgroundColor: "#F1F5F9",
    borderBottomRightRadius: 4,
  },
  leftBubble: {
    backgroundColor: "#38BDF8",
    borderBottomLeftRadius: 4,
  },
  chatText: {
    fontSize: 14,
    lineHeight: 20,
  },
  rightBubbleText: {
    color: "#1E293B",
  },
  leftBubbleText: {
    color: "#F1F5F9",
  },
  inputContainer: {
    flexDirection: "row",
    padding: 12,
    backgroundColor: "#0F172A",
    borderTopWidth: 1,
    borderTopColor: "#1E293B",
    alignItems: "center",
  },
  textInput: {
    flex: 1,
    backgroundColor: "#1E293B",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    fontSize: 14,
    color: "#F8FAFC",
    maxHeight: 100,
  },
  sendButton: {
    marginLeft: 8,
    backgroundColor: "#38BDF8",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  sendButtonText: {
    color: "#052E16",
    fontWeight: "600",
    fontSize: 14,
  },
});
