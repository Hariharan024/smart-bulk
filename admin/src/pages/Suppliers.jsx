import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import { Badge, ErrorNote, Field, Modal, PageHeader, Spinner, useToast } from "../ui.jsx";

const emptyForm = { name: "", contactName: "", email: "", phone: "", city: "", active: true };

export default function Suppliers() {
  const notify = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get("/admin/suppliers");
      setRows(data.suppliers);
    } catch (problem) {
      setError(problem);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function openCreate() {
    setEditing({ mode: "create" });
    setForm(emptyForm);
    setFormError(null);
  }

  function openEdit(row) {
    setEditing({ mode: "edit", id: row.id });
    setForm({
      name: row.name,
      contactName: row.contactName || "",
      email: row.email || "",
      phone: row.phone || "",
      city: row.city || "",
      active: row.active,
    });
    setFormError(null);
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setFormError(null);
    const payload = {
      name: form.name,
      contactName: form.contactName || null,
      email: form.email || null,
      phone: form.phone || null,
      city: form.city || null,
      active: form.active,
    };
    try {
      if (editing.mode === "create") {
        await api.post("/admin/suppliers", payload);
        notify("Supplier added.");
      } else {
        await api.patch(`/admin/suppliers/${editing.id}`, payload);
        notify("Supplier updated.");
      }
      setEditing(null);
      await load();
    } catch (problem) {
      setFormError(problem);
    } finally {
      setBusy(false);
    }
  }

  async function remove(row) {
    if (!window.confirm(`Remove ${row.name}?`)) return;
    try {
      const result = await api.del(`/admin/suppliers/${row.id}`);
      notify(result.archived ? "Supplier archived (quotations are retained)." : "Supplier deleted.");
      await load();
    } catch (problem) {
      notify(problem.message, "error");
    }
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Procurement"
        title="Suppliers"
        description="Wholesalers and distributors who quote on community campaigns."
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            New supplier
          </button>
        }
      />

      {error ? <ErrorNote error={error} /> : null}
      {loading ? (
        <Spinner label="Loading suppliers" />
      ) : (
        <section className="panel">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Supplier</th>
                  <th>Contact</th>
                  <th>Phone</th>
                  <th>City</th>
                  <th>Quotations</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.name}</strong>
                      <span className="sub">{row.email || "—"}</span>
                    </td>
                    <td>{row.contactName || "—"}</td>
                    <td className="mono">{row.phone || "—"}</td>
                    <td>{row.city || "—"}</td>
                    <td className="mono">{row._count.quotations}</td>
                    <td>
                      <Badge value={row.active ? "PAID" : "FAILED"}>{row.active ? "Active" : "Archived"}</Badge>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(row)}>
                          Edit
                        </button>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(row)}>
                          {row.active ? "Archive" : "Delete"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {editing ? (
        <Modal
          title={editing.mode === "create" ? "New supplier" : "Edit supplier"}
          subtitle="Only active suppliers can be quoted against a campaign."
          onClose={() => setEditing(null)}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button type="submit" form="supplier-form" className="btn btn-primary" disabled={busy}>
                {busy ? "Saving…" : "Save supplier"}
              </button>
            </>
          }
        >
          <ErrorNote error={formError} />
          <form id="supplier-form" className="form" onSubmit={save}>
            <Field label="Business name">
              <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
            </Field>
            <div className="form-row">
              <Field label="Contact person">
                <input
                  value={form.contactName}
                  onChange={(event) => setForm({ ...form, contactName: event.target.value })}
                />
              </Field>
              <Field label="City">
                <input value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} />
              </Field>
            </div>
            <div className="form-row">
              <Field label="Email">
                <input
                  type="email"
                  value={form.email}
                  onChange={(event) => setForm({ ...form, email: event.target.value })}
                />
              </Field>
              <Field label="Phone">
                <input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
              </Field>
            </div>
            <label className="check">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) => setForm({ ...form, active: event.target.checked })}
              />
              Active supplier
            </label>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
