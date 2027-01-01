export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/api/v1";

export type Timer = {
  id: string;
  slug: string;
  title: string;
  description: string;
  target_time: string;
  theme: "dark" | "light" | "blue" | "red";
  action_url: string;
  action_label: string;
  is_pro: boolean;
  created_at: string;
};

export type CreatedTimer = Timer & { edit_token: string };

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error || `Permintaan gagal (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export function formattedDate(iso: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "full",
    timeStyle: "short",
  }).format(new Date(iso));
}
