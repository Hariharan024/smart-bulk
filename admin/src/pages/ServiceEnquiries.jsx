import { useCallback, useEffect, useMemo, useState } from "react";
import { api, formatDate, formatDateTime, titleCase } from "../api.js";
import { Badge, ErrorNote, Field, Modal, PageHeader, Spinner, useToast } from "../ui.jsx";

const STATUSES = ["NEW", "CONTACTED", "SCHEDULED", "CLOSED", "CANCELLED"];

export default function ServiceEnquiries() {
  const notify = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ status: "" });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get("/services/enquiries");
      setRows(data.enquiries || []);
    } catch (problem) {
      setError(problem);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const categories = useMemo(
    () => [...new Set(rows.map((row) => row.service?.category).filter(Boolean))].sort(),
    [rows]
  );

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (status && row.status !== status) return false;
      if (category && row.service?.category !== category) return false;
      if (!term) return true;
      return [
        row.user?.name,
        row.user?.username,
        row.user?.phone,
        row.contactPhone,
        row.service?.name,
        row.service?.category,
        row.addressText,
        row.notes,
      ].some((value) => String(value || "").toLowerCase().includes(term));
    });
  }, [rows, status, category, search]);

  function openEnquiry(enquiry) {
    setSelected(enquiry);
    setForm({ status: enquiry.status });
  }

  async function save(event) {
    event.preventDefault();
    if (!selected || busy) return;
    setBusy(true);
    try {
      await api.patch(`/services/enquiries/${selected.id}`, { status: form.status });
      notify("Enquiry updated.");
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
        eyebrow="Home help"
        title="Service enquiries"
        description="Enquiries residents send to local service providers, ordered newest first."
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
          <span>Category</span>
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">All categories</option>
            {categories.map((entry) => (
              <option key={entry} value={entry}>
                {entry}
              </option>
            ))}
          </select>
        </label>
        <label className="inline-field grow">
          <span>Search</span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Resident, phone, service or address"
          />
        </label>
        <span className="toolbar-count">
          {visible.length === rows.length
            ? `${rows.length} enquiry(ies)`
            : `${visible.length} of ${rows.length} enquiry(ies)`}
        </span>
      </div>

      {error ? <ErrorNote error={error} /> : null}
      {loading ? (
        <Spinner label="Loading service enquiries" />
      ) : (
        <section className="panel">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Placed</th>
                  <th>Resident</th>
                  <th>Service</th>
                  <th>Contact</th>
                  <th>Preferred</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visible.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="muted">
                      {rows.length === 0 ? "No enquiries yet." : "No enquiries match these filters."}
                    </td>
                  </tr>
                ) : null}
                {visible.map((enquiry) => (
                  <tr key={enquiry.id}>
                    <td>{formatDateTime(enquiry.createdAt)}</td>
                    <td>
                      <strong>{enquiry.user?.name || "—"}</strong>
                      <span className="sub">
                        {enquiry.user?.username || "No username"}
                        {enquiry.user?.phone ? ` · ${enquiry.user.phone}` : ""}
                      </span>
                    </td>
                    <td>
                      <strong>{enquiry.service?.name || "—"}</strong>
                      <span className="sub">{enquiry.service?.category || "No category"}</span>
                    </td>
                    <td className="mono">{enquiry.contactPhone}</td>
                    <td>{formatDate(enquiry.preferredDate)}</td>
                    <td>
                      <Badge value={enquiry.status} />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => openEnquiry(enquiry)}
                      >
                        Manage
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
          title={`Enquiry from ${selected.user?.name || "resident"}`}
          subtitle={`Placed ${formatDateTime(selected.createdAt)}`}
          onClose={() => setSelected(null)}
          wide
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setSelected(null)}>
                Close
              </button>
              <button type="submit" form="enquiry-form" className="btn btn-primary" disabled={busy}>
                {busy ? "Saving…" : "Update enquiry"}
              </button>
            </>
          }
        >
          <div className="detail-grid">
            <div>
              <p className="eyebrow">Resident</p>
              <p>
                <strong>{selected.user?.name || "—"}</strong>
                <br />
                {selected.user?.username || "No username"}
                <br />
                {selected.user?.phone || "No phone"}
              </p>
            </div>
            <div>
              <p className="eyebrow">Service</p>
              <p>
                {selected.service?.name || "—"}
                <br />
                <span className="muted">{selected.service?.category || "No category"}</span>
              </p>
            </div>
            <div>
              <p className="eyebrow">Contact phone</p>
              <p className="mono">{selected.contactPhone}</p>
            </div>
            <div>
              <p className="eyebrow">Preferred date</p>
              <p>{formatDate(selected.preferredDate)}</p>
            </div>
            <div>
              <p className="eyebrow">Address</p>
              <p>{selected.addressText || "—"}</p>
            </div>
            <div>
              <p className="eyebrow">Notes</p>
              <p>{selected.notes || "No notes"}</p>
            </div>
          </div>

          <form id="enquiry-form" className="form form-inline" onSubmit={save}>
            <Field label="Enquiry status">
              <select
                value={form.status}
                onChange={(event) => setForm({ status: event.target.value })}
              >
                {STATUSES.map((entry) => (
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
