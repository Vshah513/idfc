import type { ReactNode } from "react";

export interface Clause { id: string; title: string; body: ReactNode }

export function Legal({ title, intro, clauses }: { title: string; intro: string; clauses: Clause[] }) {
  return (
    <article className="legal wrap">
      <header><h1 className="h1">{title}</h1><p className="lead">{intro}</p><p className="fine">Last updated: 28 December 2026</p></header>
      <div className="legal-body">
        <nav aria-label="On this page"><ul>{clauses.map((c) => <li key={c.id}><a href={`#${c.id}`}>{c.title}</a></li>)}</ul></nav>
        <div>{clauses.map((c) => <section key={c.id} id={c.id}><h2 className="h3">{c.title}</h2>{c.body}</section>)}</div>
      </div>
    </article>
  );
}
