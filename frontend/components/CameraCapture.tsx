"use client";
import { useEffect, useRef, useState } from "react";

type Props = { facing: "user" | "environment"; onCapture: (img: Blob) => void; disabled?: boolean; autoOpen?: boolean };

// Live camera with a guide frame, plus "upload photo" fallback. Frames stay on the device.
// The label guide covers the middle band; only that band is captured so OCR sees less background.
const LABEL_BAND = { top: 0.25, side: 0.06 };

export default function CameraCapture({ facing, onCapture, disabled, autoOpen }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [err, setErr] = useState("");
  const [hasCam, setHasCam] = useState(false);
  const auto = useRef(false);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- navigator only exists after mount
  useEffect(() => setHasCam(!!navigator.mediaDevices?.getUserMedia), []);
  useEffect(() => {
    if (stream && video.current) {
      video.current.srcObject = stream;
      void video.current.play();
    }
    return () => stream?.getTracks().forEach((t) => t.stop()); // release the camera on close/unmount
  }, [stream]);

  async function open() {
    setErr("");
    try {
      setStream(await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }));
    } catch {
      setErr("Kamera tidak bisa dibuka (izin ditolak atau tidak ada kamera). Pakai unggah foto.");
    }
  }

  useEffect(() => {
    if (autoOpen && hasCam && !auto.current) {
      auto.current = true; // open once when arriving from the Scan page
      void open();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- open() only reads props that cannot change here
  }, [autoOpen, hasCam]);

  function snap() {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const [w, h] = [v.videoWidth, v.videoHeight];
    const crop = facing === "environment" ? { x: w * LABEL_BAND.side, y: h * LABEL_BAND.top, w: w * (1 - 2 * LABEL_BAND.side), h: h * (1 - 2 * LABEL_BAND.top) } : { x: 0, y: 0, w, h };
    const c = document.createElement("canvas");
    c.width = crop.w;
    c.height = crop.h;
    c.getContext("2d")!.drawImage(v, crop.x, crop.y, crop.w, crop.h, 0, 0, crop.w, crop.h);
    c.toBlob((b) => {
      if (!b) return;
      setStream(null);
      onCapture(b);
    }, "image/jpeg", 0.92);
  }

  return (
    <div>
      {stream ? (
        <>
          <div className="cam">
            <video ref={video} playsInline muted style={facing === "user" ? { transform: "scaleX(-1)" } : undefined} />
            <div className={`guide ${facing === "user" ? "oval" : "rect"}`} aria-hidden />
          </div>
          <p className="muted" style={{ marginTop: "0.5rem" }}>
            {facing === "user" ? "Posisikan wajah di dalam oval, cahaya terang dan merata." : "Arahkan daftar bahan ke dalam kotak, dekat dan tegak lurus."}
          </p>
          <div className="btn-row" style={{ marginTop: "0.5rem" }}>
            <button type="button" className="btn btn-primary" onClick={snap}>Ambil foto</button>
            <button type="button" className="btn" onClick={() => setStream(null)}>Tutup kamera</button>
          </div>
        </>
      ) : (
        <div className="btn-row">
          {hasCam && <button type="button" className="btn btn-primary" disabled={disabled} onClick={open}>Buka kamera</button>}
          <button type="button" className="btn" disabled={disabled} onClick={() => file.current?.click()}>Unggah foto</button>
        </div>
      )}
      <input
        ref={file}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onCapture(f);
          e.target.value = "";
        }}
      />
      {err && <p className="muted" role="alert">{err}</p>}
    </div>
  );
}
