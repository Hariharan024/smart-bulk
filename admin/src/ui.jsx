import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { titleCase } from "./api.js";

/* ------------------------------------------------------------------ */
/* Toasts                                                              */
/* ------------------------------------------------------------------ */

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);

  const notify = useCallback((message, tone = "success") => {
    const id = `${Date.now()}-${Math.random()}`;
    setItems((current) => [...current, { id, message, tone }]);
    setTimeout(() => {
      setItems((current) => current.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="toasts" aria-live="polite">
        {items.map((item) => (
          <div key={item.id} className="toast" data-tone={item.tone}>
            <span className="toast-mark" aria-hidden="true" />
            {item.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside ToastProvider");
  return context;
}

/* ------------------------------------------------------------------ */
/* Modal                                                               */
/* ------------------------------------------------------------------ */

export function Modal({ title, subtitle, onClose, children, footer, wide = false }) {
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={`modal ${wide ? "modal-wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="modal-head">
          <div>
            <h2>{title}</h2>
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close dialog">
            ✕
          </button>
        </header>
        <div className="modal-body">{children}</div>
        {footer ? <footer className="modal-foot">{footer}</footer> : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Small primitives                                                    */
/* ------------------------------------------------------------------ */

const BADGE_TONES = {
  OPEN: "green",
  QUORUM_REACHED: "amber",
  ORDERED: "blue",
  CLOSED: "gray",
  CANCELLED: "red",
  DRAFT: "gray",
  PENDING: "gray",
  CONFIRMED: "blue",
  PREPARING: "amber",
  READY_FOR_DELIVERY: "blue",
  OUT_FOR_DELIVERY: "blue",
  DELIVERED: "green",
  PAID: "green",
  UNPAID: "amber",
  REFUNDED: "gray",
  ASSIGNED: "amber",
  FAILED: "red",
  SUBMITTED: "gray",
  NEW: "blue",
  CONTACTED: "amber",
  SCHEDULED: "violet",
  SELECTED: "green",
  REJECTED: "red",
  INDIVIDUAL: "neutral",
  BULK: "violet",
};

export function Badge({ value, children }) {
  if (!value && !children) return null;
  return (
    <span className="badge" data-tone={BADGE_TONES[value] || "neutral"}>
      {children || titleCase(value)}
    </span>
  );
}

export function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="page-head">
      <div>
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h2>{title}</h2>
        {description ? <p className="page-sub">{description}</p> : null}
      </div>
      {actions ? <div className="page-actions">{actions}</div> : null}
    </div>
  );
}

export function StatCard({ label, value, hint, tone = "default" }) {
  return (
    <div className="stat" data-tone={tone}>
      <p className="stat-label">{label}</p>
      <p className="stat-value">{value}</p>
      {hint ? <p className="stat-hint">{hint}</p> : null}
    </div>
  );
}

export function Progress({ value = 0, tone }) {
  const percent = Math.min(100, Math.round(value * 100));
  return (
    <div className="progress" data-tone={tone || (percent >= 100 ? "green" : percent >= 60 ? "amber" : "gray")}>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>
      <span className="progress-label">{percent}%</span>
    </div>
  );
}

export function Spinner({ label = "Loading" }) {
  return (
    <div className="spinner-wrap">
      <span className="spinner" aria-hidden="true" />
      <span>{label}…</span>
    </div>
  );
}

export function Empty({ title = "Nothing here yet", children }) {
  return (
    <div className="empty">
      <p className="empty-title">{title}</p>
      {children ? <div className="empty-body">{children}</div> : null}
    </div>
  );
}

export function ErrorNote({ error }) {
  if (!error) return null;
  return (
    <div className="error-note" role="alert">
      <strong>Something went wrong.</strong> {error.message || String(error)}
      {Array.isArray(error.details) ? (
        <ul>
          {error.details.map((detail) => (
            <li key={`${detail.path}-${detail.message}`}>
              {detail.path ? `${detail.path}: ` : ""}
              {detail.message}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function Field({ label, hint, children }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  );
}
