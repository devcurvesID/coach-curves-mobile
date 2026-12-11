export type SalesNotificationEvent =
  | "sales-konversi-promo"
  | "sales-loker"
  | "sales-renewal"
  | "sales-konversi-regular";

export type SalesNotificationRoute =
  | "/user/daily-report-promo-conversion"
  | "/user/daily-report-locker"
  | "/user/daily-report-renewal"
  | "/user/daily-report-regular-conversion";

export interface NotificationDestination {
  event: SalesNotificationEvent;
  route: SalesNotificationRoute;
  reportDate: string;
}

interface NotificationEventConfig {
  route: SalesNotificationRoute;
  title: string;
  fallbackBody: string;
}

export const SALES_NOTIFICATION_CONFIG: Record<
  SalesNotificationEvent,
  NotificationEventConfig
> = {
  "sales-konversi-promo": {
    route: "/user/daily-report-promo-conversion",
    title: "Konversi Promo Baru",
    fallbackBody: "Ada aktivitas konversi promo terbaru.",
  },
  "sales-loker": {
    route: "/user/daily-report-locker",
    title: "Pembayaran Loker Baru",
    fallbackBody: "Ada transaksi pembayaran loker terbaru.",
  },
  "sales-renewal": {
    route: "/user/daily-report-renewal",
    title: "Renewal Baru",
    fallbackBody: "Ada aktivitas renewal member terbaru.",
  },
  "sales-konversi-regular": {
    route: "/user/daily-report-regular-conversion",
    title: "Konversi Regular Baru",
    fallbackBody: "Ada aktivitas konversi regular terbaru.",
  },
};

const formatApiDate = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const normalizeDate = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const match = value.match(/^\d{4}-\d{2}-\d{2}/);
  return match?.[0] ?? null;
};

export const isSalesNotificationEvent = (
  value: unknown,
): value is SalesNotificationEvent =>
  typeof value === "string" && value in SALES_NOTIFICATION_CONFIG;

export const getSalesNotificationEvent = (
  data: Record<string, unknown>,
): SalesNotificationEvent | null => {
  const values = [data.type, data.event, data.eventName];
  return values.find(isSalesNotificationEvent) ?? null;
};

export const getNotificationReportDate = (
  data: Record<string, unknown>,
): string => {
  const nestedData =
    data.data && typeof data.data === "object"
      ? (data.data as Record<string, unknown>)
      : {};
  const candidates = [
    data.reportDate,
    data.report_date,
    data.payment_date,
    data.created_at,
    nestedData.reportDate,
    nestedData.report_date,
    nestedData.payment_date,
    nestedData.created_at,
  ];

  for (const value of candidates) {
    const date = normalizeDate(value);
    if (date) return date;
  }

  return formatApiDate(new Date());
};

export const resolveNotificationDestination = (
  data: Record<string, unknown>,
): NotificationDestination | null => {
  const event = getSalesNotificationEvent(data);
  if (!event) return null;

  return {
    event,
    route: SALES_NOTIFICATION_CONFIG[event].route,
    reportDate: getNotificationReportDate(data),
  };
};
