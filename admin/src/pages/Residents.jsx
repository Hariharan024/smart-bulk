import { useCallback, useEffect, useMemo, useState } from "react";
import { api, formatDate } from "../api.js";
import { ErrorNote, Field, Modal, PageHeader, Spinner, useToast } from "../ui.jsx";

export default function Residents() {
  const notify = useToast();
  const [rows, setRows] = useState([]);
  const [communities, setCommunities] = useState([]);
  const [communityId, setCommunityId] = useState("");
  const [search, setSearch] = useState("");
  const [groupByPin, setGroupByPin] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", phone: "", address: "", communityId: "" });
  const [formError, setFormError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .get("/admin/communities")
      .then((data) => setCommunities(data.communities))
      .catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (communityId) params.set("communityId", communityId);
      if (search.trim()) params.set("search", search.trim());
      const data = await api.get(`/admin/residents?${params.toString()}`);
      setRows(data.residents);
    } catch (problem) {
      setError(problem);
    } finally {
      setLoading(false);
    }
  }, [communityId, search]);

  useEffect(() => {
    const timer = setTimeout(load, search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, search]);

  const groups = useMemo(() => {
    const map = new Map();
    for (const row of rows) {
      const pin = row.pinCode || row.community?.pinCode || "";
      const key = row.community?.id || `pin:${pin || "none"}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          name: row.community?.name || "No PIN community",
          pin,
          rows: [],
        });
      }
      map.get(key).rows.push(row);
    }
    return [...map.values()].sort((a, b) => b.pin.localeCompare(a.pin));
  }, [rows]);

  function openEdit(row) {
    setEditing(row);
    setForm({
      name: row.name,
      phone: row.phone || "",
      address: row.address || "",
      communityId: row.community?.id || "",
    });
    setFormError(null);
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setFormError(null);
    try {
      await api.patch(`/admin/residents/${editing.id}`, {
        name: form.name,
        phone: form.phone || null,
        address: form.address || null,
        communityId: form.communityId || null,
      });
      notify("Resident updated.");
      setEditing(null);
      await load();
    } catch (problem) {
      setFormError(problem);
    } finally {
      setBusy(false);
    }
  }

  const table = (list) => (
    <ResidentTable rows={list} onEdit={openEdit} />
  );

  return (
    <div className="page">
      <PageHeader
        eyebrow="People"
        title="Residents"
        description="Every resident is grouped by the PIN code they registered with. PINs are stored on the resident and the community."
      />

      <div className="toolbar">
        <label className="inline-field">
          <span>Community</span>
          <select value={communityId} onChange={(event) => setCommunityId(event.target.value)}>
            <option value="">All communities</option>
            {communities.map((community) => (
              <option key={community.id} value={community.id}>
                {community.name} · {community.pinCode}
              </option>
            ))}
          </select>
        </label>
        <label className="inline-field grow">
          <span>Search</span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Name, username, email, phone or PIN"
          />
        </label>
        <label className="inline-field checkbox-field">
          <input
            type="checkbox"
            checked={groupByPin}
            onChange={(event) => setGroupByPin(event.target.checked)}
          />
          <span>Group by PIN</span>
        </label>
        <span className="toolbar-count">{rows.length} resident(s)</span>
      </div>

      {error ? <ErrorNote error={error} /> : null}
      {loading ? (
        <Spinner label="Loading residents" />
      ) : rows.length === 0 ? (
        <section className="panel">
          <p className="empty-note">No residents match this filter yet.</p>
        </section>
      ) : groupByPin ? (
        <div className="resident-groups">
          {groups.map((group) => (
            <section className="panel" key={group.key}>
              <header className="resident-group-head">
                <div>
                  <strong>{group.name}</strong>
                  {group.pin ? (
                    <span className="resident-group-pin">PIN {group.pin}</span>
                  ) : null}
                </div>
                <span className="resident-group-count">{group.rows.length} resident(s)</span>
              </header>
              {table(group.rows)}
            </section>
          ))}
        </div>
      ) : (
        <section className="panel">{table(rows)}</section>
      )}

      {editing ? (
        <Modal
          title="Edit resident"
          subtitle={`@${editing.username || "—"} · ${editing.email}`}
          onClose={() => setEditing(null)}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button type="submit" form="resident-form" className="btn btn-primary" disabled={busy}>
                {busy ? "Saving…" : "Save changes"}
              </button>
            </>
          }
        >
          <ErrorNote error={formError} />
          <form id="resident-form" className="form" onSubmit={save}>
            <Field label="Full name">
              <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
            </Field>
            <Field label="Phone">
              <input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
            </Field>
            <Field label="Delivery address">
              <textarea
                rows={3}
                value={form.address}
                onChange={(event) => setForm({ ...form, address: event.target.value })}
              />
            </Field>
            <Field label="Community" hint="Changing this moves the resident to the selected PIN code.">
              <select
                value={form.communityId}
                onChange={(event) => setForm({ ...form, communityId: event.target.value })}
              >
                <option value="">No community</option>
                {communities.map((community) => (
                  <option key={community.id} value={community.id}>
                    {community.name} · {community.pinCode}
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

function ResidentTable({ rows, onEdit }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Resident</th>
            <th>Phone</th>
            <th>PIN</th>
            <th>Community</th>
            <th>Orders</th>
            <th>Campaigns joined</th>
            <th>Joined</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const pin = row.pinCode || row.community?.pinCode || "—";
            return (
              <tr key={row.id}>
                <td>
                  <strong>{row.name}</strong>
                  <span className="sub">
                    {row.username ? `@${row.username} · ` : ""}
                    {row.email}
                  </span>
                </td>
                <td className="mono">{row.phone || "—"}</td>
                <td className="mono">{pin}</td>
                <td>{row.community ? row.community.name : "—"}</td>
                <td className="mono">{row._count.orders}</td>
                <td className="mono">{row._count.participations}</td>
                <td>{formatDate(row.createdAt)}</td>
                <td>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => onEdit(row)}>
                    Edit
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
