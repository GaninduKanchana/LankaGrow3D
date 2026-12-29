import { useEffect, useSyncExternalStore } from "react";
import type { Language } from "@/lib/i18n";

const KEY = "lankagrow_lang";
const listeners = new Set<() => void>();
let current: Language | null = null;

function read(): Language {
  if (current) return current;
  try {
    const saved = window.localStorage.getItem(KEY);
    if (saved === "si" || saved === "ta" || saved === "en") return (current = saved);
  } catch {
    // storage unavailable
  }
  return "en";
}

function setLang(next: Language) {
  current = next;
  try {
    window.localStorage.setItem(KEY, next);
  } catch {
    // keep the in-memory choice
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export function useLang() {
  const lang = useSyncExternalStore(subscribe, read, (): Language => "en");
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return [lang, setLang] as const;
}
