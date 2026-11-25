import Link from "next/link";

type Action = { href: string; label: string };

/** Closing card of every page: one sentence on what to do next and one or two buttons, so no page is a dead end. */
export default function NextStep({ title, text, actions }: { title: string; text: string; actions: Action[] }) {
  return (
    <section className="next-step" aria-label="Langkah berikutnya">
      <div>
        <p className="eyebrow">Langkah berikutnya</p>
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
      <div className="btn-row">
        {actions.map((a, i) => (
          <Link key={a.href} href={a.href} className={`btn${i === 0 ? " btn-primary" : ""}`}>{a.label}</Link>
        ))}
      </div>
    </section>
  );
}
