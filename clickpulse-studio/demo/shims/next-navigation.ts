/** 데모 번들 전용: next/navigation → 해시 라우터 */
import { useSyncExternalStore } from "react";

export function currentPath(): string {
  const h = window.location.hash.replace(/^#/, "");
  return h.startsWith("/") ? h : "/";
}

function subscribe(cb: () => void) {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}

export function usePathname(): string {
  return useSyncExternalStore(subscribe, currentPath, () => "/");
}

export function useRouter() {
  return {
    push: (path: string) => {
      window.location.hash = path;
      window.scrollTo(0, 0);
    },
    refresh: () => window.dispatchEvent(new Event("demo-refresh")),
  };
}

export class NotFound extends Error {}
export function notFound(): never {
  throw new NotFound("not found");
}
