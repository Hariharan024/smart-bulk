import { useCallback, useEffect, useState } from "react";
import { api, formatDate, formatDateTime, inr, titleCase } from "../api.js";
import { Badge, ErrorNote, Field, Modal, PageHeader, Spinner, useToast } from "../ui.jsx";

const STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "READY_FOR_DELIVERY",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
];

const PAYMENTS = ["UNPAID", "PAID", "REFUNDED"];

const NEW_ORDER_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Orders placed within the last 24 hours; missing or invalid timestamps are never "new". */
function isRecentOrder(placedAt) {
  const created = new Date(placedAt).getTime();
  if (!Number.isFinite(created)) return false;
  const age = Date.now() - created;
  return age >= 0 && age < NEW_ORDER_WINDOW_MS;
}

export default function Orders() {
  const notify = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ status: "", paymentStatus: "" });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (status) params.set("status", status);
      if (type) params.set("type", type);
      if (search.trim()) params.set("search", search.trim());
      const data = await api.get(`/admin/orders?${params.toString()}`);
      setRows(data.orders);
    } catch (problem) {
      setError(problem);
    } finally {
      setLoading(false);
    }
  }, [status, type, search]);

  useEffect(() => {
    const timer = setTimeout(load, search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, search]);

  function openOrder(order) {
    setSelected(order);
    setForm({ status: order.status, paymentStatus: order.paymentStatus });
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await api.patch(`/admin/orders/${selected.id}`, form);
      notify("Order updated.");
      setSelected(null);
      await load();
    } catch (problem) {
      notify(problem.message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Commerce"
        title="Orders"
        description="Individual checkouts and bulk orders generated from winning quotations."
      />

      <div className="toolbar">
        <label className="inline-field">
          <span>Status</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">All statuses</option>
            {STATUSES.map((entry) => (
              <option key={entry} value={entry}>
                {titleCase(entry)}
              </option>
            ))}
          </select>
        </label>
        <label className="inline-field">
          <span>Type</span>
          <select value={type} onChange={(event) => setType(event.target.value)}>
            <option value="">All types</option>
            <option value="INDIVIDUAL">Individual</option>
            <option value="BULK">Bulk</option>
          </select>
        </label>
        <label className="inline-field grow">
          <span>Search</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Order code or resident" />
        </label>
        <span className="toolbar-count">{rows.length} order(s)</span>
      </div>

      {error ? <ErrorNote error={error} /> : null}
      {loading ? (
        <Spinner label="Loading orders" />
      ) : (
        <section className="panel">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Resident</th>
                  <th>Community</th>
                  <th>Type</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Placed</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="muted">
                      No orders match these filters.
                    </td>
                  </tr>
                ) : null}
                {rows.map((order) => {
                  const isNew = isRecentOrder(order.placedAt);
                  return (
                    <tr key={order.id} className={isNew ? "row-new" : undefined}>
                      <td className="mono">
                        {order.code}
                        {isNew ? (
                          <span className="badge new-order-tag" data-tone="green">
                            New
                          </span>
                        ) : null}
                      </td>
                      <td>
                        <strong>{order.user?.name}</strong>
                        <span className="sub">{order.user?.email}</span>
                      </td>
                      <td>{order.community?.name || "—"}</td>
                      <td>
                        <Badge value={order.type} />
                      </td>
                      <td className="mono">{order.items.length}</td>
                      <td className="mono">{inr(order.totalAmount)}</td>
                      <td>
                        <Badge value={order.paymentStatus} />
                      </td>
                      <td>
                        <Badge value={order.status} />
                      </td>
                      <td>{formatDate(order.placedAt)}</td>
                      <td>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => openOrder(order)}>
                          Manage
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {selected ? (
        <Modal
          title={`Order ${selected.code}`}
          subtitle={`Placed ${formatDateTime(selected.placedAt)}`}
          onClose={() => setSelected(null)}
          wide
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setSelected(null)}>
                Close
              </button>
              <button type="submit" form="order-form" className="btn btn-primary" disabled={busy}>
                {busy ? "Saving…" : "Update order"}
              </button>
            </>
          }
        >
          <div className="detail-grid">
            <div>
              <p className="eyebrow">Resident</p>
              <p>
                <strong>{selected.user?.name}</strong>
                <br />
                {selected.user?.email}
                <br />
                {selected.user?.phone || "No phone"}
              </p>
            </div>
            <div>
              <p className="eyebrow">Delivery address</p>
              <p>{selected.deliveryAddress}</p>
            </div>
            <div>
              <p className="eyebrow">Payment</p>
              <p>
                <Badge value={selected.paymentStatus} /> {selected.payment?.reference || "No receipt"}
                <br />
                <span className="muted">
                  {selected.paymentMethod ? titleCase(selected.paymentMethod) : "Not chosen"}
                </span>
              </p>
            </div>
            <div>
              <p className="eyebrow">Campaign</p>
              <p>{selected.campaign ? selected.campaign.title : "Individual purchase"}</p>
            </div>
          </div>

          <div className="table-wrap">
            <table className="table table-compact">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Unit</th>
                  <th>Qty</th>
                  <th>Unit price</th>
                  <th>Line total</th>
                </tr>
              </thead>
              <tbody>
                {selected.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.name}</td>
                    <td>{item.unit}</td>
                    <td className="mono">{item.quantity}</td>
                    <td className="mono">{inr(item.unitPrice)}</td>
                    <td className="mono">{inr(item.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={4}>
                    <strong>Total</strong>
                  </td>
                  <td className="mono">
                    <strong>{inr(selected.totalAmount)}</strong>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <form id="order-form" className="form form-inline" onSubmit={save}>
            <Field label="Order status">
              <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                {STATUSES.map((entry) => (
                  <option key={entry} value={entry}>
                    {titleCase(entry)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Payment status">
              <select
                value={form.paymentStatus}
                onChange={(event) => setForm({ ...form, paymentStatus: event.target.value })}
              >
                {PAYMENTS.map((entry) => (
                  <option key={entry} value={entry}>
                    {titleCase(entry)}
                  </option>
                ))}
              </select>
            </Field>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
