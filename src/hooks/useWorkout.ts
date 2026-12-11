import { useAuth } from "@/context/auth";
import { api } from "@/lib/axios";
import { scheduleLocalNotificationAsync } from "@/services/push-notification";
import { socket } from "@/services/socket";
import {
  getNotificationReportDate,
  isSalesNotificationEvent,
  SALES_NOTIFICATION_CONFIG,
} from "@/utils/notification-navigation";
import type {
  WorkoutByUserParams,
  WorkoutHistoryParams,
  WorkoutHistoryResponse,
  WorkoutRecord,
} from "@/types/workout";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect } from "react";
export const useLastWorkout = () => {
  return useQuery<WorkoutRecord | null>({
    queryKey: ["last-workout"],
    queryFn: async () => {
      const {
        data: { response },
      } = await api.get<{ response?: WorkoutRecord | WorkoutRecord[] | null }>(
        "/user/last-workout",
      );

      if (Array.isArray(response)) return response[0] ?? null;
      return response ?? null;
    },
  });
};

export interface ClubWorkoutHistoryDay {
  workoutDate: string;
  total: number;
}

interface ClubWorkoutHistoryResponse {
  response?: Array<{
    total?: number | string | null;
    workout_date?: string | null;
  }> | null;
}

export const useClubWorkoutHistory = (clubId?: string) =>
  useQuery<ClubWorkoutHistoryDay[]>({
    queryKey: ["workout-history-club", clubId],
    enabled: Boolean(clubId),
    queryFn: async ({ signal }) => {
      const { data } = await api.get<ClubWorkoutHistoryResponse>(
        `/workouts/history-club/${encodeURIComponent(clubId!)}`,
        { signal },
      );
      return (data.response ?? []).flatMap((item): ClubWorkoutHistoryDay[] => {
        if (!item.workout_date) return [];
        const total = Number(item.total);

        return [
          {
            workoutDate: item.workout_date,
            total: Number.isFinite(total) ? total : 0,
          },
        ];
      });
    },
  });

export const useWorkoutHistory = () => {
  return useMutation({
    mutationFn: async ({ year, month }: WorkoutHistoryParams) => {
      const { data } = await api.get<WorkoutHistoryResponse>("/user/workout", {
        params: { year, month },
      });
      return data;
    },
  });
};

export const useWorkoutByUserId = () => {
  return useMutation<{ response: WorkoutRecord[] }, Error, WorkoutByUserParams>(
    {
      mutationFn: async ({ user_id, offset, limit }: WorkoutByUserParams) => {
        const { data } = await api.get(
          `/workouts?user_id=${user_id}&offset=${offset}&limit=${limit}`,
        );
        return data;
      },
    },
  );
};

export const fetchWorkoutHistoryByUserId = async (
  params: string | { user_id: string; year?: number; month?: number },
) => {
  const { user_id, year, month } =
    typeof params === "string" ? { user_id: params } : params;
  const { data } = await api.get("/workouts", {
    params: {
      user_id,
      ...(year !== undefined ? { year } : {}),
      ...(month !== undefined ? { month } : {}),
    },
  });
  return data.response;
};

export const useWorkoutHistoryByUserId = () => {
  return useMutation({
    mutationFn: fetchWorkoutHistoryByUserId,
  });
};

interface WorkoutTodayPage<T = unknown> {
  response: T[];
  total?: number;
  limit?: number;
  offset?: number;
}

export const useMemberWorkoutToday = <T = unknown>(
  clubId: string,
  limit = 10,
) => {
  return useInfiniteQuery({
    queryKey: ["member-workout-today", clubId, limit],
    enabled: Boolean(clubId),
    initialPageParam: 0,
    queryFn: async ({ pageParam, signal }) => {
      const { data } = await api.get<WorkoutTodayPage<T>>(
        `/workouts/today/${clubId}`,
        {
          params: { offset: pageParam, limit },
          signal,
        },
      );

      return {
        ...data,
        response: Array.isArray(data.response) ? data.response : [],
      };
    },
    getNextPageParam: (lastPage, pages) => {
      const loadedCount = pages.reduce(
        (total, page) => total + page.response.length,
        0,
      );

      if (lastPage.response.length === 0) return undefined;
      if (lastPage.total !== undefined) {
        return loadedCount < lastPage.total ? loadedCount : undefined;
      }

      return lastPage.response.length === limit ? loadedCount : undefined;
    },
  });
};

export const useLastWorkoutSocket = () => {
  const queryClient = useQueryClient();
  const { mutate: workoutHistoryFn } = useWorkoutHistory();
  const { user, isLoading, onReloadUserMobile } = useAuth();

  useEffect(() => {
    socket.emit("user-curves", `${user._id}_${user.source_id}`);

    const handler = async () => {
      console.log("workout-updated received:");

      queryClient.invalidateQueries({
        queryKey: ["last-workout"],
      });

      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth();
      await workoutHistoryFn({ year: currentYear, month: currentMonth });
      await onReloadUserMobile();
    };
    socket.on("workout", (data) => {
      handler();
      console.log("notiff workout => ", data);
    });
    return () => {
      socket.off("workout");
    };
  }, [queryClient]);
};

export const useNotificationTest = () => {
  const { user } = useAuth();
  useEffect(() => {
    if (!user) return;
    socket.emit("user-curves", `${user._id}_${user.source_id}`);
    const handleNotification = async (payload: any, eventName: string) => {
      const payloadData =
        payload?.data && typeof payload.data === "object" ? payload.data : {};
      const eventConfig = isSalesNotificationEvent(eventName)
        ? SALES_NOTIFICATION_CONFIG[eventName]
        : null;
      const reportDate = getNotificationReportDate({
        ...(payload && typeof payload === "object" ? payload : {}),
        data: payloadData,
      });

      await scheduleLocalNotificationAsync({
        title: String(
          payload?.title ?? eventConfig?.title ?? "Notifikasi Curves",
        ),
        body: String(
          payload?.body ??
            eventConfig?.fallbackBody ??
            "Ada informasi terbaru untuk Anda.",
        ),
        data: {
          ...payloadData,
          type: eventName,
          ...(eventConfig
            ? {
                screen: eventConfig.route,
                reportDate,
              }
            : {}),
        },
      });

      switch (eventName) {
        case "workout":
          console.log("Workout Notification");
          break;

        case "payment-bill":
          console.log("Payment Bill Notification");
          break;

        case "member-payment":
          console.log("Member Payment Notification");
          break;

        case "weigh-measure":
          console.log("Weigh Measure Notification");
          break;

        case "member-message-notes":
          console.log("Message From Coach");
          break;

        case "sales-konversi-promo":
        case "sales-loker":
        case "sales-renewal":
        case "sales-konversi-regular":
          console.log(`Sales Notification: ${eventName}`);
          break;

        default:
          console.log(`Unknown Notification: ${eventName}`);
      }
    };

    const events = [
      "member-message-notes",
      "notification",
      "workout",
      "payment-bill",
      "member-payment",
      "weigh-measure",
      "sales-konversi-promo",
      "sales-loker",
      "sales-renewal",
      "sales-konversi-regular",
    ];

    const listeners = events.map((eventName) => {
      const listener = (payload: any) => {
        void handleNotification(payload, eventName).catch(() => {
          // Event socket tetap diproses meskipun notifikasi lokal tidak tersedia.
        });
      };

      socket.on(eventName, listener);

      return { eventName, listener };
    });

    return () => {
      listeners.forEach(({ eventName, listener }) => {
        socket.off(eventName, listener);
      });
    };
  }, [user]);
};
