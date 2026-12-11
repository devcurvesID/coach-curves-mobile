import { AuthProvider } from "@/context/auth";
import {
  configureNotificationHandler,
  registerForPushNotificationsAsync,
} from "@/services/push-notification";
import { useNotificationTest } from "@/hooks/useWorkout";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
import { Stack, useRouter, type Href } from "expo-router";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { resolveNotificationDestination } from "@/utils/notification-navigation";
import "../global.css";
import "../i18next/i18next";

configureNotificationHandler();
const queryClient = new QueryClient();

export default function RootLayout() {
  useEffect(() => {
    void registerForPushNotificationsAsync().catch(() => {
      // Push token dapat dicoba kembali saat aplikasi dibuka berikutnya.
    });
  }, []);
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <NotificationSocketHandler />
        <GestureHandlerRootView style={{ flex: 1 }}>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: "transparent" },
            }}
          />
          <NotificationHandler />
        </GestureHandlerRootView>
      </AuthProvider>
    </QueryClientProvider>
  );
}

function NotificationSocketHandler() {
  useNotificationTest();
  return null;
}

function NotificationHandler() {
  const router = useRouter();

  useEffect(() => {
    const openNotification = (
      response: Notifications.NotificationResponse,
    ): void => {
      const data = response.notification.request.content.data as Record<
        string,
        unknown
      >;
      const destination = resolveNotificationDestination(data);
      if (destination) {
        router.push({
          pathname: destination.route,
          params: { reportDate: destination.reportDate },
        });
        return;
      }

      const targetScreen = data?.screen;
      if (typeof targetScreen === "string" && targetScreen.startsWith("/")) {
        router.push(targetScreen as Href);
      }
    };

    void Notifications.getLastNotificationResponseAsync()
      .then(async (response) => {
        if (!response) return;
        openNotification(response);
        await Notifications.clearLastNotificationResponseAsync();
      })
      .catch(() => {
        // Aplikasi tetap dapat digunakan jika respons notifikasi tidak tersedia.
      });

    const subscription =
      Notifications.addNotificationResponseReceivedListener(openNotification);

    return () => subscription.remove();
  }, [router]);

  return null;
}
