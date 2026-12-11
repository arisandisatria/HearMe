import AsyncStorage from "@react-native-async-storage/async-storage";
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
import { db, onValue, push, ref } from "../../services/firebase";
import { SafeAreaView } from "react-native-safe-area-context";
import { set } from "firebase/database";

export default function AvailableListeners() {
  const [availableListener, setAvailableListener] = useState([]);
  const [pageContent, setPageContent] = useState("available-listener");
  const [chatList, setChatList] = useState([]);
  const [currentListenerId, setCurrentListenerId] = useState();
  const [currentUserId, setCurrentUserId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [userRooms, setUserRooms] = useState([]);
  const router = useRouter();

  useEffect(() => {
    async function loadCurrentUserId() {
      try {
        const savedUserId = await AsyncStorage.getItem("userId");
        setCurrentUserId(savedUserId ?? null);
      } catch (error) {
        console.log("Gagal memuat userId lokal:", error);
        setCurrentUserId(null);
      }
    }

    loadCurrentUserId();
  }, []);

  useEffect(() => {
    async function loadCurrentListenerId() {
      try {
        const savedListener = await AsyncStorage.getItem("listener");
        if (savedListener) {
          const parseData = JSON.parse(savedListener);
          setCurrentListenerId(parseData?.id ?? null);
        }
      } catch (error) {
        console.log("Gagal loading data listener lokal:", error);
      }
    }

    loadCurrentListenerId();
  }, []);

  useEffect(() => {
    setIsLoading(true);
    const availableListenerRef = ref(db, "availableListener");

    const unsubscribe = onValue(availableListenerRef, (snapshot) => {
      const data = snapshot.val();

      if (data) {
        const loadedListeners = Object.keys(data).map((key) => ({
          id: key,
          ...data[key],
        }));

        const otherListeners = currentListenerId
          ? loadedListeners.filter((item) => item.id !== currentListenerId)
          : loadedListeners;

        setAvailableListener(otherListeners);
        setIsLoading(false);
      } else {
        setAvailableListener([]);
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, [currentListenerId]);

  useEffect(() => {
    if (!currentUserId) {
      setUserRooms([]);
      setChatList([]);
      return;
    }

    setIsLoading(true);
    const roomsRef = ref(db, "rooms");

    const unsubscribe = onValue(roomsRef, (snapshot) => {
      const data = snapshot.val();

      if (data) {
        const filteredRooms = Object.keys(data)
          .map((key) => ({
            id: key,
            ...data[key],
          }))
          .filter((room) => room.userId === currentUserId)
          .sort(
            (a, b) =>
              (b.lastMessageAt ?? b.createdAt ?? 0) -
              (a.lastMessageAt ?? a.createdAt ?? 0),
          );

        setUserRooms(filteredRooms);
        setChatList(filteredRooms);
      } else {
        setUserRooms([]);
        setChatList([]);
      }

      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [currentUserId]);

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

  const onlineCount = availableListener.filter(
    (item) => item.status === "online" || item.status === "available",
  ).length;

  const getInitials = (name = "") => {
    return name
      .split(" ")
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("");
  };

  async function createUserId() {
    const savedUserId = await AsyncStorage.getItem("userId");
    if (savedUserId) return savedUserId;

    const randomChar = Math.random().toString(36).substring(2, 10);
    const newUserId = `user-${Date.now()}_${randomChar}`;
    await AsyncStorage.setItem("userId", newUserId);
    return newUserId;
  }

  async function handleCreateUserRoom(listener) {
    try {
      if (!listener?.id) return;

      const userId = await createUserId();
      if (!currentUserId) {
        setCurrentUserId(userId);
      }

      const existingRoom = userRooms.find(
        (room) => room.userId === userId && room.listenerId === listener.id,
      );

      if (existingRoom) {
        router.push({
          pathname: "/chat",
          params: {
            roomId: existingRoom.id,
            role: "user",
            listenerId: listener.id,
            listenerName: existingRoom.listenerName ?? listener.name,
          },
        });
        return;
      }

      const roomRef = ref(db, "rooms");
      const newRoomRef = push(roomRef);
      const roomId = newRoomRef.key;

      await set(newRoomRef, {
        userId,
        listenerId: listener.id,
        listenerName: listener.name,
        status: "waiting",
        createdAt: Date.now(),
      });

      router.push({
        pathname: "/chat",
        params: {
          roomId,
          role: "user",
          listenerId: listener.id,
          listenerName: listener.name,
        },
      });
    } catch (error) {
      console.log("Gagal membuka atau membuat room:", error);
    }
  }

  function handleOpenHistoryChat(item) {
    if (!item?.id) return;

    router.push({
      pathname: "/chat",
      params: {
        roomId: item.id,
        role: "user",
        listenerId: item.listenerId,
        listenerName: item.listenerName,
      },
    });
  }

  function formatRoomTime(createdAt) {
    if (!createdAt) return "Baru saja";
    const diffMinutes = Math.max(
      0,
      Math.floor((Date.now() - createdAt) / 60000),
    );
    if (diffMinutes < 1) return "Baru saja";
    if (diffMinutes < 60) return `${diffMinutes} mnt lalu`;
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours} jam lalu`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} hari lalu`;
  }

  let content;

  switch (pageContent) {
    case "available-listener":
      content = (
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
              <Text style={styles.emptyTitle}>Loading daftar listener...</Text>
              <Text style={styles.emptyDesc}>
                Sedang mencari listener yang sedang online untukmu.
              </Text>
            </View>
          ) : availableListener.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>
                Belum ada listener yang siap
              </Text>
              <Text style={styles.emptyDesc}>
                Semua listener sedang mendampingi sesi lain. Coba cek lagi
                beberapa saat atau pilih filter semua listener.
              </Text>
            </View>
          ) : (
            availableListener.map((listener) => {
              const isOnline = listener.status === "online";

              return (
                <TouchableOpacity
                  key={listener.id}
                  onPress={() => handleCreateUserRoom(listener)}
                  style={[
                    styles.profileCard,
                    !isOnline && styles.profileCardBusy,
                  ]}
                >
                  <View style={styles.cardHeader}>
                    <View style={styles.avatarCircle}>
                      <Text style={styles.avatarText}>
                        {getInitials(listener.name)}
                      </Text>
                    </View>

                    <View style={styles.identityWrap}>
                      <View style={styles.nameRow}>
                        <Text style={styles.listenerName} numberOfLines={1}>
                          {listener.name}
                        </Text>
                        <View
                          style={[
                            styles.statusBadge,
                            isOnline
                              ? styles.statusOnlineBg
                              : styles.statusBusyBg,
                          ]}
                        >
                          <View
                            style={[
                              styles.statusDot,
                              {
                                backgroundColor: isOnline
                                  ? "#22C55E"
                                  : "#F59E0B",
                              },
                            ]}
                          />
                          <Text
                            style={[
                              styles.statusText,
                              { color: isOnline ? "#4ADE80" : "#FBBF24" },
                            ]}
                          >
                            {isOnline ? "Online" : "offline"}
                          </Text>
                        </View>
                      </View>

                      <Text style={styles.roleTag}>{listener.roleTag}</Text>
                    </View>

                    <View style={styles.ratingBox}>
                      <Text style={styles.ratingStar}>★</Text>
                      <Text style={styles.ratingValue}>
                        {Number(listener.rating ?? 0).toFixed(1)}
                      </Text>
                      <Text style={styles.reviewCount}>
                        ({listener.reviewCount ?? 0})
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.bioText}>{listener.bio}</Text>

                  {Array.isArray(listener.specialties) &&
                    listener.specialties.length > 0 && (
                      <View style={styles.tagList}>
                        {listener.specialties.map((tag, idx) => (
                          <View
                            key={`${listener.id}-tag-${idx}`}
                            style={styles.tagChip}
                          >
                            <Text style={styles.tagText}>{tag}</Text>
                          </View>
                        ))}
                      </View>
                    )}

                  <View style={styles.cardFooter}>
                    <Text style={styles.sessionStatText}>
                      {listener.sessionsCompleted ?? 0} sesi selesai
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      );
      break;
    case "chat-history":
      content = (
        <SafeAreaView style={styles.container}>
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={[
              styles.listContent,
              styles.listContentWithFab,
            ]}
            showsVerticalScrollIndicator={false}
          >
            {isLoading ? (
              <View style={styles.emptyCard}>
                <ActivityIndicator
                  size="large"
                  color="#38BDF8"
                  style={{ marginBottom: 16 }}
                />
                <Text style={styles.emptyTitle}>Loading daftar chat...</Text>
                <Text style={styles.emptyDesc}>
                  Sedang loading riwayat chat mu.
                </Text>
              </View>
            ) : chatList.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyTitle}>Belum ada riwayat chat</Text>
                <Text style={styles.emptyDescription}>
                  Mulai ruang obrolan baru untuk bercerita. Sesi yang berjalan
                  maupun selesai akan muncul di sini.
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
                    onPress={() => handleOpenHistoryChat(item)}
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
                        {formatRoomTime(item.createdAt)}
                      </Text>
                    </View>

                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {item.listenerName
                        ? `Chat dengan ${item.listenerName}`
                        : (item.title ?? `Sesi ${index + 1}`)}
                    </Text>

                    <Text style={styles.previewText} numberOfLines={2}>
                      {item.lastMessage ??
                        "Belum ada pesan di ruang obrolan ini."}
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
      break;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.replace("/")}
          activeOpacity={0.75}
          style={styles.backButton}
        >
          <Text style={styles.backText}>Kembali</Text>
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Cari Listener</Text>
          <Text style={styles.headerSubtitle}>
            {onlineCount} listener siap mendengarkan
          </Text>
        </View>

        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.filterRow}>
        <TouchableOpacity
          onPress={() => setPageContent("available-listener")}
          activeOpacity={0.8}
          style={[
            styles.filterChip,
            pageContent === "available-listener" && styles.filterChipActive,
          ]}
        >
          <Text
            style={[
              styles.filterText,
              pageContent === "available-listener" && styles.filterTextActive,
            ]}
          >
            Listener Tersedia
          </Text>
        </TouchableOpacity>

        <View style={{ borderWidth: 1, borderColor: "#F1F5F9" }}></View>

        <TouchableOpacity
          onPress={() => setPageContent("chat-history")}
          activeOpacity={0.8}
          style={[
            styles.filterChip,
            pageContent === "chat-history" && styles.filterChipActive,
          ]}
        >
          <Text
            style={[
              styles.filterText,
              pageContent === "chat-history" && styles.filterTextActive,
            ]}
          >
            Riwayat Chat
          </Text>
        </TouchableOpacity>
      </View>

      {content}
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
  headerSpacer: {
    width: 76,
  },
  filterRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6,
    gap: 10,
  },
  filterChip: {
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 999,
    backgroundColor: "#1E293B",
    borderColor: "#334155",
  },
  filterChipActive: {
    backgroundColor: "rgba(56, 189, 248, 0.14)",
    borderColor: "#38BDF8",
  },
  filterText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#94A3B8",
  },
  filterTextActive: {
    color: "#38BDF8",
  },
  scrollView: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 32,
  },
  listContentWithFab: {
    paddingBottom: 96,
  },
  profileCard: {
    backgroundColor: "#1E293B",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#334155",
  },
  profileCardBusy: {
    backgroundColor: "#172033",
    borderColor: "#273549",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#273549",
    borderWidth: 1,
    borderColor: "#38BDF8",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  avatarText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#38BDF8",
  },
  identityWrap: {
    flex: 1,
    paddingRight: 8,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  listenerName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#F1F5F9",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    gap: 5,
  },
  statusOnlineBg: {
    backgroundColor: "rgba(34, 197, 94, 0.14)",
  },
  statusBusyBg: {
    backgroundColor: "rgba(245, 158, 11, 0.14)",
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "600",
  },
  roleTag: {
    fontSize: 12,
    color: "#94A3B8",
    marginTop: 2,
  },
  ratingBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#273549",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#334155",
    gap: 3,
  },
  ratingStar: {
    fontSize: 13,
    color: "#FBBF24",
  },
  ratingValue: {
    fontSize: 13,
    fontWeight: "700",
    color: "#F1F5F9",
  },
  reviewCount: {
    fontSize: 11,
    color: "#94A3B8",
  },
  bioText: {
    fontSize: 13,
    lineHeight: 20,
    color: "#CBD5E1",
    marginBottom: 12,
  },
  tagList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
  },
  tagChip: {
    backgroundColor: "#273549",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  tagText: {
    fontSize: 12,
    color: "#94A3B8",
    fontWeight: "500",
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#273549",
  },
  sessionStatText: {
    fontSize: 12,
    color: "#64748B",
  },
  chatButton: {
    backgroundColor: "#38BDF8",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  chatButtonDisabled: {
    backgroundColor: "#273549",
  },
  chatButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
  },
  chatButtonTextDisabled: {
    color: "#64748B",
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
});
