import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { onValue, push, ref, update } from "firebase/database";
import { db } from "../../services/firebase";

export default function ListenerChatHistory() {
  const router = useRouter();
  const [chatList, setChatList] = useState([]);
  const [listenerData, setListenerData] = useState();
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    getListenerData();
  }, []);

  useEffect(() => {
    if (!listenerData) return;

    setIsLoading(true);
    const roomsRef = ref(db, "rooms");

    const unsubscribe = onValue(roomsRef, (snapshot) => {
      const data = snapshot.val();

      if (data) {
        const loadedRooms = Object.keys(data)
          .map((key) => ({
            id: key,
            ...data[key],
          }))
          .filter((room) => room.listenerId === listenerData.id);

        setChatList(loadedRooms);
        setIsLoading(false);
      } else {
        setAvailableListener([]);
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, [listenerData]);

  async function getListenerData() {
    try {
      const getListenerItem = await AsyncStorage.getItem("listener");
      const parseData =
        getListenerItem != null ? JSON.parse(getListenerItem) : null;
      setListenerData(parseData);
    } catch (error) {
      console.log("Kesalahan Server!");
    }
  }

  async function backToIndex() {
    try {
      if (!listenerData) router.replace("/");

      const updatedData = {
        ...listenerData,
        status: "offline",
      };

      setListenerData(updatedData);

      const parseData = JSON.stringify(updatedData);
      await AsyncStorage.setItem("listener", parseData);
    } catch (error) {
      console.log("Kesalahan server!");
    }
    router.replace("/");
  }

  async function handleEnterChatRoom(room) {
    if (!room?.id) return;

    try {
      const roomRef = ref(db, `rooms/${room.id}`);

      await update(roomRef, {
        listenerId: listenerData?.id ?? room.listenerId,
        status: "active",
        updatedAt: Date.now(),
      });

      router.push({
        pathname: "/chat",
        params: {
          roomId: room.id,
          role: "listener",
        },
      });
    } catch (error) {
      console.log("Gagal masuk room:", error);
    }
  }

  const getStatusMeta = (status) => {
    switch (status) {
      case "active":
        return {
          label: "Berlangsung",
          dotColor: "#22C55E",
          badgeBg: "rgba(34, 197, 94, 0.14)",
          textColor: "#4ADE80",
          actionLabel: "Lanjutkan",
        };
      case "waiting":
        return {
          label: "Menunggu",
          dotColor: "#F59E0B",
          badgeBg: "rgba(245, 158, 11, 0.14)",
          textColor: "#FBBF24",
          actionLabel: "Masuk Room",
        };
      case "ended":
      default:
        return {
          label: "Selesai",
          dotColor: "#64748B",
          badgeBg: "rgba(100, 116, 139, 0.16)",
          textColor: "#94A3B8",
          actionLabel: "Lihat Chat",
        };
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => backToIndex()}
          activeOpacity={0.75}
          style={styles.backButton}
        >
          <Text style={styles.backText}>Kembali</Text>
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Riwayat Chat</Text>
          <Text style={styles.headerSubtitle}>@{listenerData?.name}</Text>
        </View>

        <View style={styles.headerRightSpacer} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {isLoading ? (
          <View style={styles.emptyCard}>
            <ActivityIndicator
              size="large"
              color="#38BDF8"
              style={{ marginBottom: 16 }}
            />
            <Text style={styles.emptyTitle}>Loading riwayat chat...</Text>
            <Text style={styles.emptyDesc}>
              Sedang loading riwayat chat kamu.
            </Text>
          </View>
        ) : chatList.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>Belum ada riwayat chat</Text>
            <Text style={styles.emptyDescription}>
              Percakapan yang pernah kamu tangani akan tersimpan di daftar ini
              untuk dibaca kembali.
            </Text>
          </View>
        ) : (
          chatList.map((item, index) => {
            const statusMeta = getStatusMeta(item.status);
            const isEnded = item.status === "ended";

            return (
              <TouchableOpacity
                key={item.id ?? index}
                activeOpacity={0.8}
                onPress={() => handleEnterChatRoom(item)}
                style={[styles.card, isEnded && styles.cardEnded]}
              >
                <View style={styles.cardTopRow}>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: statusMeta.badgeBg },
                    ]}
                  >
                    <View
                      style={[
                        styles.statusDot,
                        { backgroundColor: statusMeta.dotColor },
                      ]}
                    />
                    <Text
                      style={[
                        styles.statusLabel,
                        { color: statusMeta.textColor },
                      ]}
                    >
                      {statusMeta.label}
                    </Text>
                  </View>

                  <Text style={styles.timeText}>
                    {item.timeLabel ?? "Baru saja"}
                  </Text>
                </View>

                <Text style={styles.cardTitle} numberOfLines={1}>
                  {`User ${index + 1}`}
                </Text>

                <Text style={styles.previewText} numberOfLines={2}>
                  {item.lastMessage ?? "Belum ada pesan di ruang obrolan ini."}
                </Text>

                <View style={styles.cardFooter}>
                  <Text style={styles.metaHint}>
                    {isEnded ? "Mode baca saja" : "Ketuk untuk membuka"}
                  </Text>
                  <Text
                    style={[
                      styles.actionText,
                      isEnded && styles.actionTextMuted,
                    ]}
                  >
                    {statusMeta.actionLabel} →
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F172A",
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
  headerCenter: {
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#F1F5F9",
  },
  headerSubtitle: {
    fontSize: 12,
    color: "#94A3B8",
    marginTop: 2,
  },
  headerRightSpacer: {
    width: 76,
  },
  scrollView: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 28,
  },
  listContentWithFab: {
    paddingBottom: 96,
  },
  emptyCard: {
    backgroundColor: "#1E293B",
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#334155",
    marginTop: 20,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#F1F5F9",
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 13,
    lineHeight: 20,
    color: "#94A3B8",
    textAlign: "center",
  },
  card: {
    backgroundColor: "#1E293B",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#334155",
  },
  cardEnded: {
    backgroundColor: "#172033",
    borderColor: "#273549",
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    gap: 6,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 999,
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: "600",
  },
  timeText: {
    fontSize: 12,
    color: "#64748B",
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#F1F5F9",
    marginBottom: 4,
  },
  previewText: {
    fontSize: 13,
    lineHeight: 19,
    color: "#94A3B8",
    marginBottom: 12,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#273549",
  },
  metaHint: {
    fontSize: 12,
    color: "#64748B",
  },
  actionText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#38BDF8",
  },
  actionTextMuted: {
    color: "#94A3B8",
  },
  emptyState: {
    backgroundColor: "#1E293B",
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#334155",
    marginTop: 20,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#F1F5F9",
    marginBottom: 6,
  },
  emptyDescription: {
    fontSize: 13,
    lineHeight: 20,
    color: "#94A3B8",
    textAlign: "center",
  },
  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "#0F172A",
    borderTopWidth: 1,
    borderTopColor: "#1E293B",
  },
  createButton: {
    backgroundColor: "#38BDF8",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  createButtonText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
  },
});
