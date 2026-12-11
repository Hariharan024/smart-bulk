import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, daysLeft, formatDate, inr, isoDateInput } from "../api.js";
import { Badge, ErrorNote, Field, Modal, PageHeader, Progress, Spinner, useToast } from "../ui.jsx";

function defaultForm() {
  return {
    title: "",
    productId: "",
    communityId: "",
    targetQuantity: "25",
    unitPrice: "",
    deadline: isoDateInput(new Date(Date.now() + 14 * 864e5)),
    description: "",
    status: "OPEN",
  };
}

export default function Campaigns() {
  const notify = useToast();
  const [rows, setRows] = useState([]);
  const [products, setProducts] = useState([]);
  const [communities, setCommunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(defaultForm());
  const [formError, setFormError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([api.get("/admin/products"), api.get("/admin/communities")])
      .then(([productData, communityData]) => {
        setProducts(productData.products);
        setCommunities(communityData.communities);
      })
      .catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get("/admin/campaigns");
      setRows(data.campaigns);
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
    setForm({
      ...defaultForm(),
      productId: products[0]?.id || "",
      communityId: communities[0]?.id || "",
      unitPrice: products[0] ? String(products[0].price) : "",
    });
    setFormError(null);
    setCreating(true);
  }

  function pickProduct(productId) {
    const product = products.find((entry) => entry.id === productId);
    setForm((current) => ({
      ...current,
      productId,
      unitPrice: product ? String(product.price) : current.unitPrice,
    }));
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setFormError(null);
    try {
      await api.post("/admin/campaigns", {
        title: form.title,
        productId: form.productId,
        communityId: form.communityId,
        targetQuantity: Number(form.targetQuantity),
        unitPrice: Number(form.unitPrice),
        deadline: new Date(form.deadline).toISOString(),
        description: form.description || null,
        status: form.status,
      });
      notify("Campaign created.");
      setCreating(false);
      await load();
    } catch (problem) {
      setFormError(problem);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Demand aggregation"
        title="Bulk campaigns"
        description="Open a pool, watch demand reach quorum, then compare supplier quotations."
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            New campaign
          </button>
        }
      />

      {error ? <ErrorNote error={error} /> : null}
      {loading ? (
        <Spinner label="Loading campaigns" />
      ) : (
        <section className="panel">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Campaign</th>
                  <th>Community</th>
                  <th>Pooled</th>
                  <th>Status</th>
                  <th>Participants</th>
                  <th>Deadline</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const remaining = daysLeft(row.deadline);
                  return (
                    <tr key={row.id}>
                      <td>
                        <strong>{row.title}</strong>
                        <span className="sub mono">
                          {row.code} · {row.product?.name}
                        </span>
                      </td>
                      <td>
                        {row.community?.name}
                        <span className="sub mono">{row.community?.pinCode}</span>
                      </td>
                      <td>
                        <Progress value={row.progress} />
                        <span className="sub">
                          {row.totalQuantity} / {row.targetQuantity} · {inr(row.unitPrice)} each
                        </span>
                      </td>
                      <td>
                        <Badge value={row.status} />
                      </td>
                      <td className="mono">{row.participantCount}</td>
                      <td>
                        {formatDate(row.deadline)}
                        <span className={`sub ${remaining != null && remaining < 3 ? "warn" : ""}`}>
                          {remaining != null
                            ? remaining < 0
                              ? "past deadline"
                              : `${remaining} day(s) left`
                            : ""}
                        </span>
                      </td>
                      <td>
                        <Link className="btn btn-ghost btn-sm" to={`/campaigns/${row.id}`}>
                          Open
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {creating ? (
        <Modal
          title="New bulk campaign"
          subtitle="Residents in the selected community can join until the deadline."
          onClose={() => setCreating(false)}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setCreating(false)}>
                Cancel
              </button>
              <button type="submit" form="campaign-form" className="btn btn-primary" disabled={busy}>
                {busy ? "Creating…" : "Create campaign"}
              </button>
            </>
          }
        >
          <ErrorNote error={formError} />
          <form id="campaign-form" className="form" onSubmit={save}>
            <Field label="Campaign title">
              <input
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                placeholder="Sona Masoori Rice — 25 kg bulk buy"
                required
                minLength={4}
              />
            </Field>
            <div className="form-row">
              <Field label="Product">
                <select value={form.productId} onChange={(event) => pickProduct(event.target.value)} required>
                  <option value="">Choose a product</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} · {product.unit}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Community">
                <select
                  value={form.communityId}
                  onChange={(event) => setForm({ ...form, communityId: event.target.value })}
                  required
                >
                  <option value="">Choose a community</option>
                  {communities.map((community) => (
                    <option key={community.id} value={community.id}>
                      {community.name} · {community.pinCode}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="form-row">
              <Field label="Target quantity" hint="Total units the community must pool.">
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={form.targetQuantity}
                  onChange={(event) => setForm({ ...form, targetQuantity: event.target.value })}
                  required
                />
              </Field>
              <Field label="Bulk unit price (₹)" hint="Projected price until a quotation is selected.">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.unitPrice}
                  onChange={(event) => setForm({ ...form, unitPrice: event.target.value })}
                  required
                />
              </Field>
            </div>
            <div className="form-row">
              <Field label="Deadline">
                <input
                  type="datetime-local"
                  value={form.deadline}
                  onChange={(event) => setForm({ ...form, deadline: event.target.value })}
                  required
                />
              </Field>
              <Field label="Initial status">
                <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                  <option value="OPEN">Open for joining</option>
                  <option value="DRAFT">Draft (hidden)</option>
                </select>
              </Field>
            </div>
            <Field label="Description">
              <textarea rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
            </Field>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
