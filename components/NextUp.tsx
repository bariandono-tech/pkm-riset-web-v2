import Link from "next/link";

interface NextUpProps {
  label: string;
  title: string;
  meta: string;
  href: string;
  cta: string;
}

export default function NextUp({ label, title, meta, href, cta }: NextUpProps) {
  return (
    <section className="next-up">
      <div className="wrap">
        <div className="next-up-grid">
          <div>
            <div className="next-up-label">{label}</div>
            <h3 className="next-up-title">{title}</h3>
            <div className="next-up-meta">{meta}</div>
          </div>
          <Link href={href} className="next-up-cta">
            {cta}
          </Link>
        </div>
      </div>
    </section>
  );
}
