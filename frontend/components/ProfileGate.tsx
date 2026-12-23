"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { isProfileSaved } from "@/lib/storage";

/** Renders children only once the health profile is saved; otherwise sends the visitor to /profil and back here afterwards. */
export default function ProfileGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ok, setOk] = useState(false);
  useEffect(() => {
    if (isProfileSaved()) setOk(true); // eslint-disable-line react-hooks/set-state-in-effect -- localStorage only readable after mount
    else router.replace(`/profil/?next=${encodeURIComponent(location.pathname + location.search)}`);
  }, [router]);
  return ok ? children : null;
}

/** The ?next= target from ProfileGate, only if it is a same-site path. */
export function nextPath(): string | null {
  const n = new URLSearchParams(location.search).get("next");
  return n && n.startsWith("/") && !n.startsWith("//") ? n : null;
}
