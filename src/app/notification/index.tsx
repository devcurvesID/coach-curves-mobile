import ContainerPage from "@/components/ui/container-page";
import {
  getSalesNotificationEvent,
  resolveNotificationDestination,
  SALES_NOTIFICATION_CONFIG,
} from "@/utils/notification-navigation";
import { Ionicons } from "@expo/vector-icons";
import * as Notifications from "expo-notifications";
import { type Href, router, useFocusEffect } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Platform,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from "react-native";

type NotificationFilter = "all" | "unread" | "sales";

const FILTERS: Array<{ value: NotificationFilter; label: string }> = [
  { value: "all", label: "Semua" },
  { value: "unread", label: "Belum Dibaca" },
  { value: "sales", label: "Transaksi" },
];

const formatNotificationDate = (value: number): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Waktu tidak tersedia";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

const getNotificationData = (
  notification: Notifications.Notification,
): Record<string, unknown> =>
  notification.request.content.data as Record<string, unknown>;

const mergeNotification = (
  current: Notifications.Notification[],
  incoming: Notifications.Notification,
): Notifications.Notification[] => [
  incoming,
  ...current.filter(
    (item) => item.request.identifier !== incoming.request.identifier,
  ),
];

export default function NotificationScreen() {
  const [notifications, setNotifications] = React.useState<
    Notifications.Notification[]
  >([]);
  const [readIds, setReadIds] = React.useState<Set<string>>(new Set());
  const [search, setSearch] = React.useState("");
  const [filter, setFilter] = React.useState<NotificationFilter>("all");
  const [isLoading, setIsLoading] = React.useState(true);
  const [isRefreshing, setIsRefreshing] = React.useState(false);

  const loadNotifications = React.useCallback(async (refresh = false) => {
    if (Platform.OS === "web") {
      setNotifications([]);
      setIsLoading(false);
      return;
    }
    refresh ? setIsRefreshing(true) : setIsLoading(true);
    try {
      const presented = await Notifications.getPresentedNotificationsAsync();
      setNotifications(
        [...presented].sort((first, second) => second.date - first.date),
      );
    } catch {
      setNotifications([]);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      void loadNotifications();
    }, [loadNotifications]),
  );

  React.useEffect(() => {
    if (Platform.OS === "web") return;
    const subscription = Notifications.addNotificationReceivedListener(
      (notification) => {
        setNotifications((current) => mergeNotification(current, notification));
      },
    );
    return () => subscription.remove();
  }, []);

  const filteredNotifications = React.useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return notifications.filter((notification) => {
      const id = notification.request.identifier;
      const content = notification.request.content;
      const data = getNotificationData(notification);
      const isSales = Boolean(getSalesNotificationEvent(data));
      const matchesFilter =
        filter === "all" ||
        (filter === "unread" && !readIds.has(id)) ||
        (filter === "sales" && isSales);
      const matchesSearch =
        !keyword ||
        String(content.title ?? "")
          .toLowerCase()
          .includes(keyword) ||
        String(content.body ?? "")
          .toLowerCase()
          .includes(keyword);
      return matchesFilter && matchesSearch;
    });
  }, [filter, notifications, readIds, search]);

  const openNotification = (notification: Notifications.Notification): void => {
    const id = notification.request.identifier;
    const data = getNotificationData(notification);
    setReadIds((current) => new Set(current).add(id));

    const destination = resolveNotificationDestination(data);
    if (destination) {
      router.push({
        pathname: destination.route,
        params: { reportDate: destination.reportDate },
      });
      return;
    }
    const screen = data.screen;
    if (typeof screen === "string" && screen.startsWith("/")) {
      router.push(screen as Href);
    }
  };

  return (
    <ContainerPage
      titleHeader="Notifikasi"
      titleContent="Informasi aktivitas terbaru"
    >
      <View className="flex-1 px-2 pt-4">
        <View className="flex-row items-center rounded-2xl border border-slate-100 bg-white px-4 shadow-sm">
          <Ionicons name="search-outline" size={21} color="#94A3B8" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Cari notifikasi..."
            placeholderTextColor="#94A3B8"
            className="ml-3 h-12 flex-1 text-slate-800"
          />
          {search ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Hapus pencarian"
              onPress={() => setSearch("")}
              className="h-9 w-9 items-center justify-center rounded-full bg-slate-100"
            >
              <Ionicons name="close" size={18} color="#64748B" />
            </Pressable>
          ) : null}
        </View>

        <View className="mb-4 mt-3 flex-row">
          {FILTERS.map((item) => {
            const isActive = filter === item.value;
            return (
              <Pressable
                key={item.value}
                accessibilityRole="button"
                onPress={() => setFilter(item.value)}
                className={`mr-2 rounded-full px-4 py-2 ${
                  isActive ? "bg-purple-700" : "bg-slate-100"
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    isActive ? "text-white" : "text-slate-600"
                  }`}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <FlatList
          data={filteredNotifications}
          keyExtractor={(item) => item.request.identifier}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="pb-32"
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void loadNotifications(true)}
              colors={["#6F3FA0"]}
              tintColor="#6F3FA0"
            />
          }
          renderItem={({ item }) => {
            const id = item.request.identifier;
            const data = getNotificationData(item);
            const event = getSalesNotificationEvent(data);
            const eventConfig = event ? SALES_NOTIFICATION_CONFIG[event] : null;
            const isUnread = !readIds.has(id);
            const canOpen = Boolean(
              eventConfig ||
              (typeof data.screen === "string" && data.screen.startsWith("/")),
            );

            return (
              <Pressable
                accessibilityRole={canOpen ? "button" : undefined}
                accessibilityLabel={`Buka notifikasi ${item.request.content.title ?? "Curves"}`}
                disabled={!canOpen}
                onPress={() => openNotification(item)}
                className={`mb-3 rounded-3xl border p-4 shadow-sm active:bg-purple-50 ${
                  isUnread
                    ? "border-purple-100 bg-purple-50"
                    : "border-slate-100 bg-white"
                }`}
              >
                <View className="flex-row items-start">
                  <View className="h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-white">
                    <Image
                      source={require("../../../assets/images/icon.png")}
                      className="h-12 w-12 rounded-xl"
                      resizeMode="contain"
                    />
                  </View>
                  <View className="ml-3 flex-1">
                    <View className="flex-row items-start">
                      <Text
                        className="flex-1 text-base font-black text-slate-900"
                        numberOfLines={2}
                      >
                        {item.request.content.title ||
                          eventConfig?.title ||
                          "Notifikasi Curves"}
                      </Text>
                      {isUnread ? (
                        <View className="ml-2 mt-1 h-2.5 w-2.5 rounded-full bg-red-500" />
                      ) : null}
                    </View>
                    <Text
                      className="mt-1 text-sm leading-5 text-slate-500"
                      numberOfLines={3}
                    >
                      {item.request.content.body ||
                        eventConfig?.fallbackBody ||
                        "Ada informasi terbaru untuk Anda."}
                    </Text>
                    <View className="mt-3 flex-row items-center">
                      <Ionicons name="time-outline" size={13} color="#94A3B8" />
                      <Text className="ml-1 text-[11px] text-slate-400">
                        {formatNotificationDate(item.date)}
                      </Text>
                      {canOpen ? (
                        <View className="ml-auto flex-row items-center">
                          <Text className="text-[11px] font-bold text-purple-700">
                            Lihat detail
                          </Text>
                          <Ionicons
                            name="chevron-forward"
                            size={14}
                            color="#6F3FA0"
                          />
                        </View>
                      ) : null}
                    </View>
                  </View>
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            isLoading ? (
              <View className="items-center py-20">
                <ActivityIndicator size="large" color="#6F3FA0" />
                <Text className="mt-3 text-sm text-slate-500">
                  Memuat notifikasi...
                </Text>
              </View>
            ) : (
              <View className="items-center rounded-3xl border border-dashed border-purple-200 bg-purple-50 px-6 py-14">
                <View className="h-20 w-20 items-center justify-center rounded-full bg-white">
                  <Ionicons
                    name="notifications-off-outline"
                    size={38}
                    color="#6F3FA0"
                  />
                </View>
                <Text className="mt-5 text-center text-xl font-black text-slate-800">
                  Belum ada notifikasi
                </Text>
                <Text className="mt-2 text-center text-sm leading-6 text-slate-500">
                  Informasi transaksi terbaru akan muncul di halaman ini.
                </Text>
              </View>
            )
          }
        />
      </View>
    </ContainerPage>
  );
}
