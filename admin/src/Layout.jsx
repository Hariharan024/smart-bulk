import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "./auth.jsx";

const NAV = [
  { to: "/", label: "Overview", end: true },
  { to: "/communities", label: "Communities" },
  { to: "/residents", label: "Residents" },
  { to: "/products", label: "Products" },
  { to: "/campaigns", label: "Bulk campaigns" },
  { to: "/suppliers", label: "Suppliers" },
  { to: "/orders", label: "Orders" },
  { to: "/deliveries", label: "Deliveries" },
  { to: "/service-enquiries", label: "Service enquiries" },
];

const TITLES = {
  "/": "Overview",
  "/communities": "Communities",
  "/residents": "Residents",
  "/products": "Products",
  "/campaigns": "Bulk campaigns",
  "/suppliers": "Suppliers",
  "/orders": "Orders",
  "/deliveries": "Deliveries",
  "/service-enquiries": "Service enquiries",
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const title = location.pathname.startsWith("/campaigns/")
    ? "Campaign detail"
    : TITLES[location.pathname] || "Overview";

  function signOut() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? "is-open" : ""}`}>
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            SB
          </span>
          <div>
            <p className="brand-name">Smart Bulk</p>
            <p className="brand-sub">Admin console</p>
          </div>
        </div>

        <nav className="side-nav" aria-label="Admin sections">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `side-link ${isActive ? "is-active" : ""}`}
            >
              <span className="side-dot" aria-hidden="true" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="side-foot">
          <p>Community-based bulk purchasing</p>
          <p className="side-foot-meta">Chennai · academic prototype</p>
        </div>
      </aside>

      {open ? (
        <button className="scrim" type="button" aria-label="Close menu" onClick={() => setOpen(false)} />
      ) : null}

      <div className="main">
        <header className="topbar">
          <button
            type="button"
            className="icon-btn menu-btn"
            onClick={() => setOpen((value) => !value)}
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            ☰
          </button>
          <div className="topbar-title">
            <p className="eyebrow">Smart Bulk / Admin</p>
            <h1>{title}</h1>
          </div>
          <div className="topbar-user">
            <span className="avatar" aria-hidden="true">
              {(user?.name || "A")
                .split(" ")
                .map((part) => part[0])
                .slice(0, 2)
                .join("")}
            </span>
            <span className="topbar-user-text">
              <strong>{user?.name}</strong>
              <small>Administrator</small>
            </span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={signOut}>
              Sign out
            </button>
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
