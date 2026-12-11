import { useCallback, useEffect, useState } from "react";
import { api, inr } from "../api.js";
import { Badge, ErrorNote, Field, Modal, PageHeader, Spinner, useToast } from "../ui.jsx";

const emptyForm = {
  name: "",
  categoryId: "",
  unit: "",
  price: "",
  mrp: "",
  brand: "",
  imageEmoji: "📦",
  description: "",
  active: true,
};

export default function Products() {
  const notify = useToast();
  const [rows, setRows] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [includeInactive, setIncludeInactive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .get("/admin/categories")
      .then((data) => setCategories(data.categories))
      .catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (categoryId) params.set("categoryId", categoryId);
      if (includeInactive) params.set("includeInactive", "true");
      const data = await api.get(`/admin/products?${params.toString()}`);
      setRows(data.products);
    } catch (problem) {
      setError(problem);
    } finally {
      setLoading(false);
    }
  }, [search, categoryId, includeInactive]);

  useEffect(() => {
    const timer = setTimeout(load, search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, search]);

  function openCreate() {
    setEditing({ mode: "create" });
    setForm({ ...emptyForm, categoryId: categories[0]?.id || "" });
    setFormError(null);
  }

  function openEdit(row) {
    setEditing({ mode: "edit", id: row.id });
    setForm({
      name: row.name,
      categoryId: row.categoryId,
      unit: row.unit,
      price: String(row.price),
      mrp: row.mrp != null ? String(row.mrp) : "",
      brand: row.brand || "",
      imageEmoji: row.imageEmoji || "📦",
      description: row.description || "",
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
      categoryId: form.categoryId,
      unit: form.unit,
      price: Number(form.price),
      mrp: form.mrp === "" ? null : Number(form.mrp),
      brand: form.brand || null,
      imageEmoji: form.imageEmoji || "📦",
      description: form.description || null,
      active: form.active,
    };
    try {
      if (editing.mode === "create") {
        await api.post("/admin/products", payload);
        notify("Product added.");
      } else {
        await api.patch(`/admin/products/${editing.id}`, payload);
        notify("Product updated.");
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
    if (!window.confirm(`Remove ${row.name} from the catalogue?`)) return;
    try {
      const result = await api.del(`/admin/products/${row.id}`);
      notify(result.archived ? "Product archived (it appears in past orders)." : "Product deleted.");
      await load();
    } catch (problem) {
      notify(problem.message, "error");
    }
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Catalogue"
        title="Products"
        description="What residents can buy individually or pool into a bulk campaign."
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            New product
          </button>
        }
      />

      <div className="toolbar">
        <label className="inline-field grow">
          <span>Search</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Product or brand" />
        </label>
        <label className="inline-field">
          <span>Category</span>
          <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.icon} {category.name}
              </option>
            ))}
          </select>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={includeInactive}
            onChange={(event) => setIncludeInactive(event.target.checked)}
          />
          Show archived
        </label>
        <span className="toolbar-count">{rows.length} product(s)</span>
      </div>

      {error ? <ErrorNote error={error} /> : null}
      {loading ? (
        <Spinner label="Loading products" />
      ) : (
        <section className="panel">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Unit</th>
                  <th>Price</th>
                  <th>MRP</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <span className="product-cell">
                        <span className="product-emoji" aria-hidden="true">
                          {row.imageEmoji}
                        </span>
                        <span>
                          <strong>{row.name}</strong>
                          <span className="sub">{row.brand || "—"}</span>
                        </span>
                      </span>
                    </td>
                    <td>{row.category?.name}</td>
                    <td>{row.unit}</td>
                    <td className="mono">{inr(row.price)}</td>
                    <td className="mono muted">{row.mrp != null ? inr(row.mrp) : "—"}</td>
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
          title={editing.mode === "create" ? "New product" : "Edit product"}
          subtitle="Prices are stored in INR. Residents see the selling price."
          onClose={() => setEditing(null)}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button type="submit" form="product-form" className="btn btn-primary" disabled={busy}>
                {busy ? "Saving…" : "Save product"}
              </button>
            </>
          }
        >
          <ErrorNote error={formError} />
          <form id="product-form" className="form" onSubmit={save}>
            <Field label="Product name">
              <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
            </Field>
            <div className="form-row">
              <Field label="Category">
                <select
                  value={form.categoryId}
                  onChange={(event) => setForm({ ...form, categoryId: event.target.value })}
                  required
                >
                  <option value="">Choose a category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.icon} {category.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Unit / pack size">
                <input
                  value={form.unit}
                  onChange={(event) => setForm({ ...form, unit: event.target.value })}
                  placeholder="25 kg bag"
                  required
                />
              </Field>
            </div>
            <div className="form-row">
              <Field label="Selling price (₹)">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(event) => setForm({ ...form, price: event.target.value })}
                  required
                />
              </Field>
              <Field label="MRP (₹)" hint="Optional, shown struck through in the app.">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.mrp}
                  onChange={(event) => setForm({ ...form, mrp: event.target.value })}
                />
              </Field>
            </div>
            <div className="form-row">
              <Field label="Brand">
                <input value={form.brand} onChange={(event) => setForm({ ...form, brand: event.target.value })} />
              </Field>
              <Field label="Emoji">
                <input
                  value={form.imageEmoji}
                  onChange={(event) => setForm({ ...form, imageEmoji: event.target.value })}
                  maxLength={8}
                />
              </Field>
            </div>
            <Field label="Description">
              <textarea
                rows={3}
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
              />
            </Field>
            <label className="check">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) => setForm({ ...form, active: event.target.checked })}
              />
              Active in the catalogue
            </label>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
