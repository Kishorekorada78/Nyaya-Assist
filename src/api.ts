import { useState, useEffect } from "react";
window.addEventListener("storage", (event) => {
  if (event.key === "sessionChange") location.reload();
});
export type Account = { id?: number; role?: "citizen" | "volunteer" | "admin" };
export type Turn = { role: "assistant" | "user"; content: string; route?: string; language?: string };
export type Chat = { id: string; title: string };
export async function api<T>(
  path: string,
  body?: unknown,
  method = body === undefined ? "GET" : "POST",
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch("/api/" + path, {
    method, signal,
    headers: { "X-Nyaya": "1", "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data)
    throw Error(data?.error || "Service unavailable. Check the backend.");
  return data;
}
export function useAccount() {
  const [account, set] = useState<Account>({});
  useEffect(() => {
    let active = true;
    api<Account>("me")
      .then((a) => {
        if (active) set(a);
      })
      .catch(async (e) => {
        if (e.message.startsWith("Session expired"))
          await api("logout", {}).catch(() => {});
      });
    return () => {
      active = false;
    };
  }, []);
  return account;
}
