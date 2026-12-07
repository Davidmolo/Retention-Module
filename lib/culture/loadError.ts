import { text } from "@/src/constants/text";

export function formatCultureLoadError(message: string): {
  title: string;
  detail: string;
  retryable: boolean;
} {
  const m = message.toLowerCase();

  if (
    m.includes("econnreset") ||
    m.includes("connection lost") ||
    m.includes("connection reset") ||
    m.includes("protocol_connection_lost") ||
    m.includes("fetch failed")
  ) {
    return {
      title: text.culture.errorConnectionTitle,
      detail: text.culture.errorConnectionDetail,
      retryable: true,
    };
  }

  if (m.includes("unauthorized") || m.includes("forbidden") || m.includes("401") || m.includes("403")) {
    return {
      title: text.culture.errorAccessTitle,
      detail: text.culture.errorAccessDetail,
      retryable: false,
    };
  }

  if (m.includes("database_url") || m.includes("econnrefused")) {
    return {
      title: text.culture.errorDbTitle,
      detail: text.culture.errorDbDetail,
      retryable: true,
    };
  }

  return {
    title: text.culture.errorGenericTitle,
    detail: message,
    retryable: true,
  };
}