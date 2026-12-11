import { useCallback, useEffect, useState } from "react";
import { api, formatDateTime, inr, titleCase } from "../api.js";
import { Badge, ErrorNote, Field, Modal, PageHeader, Spinner, useToast } from "../ui.jsx";

const STATUSES = ["PENDING", "ASSIGNED", "OUT_FOR_DELIVERY", "DELIVERED", "FAILED"];

export default function Deliveries() {
  const notify = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ status: "", agentName: "", trackingNote: "" });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (status) params.set("status", status);
      const data = await api.get(`/admin/deliveries?${params.toString()}`);
      setRows(data.deliveries);
    } catch (problem) {
      setError(problem);
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  function openDelivery(delivery) {
    setSelected(delivery);
    setForm({
      status: delivery.status,
      agentName: delivery.agentName || "",
      trackingNote: delivery.trackingNote || "",
    });
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await api.patch(`/admin/deliveries/${selected.id}`, {
        status: form.status,
        agentName: form.agentName || null,
        trackingNote: form.trackingNote || null,
      });
      notify("Delivery updated.");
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
        eyebrow="Last mile"
        title="Deliveries"
        description="Every order gets a delivery record. Moving it here also moves the order status."
      />

      <div className="toolbar">
        <label className="inline-field">
          <span>Status</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">All deliveries</option>
            {STATUSES.map((entry) => (
              <option key={entry} value={entry}>
                {titleCase(entry)}
              </option>
            ))}
          </select>
        </label>
        <span className="toolbar-count">{rows.length} delivery record(s)</span>
      </div>

      {error ? <ErrorNote error={error} /> : null}
      {loading ? (
        <Spinner label="Loading deliveries" />
      ) : (
        <section className="panel">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Resident</th>
                  <th>Community</th>
                  <th>Address</th>
                  <th>Agent</th>
                  <th>Status</th>
                  <th>Updated</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="muted">
                      No deliveries match this filter.
                    </td>
                  </tr>
                ) : null}
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong className="mono">{row.order.code}</strong>
                      <span className="sub">
                        {row.order.type} · {inr(row.order.totalAmount)}
                      </span>
                    </td>
                    <td>{row.order.user?.name}</td>
                    <td>{row.order.community?.name || "—"}</td>
                    <td className="address-cell">{row.order.deliveryAddress}</td>
                    <td>{row.agentName || "Unassigned"}</td>
                    <td>
                      <Badge value={row.status} />
                    </td>
                    <td>{formatDateTime(row.updatedAt)}</td>
                    <td>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => openDelivery(row)}>
                        Update
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {selected ? (
        <Modal
          title={`Delivery for ${selected.order.code}`}
          subtitle={`${selected.order.user?.name} · ${selected.order.community?.name || "No community"}`}
          onClose={() => setSelected(null)}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setSelected(null)}>
                Cancel
              </button>
              <button type="submit" form="delivery-form" className="btn btn-primary" disabled={busy}>
                {busy ? "Saving…" : "Update delivery"}
              </button>
            </>
          }
        >
          <form id="delivery-form" className="form" onSubmit={save}>
            <Field label="Delivery status">
              <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                {STATUSES.map((entry) => (
                  <option key={entry} value={entry}>
                    {titleCase(entry)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Delivery agent">
              <input
                value={form.agentName}
                onChange={(event) => setForm({ ...form, agentName: event.target.value })}
                placeholder="Suresh"
              />
            </Field>
            <Field label="Tracking note">
              <textarea
                rows={3}
                value={form.trackingNote}
                onChange={(event) => setForm({ ...form, trackingNote: event.target.value })}
                placeholder="Two stops away, handed to security…"
              />
            </Field>
            <p className="muted">
              Address: {selected.order.deliveryAddress}
              <br />
              Resident phone: {selected.order.user?.phone || "not provided"}
            </p>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
