import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatDate, inr, num, titleCase } from "../api.js";
import { Badge, ErrorNote, PageHeader, Progress, Spinner, StatCard } from "../ui.jsx";

function RevenueChart({ points }) {
  if (!points?.length) return null;
  const width = 640;
  const height = 210;
  const pad = { top: 18, right: 18, bottom: 30, left: 18 };
  const max = Math.max(...points.map((point) => point.revenue), 1);
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const step = points.length > 1 ? innerW / (points.length - 1) : innerW;

  const coords = points.map((point, index) => [
    pad.left + index * step,
    pad.top + (1 - point.revenue / max) * innerH,
  ]);

  const line = coords.map(([x, y], index) => `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${coords.at(-1)[0].toFixed(1)},${(height - pad.bottom).toFixed(1)} L${coords[0][0].toFixed(1)},${(height - pad.bottom).toFixed(1)} Z`;

  return (
    <svg className="chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Revenue over the last six months">
      <defs>
        <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2f7d5c" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#2f7d5c" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 0.5, 1].map((fraction) => {
        const y = pad.top + fraction * innerH;
        return (
          <line
            key={fraction}
            x1={pad.left}
            x2={width - pad.right}
            y1={y}
            y2={y}
            stroke="#dde2da"
            strokeDasharray={fraction === 1 ? "0" : "3 5"}
          />
        );
      })}
      <path d={area} fill="url(#revenueFill)" />
      <path d={line} fill="none" stroke="#1f6b4d" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {coords.map(([x, y], index) => (
        <g key={points[index].label}>
          <circle cx={x} cy={y} r="3.5" fill="#f7f8f3" stroke="#1f6b4d" strokeWidth="2" />
          <text
            x={x}
            y={height - 10}
            textAnchor="middle"
            fontSize="11"
            fill="#6b776f"
            fontFamily="IBM Plex Mono, monospace"
          >
            {points[index].label}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get("/admin/analytics")
      .then((result) => {
        if (active) setData(result);
      })
      .catch((problem) => {
        if (active) setError(problem);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <Spinner label="Loading analytics" />;
  if (error) return <ErrorNote error={error} />;
  if (!data) return null;

  const { kpis, revenueTrend, orderStatus, campaignStatus, topProducts, recentOrders, communityDemand } = data;
  const maxOrderStatus = Math.max(...orderStatus.map((entry) => entry.count), 1);

  return (
    <div className="page">
      <PageHeader
        eyebrow="Today"
        title="The community pulse."
        description="Demand, money and deliveries across every PIN code you manage."
        actions={
          <>
            <Link className="btn btn-ghost" to="/orders">
              View orders
            </Link>
            <Link className="btn btn-primary" to="/campaigns">
              Manage campaigns
            </Link>
          </>
        }
      />

      <section className="stat-grid">
        <StatCard label="Revenue collected" value={inr(kpis.revenue)} hint={`${inr(kpis.revenueThisMonth)} this month`} tone="dark" />
        <StatCard label="Active campaigns" value={num(kpis.activeCampaigns)} hint={`${kpis.pendingQuotations} quotation(s) to review`} />
        <StatCard label="Residents" value={num(kpis.residents)} hint={`${kpis.communities} communities by PIN`} />
        <StatCard label="Orders" value={num(kpis.totalOrders)} hint={`${kpis.pendingPayments} awaiting payment`} />
      </section>

      <section className="dash-grid">
        <article className="panel panel-wide">
          <header className="panel-head">
            <div>
              <p className="eyebrow">Revenue</p>
              <h3>Collected over six months</h3>
            </div>
            <span className="panel-meta">{inr(kpis.revenue)} total</span>
          </header>
          <RevenueChart points={revenueTrend} />
        </article>

        <article className="panel">
          <header className="panel-head">
            <div>
              <p className="eyebrow">Fulfilment</p>
              <h3>Orders by status</h3>
            </div>
          </header>
          <ul className="bar-list">
            {orderStatus.length === 0 ? <li className="muted">No orders yet.</li> : null}
            {orderStatus.map((entry) => (
              <li key={entry.status}>
                <span className="bar-label">{titleCase(entry.status)}</span>
                <span className="bar-track">
                  <span className="bar-fill" style={{ width: `${(entry.count / maxOrderStatus) * 100}%` }} />
                </span>
                <span className="bar-count">{entry.count}</span>
              </li>
            ))}
          </ul>
          <div className="chip-row">
            {campaignStatus.map((entry) => (
              <span key={entry.status} className="chip">
                {titleCase(entry.status)} <strong>{entry.count}</strong>
              </span>
            ))}
          </div>
        </article>

        <article className="panel">
          <header className="panel-head">
            <div>
              <p className="eyebrow">Demand</p>
              <h3>Pooled quantity by community</h3>
            </div>
          </header>
          {communityDemand.length === 0 ? (
            <p className="muted">No open campaigns.</p>
          ) : (
            <ul className="demand-list">
              {communityDemand.map((entry) => (
                <li key={entry.communityId}>
                  <div className="demand-top">
                    <strong>{entry.communityName}</strong>
                    <span>
                      {entry.quantity} / {entry.target}
                    </span>
                  </div>
                  <Progress value={entry.target ? entry.quantity / entry.target : 0} />
                  <p className="demand-meta">{entry.campaigns} active campaign(s)</p>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="panel">
          <header className="panel-head">
            <div>
              <p className="eyebrow">Bestsellers</p>
              <h3>Top products by units</h3>
            </div>
          </header>
          <ol className="rank-list">
            {topProducts.length === 0 ? <li className="muted">No sales yet.</li> : null}
            {topProducts.map((entry, index) => (
              <li key={entry.name}>
                <span className="rank-index">{String(index + 1).padStart(2, "0")}</span>
                <span className="rank-name">{entry.name}</span>
                <span className="rank-value">{entry.quantity}</span>
              </li>
            ))}
          </ol>
        </article>
      </section>

      <section className="panel">
        <header className="panel-head">
          <div>
            <p className="eyebrow">Latest</p>
            <h3>Recent orders</h3>
          </div>
          <Link className="btn btn-ghost btn-sm" to="/orders">
            All orders
          </Link>
        </header>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Resident</th>
                <th>Community</th>
                <th>Placed</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.map((order) => (
                <tr key={order.id}>
                  <td className="mono">{order.code}</td>
                  <td>{order.user?.name}</td>
                  <td>{order.community?.name || "—"}</td>
                  <td>{formatDate(order.placedAt)}</td>
                  <td className="mono">{inr(order.totalAmount)}</td>
                  <td>
                    <Badge value={order.paymentStatus} />
                  </td>
                  <td>
                    <Badge value={order.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
