"use client";
import Link from "next/link";
import { type ComponentProps, useEffect, useState } from "react";
import { clearFlow, type FlowStep, loadFlow, loadSkin, saveFlow } from "@/lib/storage";

const STEPS = ["Foto wajah", "2 pertanyaan", "Rutinitas"] as const;

/** Progress strip for the guided start. Renders only while the visitor is inside the flow (sm.flow set). */
export default function FlowBar() {
  const [step, setStep] = useState<FlowStep | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage only readable after mount
    setStep(loadFlow());
  }, []);
  if (!step) return null;
  return (
    <nav className="flowbar" aria-label="Langkah awal">
      <ol>
        {STEPS.map((s, i) => (
          <li key={s} aria-current={step === i + 1 ? "step" : undefined} data-done={step > i + 1 || undefined}>
            <span className="n">{step > i + 1 ? "✓" : i + 1}</span>{s}
          </li>
        ))}
      </ol>
      <button type="button" className="btn" onClick={() => { clearFlow(); setStep(null); }}>Keluar</button>
    </nav>
  );
}

/** A link that begins the guided start (photo, 2 questions, routine). */
export function StartLink(props: Omit<ComponentProps<typeof Link>, "href" | "onClick">) {
  return <Link {...props} href="/foto" onClick={() => saveFlow(1)} />;
}

/** The primary "next" button of the guided start; renders only while the visitor is in the flow.
 *  `from` is the step just finished: after the photo (1) go to the quiz, or straight to the routine when the quiz is already done. */
export function FlowNext({ from, before }: { from: 1 | 2; before?: () => void }) {
  const [step, setStep] = useState<FlowStep | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage only readable after mount
    setStep(loadFlow());
  }, []);
  if (!step) return null;
  const toQuiz = from === 1 && !loadSkin();
  return (
    <div className="btn-row">
      <Link href={toQuiz ? "/kuis" : "/pemula"} className="btn btn-primary" onClick={() => { before?.(); saveFlow(toQuiz ? 2 : 3); }}>
        {toQuiz ? "Lanjut: 2 pertanyaan" : "Lanjut: susun rutinitas"}
      </Link>
    </div>
  );
}
