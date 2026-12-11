"use client";

import { useId, type ReactNode } from "react";

/** Reusable solid settings section for 06; field controls remain native primitives. */
export function PreferenceSection({
  title,
  description,
  children,
  status,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  status?: string;
}) {
  const id = useId();
  return (
    <section className="fz-preference-section" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {description ? <p className="fz-muted">{description}</p> : null}
      <div className="fz-stack">{children}</div>
      {status ? <p role="status">{status}</p> : null}
    </section>
  );
}
