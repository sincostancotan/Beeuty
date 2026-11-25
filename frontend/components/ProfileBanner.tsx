"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { hasConsent } from "@/lib/storage";

/** Shown on pages that work without a profile but give better answers with one. */
export default function ProfileBanner() {
  const [missing, setMissing] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage only readable after mount
  useEffect(() => setMissing(!hasConsent()), []);
  if (!missing) return null;
  return (
    <div className="banner" role="note">
      <span>Isi profil dulu supaya alergi dan kondisimu ikut diperiksa.</span>
      <Link href="/profil" className="btn">Isi profil</Link>
    </div>
  );
}
