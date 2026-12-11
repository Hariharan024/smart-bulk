import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import { ErrorNote, Field, Modal, PageHeader, Spinner, useToast } from "../ui.jsx";

const emptyForm = { name: "", pinCode: "", area: "", city: "Chennai", state: "Tamil Nadu" };

export default function Communities() {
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
      const data = await api.get("/admin/communities");
      setRows(data.communities);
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
      pinCode: row.pinCode,
      area: row.area || "",
      city: row.city || "Chennai",
      state: row.state || "Tamil Nadu",
    });
    setFormError(null);
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setFormError(null);
    try {
      if (editing.mode === "create") {
        await api.post("/admin/communities", form);
        notify("Community created.");
      } else {
        await api.patch(`/admin/communities/${editing.id}`, form);
        notify("Community updated.");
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
    if (!window.confirm(`Delete ${row.name}? This cannot be undone.`)) return;
    try {
      await api.del(`/admin/communities/${row.id}`);
      notify("Community deleted.");
      await load();
    } catch (problem) {
      notify(problem.message, "error");
    }
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="PIN-code grouping"
        title="Communities"
        description="Residents join the community registered to their six-digit PIN code."
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            New community
          </button>
        }
      />

      {error ? <ErrorNote error={error} /> : null}
      {loading ? (
        <Spinner label="Loading communities" />
      ) : (
        <section className="panel">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Community</th>
                  <th>PIN code</th>
                  <th>Area</th>
                  <th>Residents</th>
                  <th>Campaigns</th>
                  <th>Orders</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.name}</strong>
                      <span className="sub">
                        {row.city}, {row.state}
                      </span>
                    </td>
                    <td className="mono">{row.pinCode}</td>
                    <td>{row.area || "—"}</td>
                    <td className="mono">{row._count.residents}</td>
                    <td className="mono">{row._count.campaigns}</td>
                    <td className="mono">{row._count.orders}</td>
                    <td>
                      <div className="row-actions">
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(row)}>
                          Edit
                        </button>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(row)}>
                          Delete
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
          title={editing.mode === "create" ? "New community" : "Edit community"}
          subtitle="The PIN code is the identity residents will use to join."
          onClose={() => setEditing(null)}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button type="submit" form="community-form" className="btn btn-primary" disabled={busy}>
                {busy ? "Saving…" : "Save community"}
              </button>
            </>
          }
        >
          <ErrorNote error={formError} />
          <form id="community-form" className="form" onSubmit={save}>
            <Field label="Community name">
              <input
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                required
                minLength={2}
                placeholder="Green Meadows"
              />
            </Field>
            <div className="form-row">
              <Field label="PIN code" hint="Exactly six digits.">
                <input
                  value={form.pinCode}
                  onChange={(event) => setForm({ ...form, pinCode: event.target.value.replace(/\D/g, "").slice(0, 6) })}
                  required
                  inputMode="numeric"
                  placeholder="600001"
                />
              </Field>
              <Field label="Area">
                <input
                  value={form.area}
                  onChange={(event) => setForm({ ...form, area: event.target.value })}
                  placeholder="Anna Nagar"
                />
              </Field>
            </div>
            <div className="form-row">
              <Field label="City">
                <input value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} />
              </Field>
              <Field label="State">
                <input value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value })} />
              </Field>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
