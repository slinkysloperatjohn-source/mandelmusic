import { motion } from "framer-motion";
import type { PropsWithChildren, ReactNode } from "react";

interface PanelProps extends PropsWithChildren {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
}

export function Panel({ title, subtitle, action, className, children }: PanelProps) {
  return (
    <motion.section
      className={`panel ${className ?? ""}`.trim()}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      <header className="panel__header">
        <div>
          <p className="panel__eyebrow">{title}</p>
          {subtitle ? <h2 className="panel__title">{subtitle}</h2> : null}
        </div>
        {action ? <div className="panel__action">{action}</div> : null}
      </header>
      {children}
    </motion.section>
  );
}
