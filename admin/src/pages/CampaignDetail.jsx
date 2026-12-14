import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, daysLeft, formatDate, inr, isoDateInput, num } from "../api.js";
import {
  Badge,
  ErrorNote,
  Field,
  Modal,
  PageHeader,
  Progress,
  Spinner,
  StatCard,
  useToast,
} from "../ui.jsx";

export default function CampaignDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const notify = useToast();
  const [campaign, setCampaign] = useState(null);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [quoting, setQuoting] = useState(false);
  const [quoteForm, setQuoteForm] = useState({
    supplierId: "",
    unitPrice: "",
    leadTimeDays: "3",
    validUntil: "",
    notes: "",
  });
  const [quoteError, setQuoteError] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [working, setWorking] = useState(false);
  // Synchronous guard so a fast double-click cannot fire two requests before
  // the disabled state has rendered.
  const actionLock = useRef(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [campaignData, supplierData] = await Promise.all([
        api.get(`/admin/campaigns/${id}`),
        api.get("/admin/suppliers"),
      ]);
      setCampaign(campaignData.campaign);
      setSuppliers(supplierData.suppliers);
    } catch (problem) {
      setError(problem);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  function openQuote() {
    setQuoteForm({
      supplierId: suppliers.find((supplier) => supplier.active)?.id || "",
      unitPrice: campaign ? String(campaign.unitPrice) : "",
      leadTimeDays: "3",
      validUntil: isoDateInput(new Date(Date.now() + 14 * 864e5)).slice(0, 10),
      notes: "",
    });
    setQuoteError(null);
    setQuoting(true);
  }

  async function addQuote(event) {
    event.preventDefault();
    if (actionLock.current) return;
    actionLock.current = true;
    setBusy(true);
    setQuoteError(null);
    try {
      await api.post(`/admin/campaigns/${id}/quotations`, {
        supplierId: quoteForm.supplierId,
        unitPrice: Number(quoteForm.unitPrice),
        leadTimeDays: Number(quoteForm.leadTimeDays),
        validUntil: quoteForm.validUntil ? new Date(quoteForm.validUntil).toISOString() : null,
        notes: quoteForm.notes || null,
      });
      notify("Quotation recorded.");
      setQuoting(false);
      await load();
    } catch (problem) {
      setQuoteError(problem);
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }

  async function selectQuote(quotation) {
    if (actionLock.current) return;
    const confirmed = window.confirm(
      `Select ${quotation.supplier.name} at ${inr(quotation.unitPrice)} per unit?\n\n` +
        `This locks the campaign, rejects other quotations and creates ${campaign.participantCount} bulk order(s).`
    );
    if (!confirmed) return;
    actionLock.current = true;
    setWorking(true);
    try {
      const result = await api.post(`/admin/quotations/${quotation.id}/select`);
      notify(result.message);
      await load();
    } catch (problem) {
      notify(problem.message, "error");
    } finally {
      actionLock.current = false;
      setWorking(false);
    }
  }

  async function removeQuote(quotation) {
    if (actionLock.current) return;
    if (!window.confirm(`Remove the quotation from ${quotation.supplier.name}?`)) return;
    actionLock.current = true;
    setWorking(true);
    try {
      await api.del(`/admin/quotations/${quotation.id}`);
      notify("Quotation removed.");
      await load();
    } catch (problem) {
      notify(problem.message, "error");
    } finally {
      actionLock.current = false;
      setWorking(false);
    }
  }

  async function changeStatus(status, label, successMessage) {
    if (actionLock.current) return;
    if (!window.confirm(`${label}?`)) return;
    actionLock.current = true;
    setWorking(true);
    try {
      await api.patch(`/admin/campaigns/${id}`, { status });
      notify(successMessage);
      await load();
    } catch (problem) {
      notify(problem.message, "error");
    } finally {
      actionLock.current = false;
      setWorking(false);
    }
  }

  async function removeCampaign() {
    if (actionLock.current) return;
    if (
      !window.confirm(
        "Delete this campaign, its quotations and its participant records? This cannot be undone."
      )
    ) {
      return;
    }
    actionLock.current = true;
    setWorking(true);
    try {
      await api.del(`/admin/campaigns/${id}`);
      notify("Campaign deleted.");
      navigate("/campaigns", { replace: true });
    } catch (problem) {
      notify(problem.message, "error");
    } finally {
      actionLock.current = false;
      setWorking(false);
    }
  }

  function openEdit() {
    setEditForm({
      title: campaign.title,
      description: campaign.description || "",
      targetQuantity: String(campaign.targetQuantity),
      unitPrice: String(campaign.unitPrice),
      deadline: isoDateInput(campaign.deadline),
    });
    setEditing(true);
  }

  async function saveEdit(event) {
    event.preventDefault();
    if (actionLock.current) return;
    actionLock.current = true;
    setBusy(true);
    try {
      const payload = {
        title: editForm.title,
        description: editForm.description || null,
      };
      // Only send the deadline when the admin actually changed it. Datetime
      // inputs have minute precision, so string comparison keeps an unchanged
      // (possibly already expired) deadline out of the PATCH payload.
      if (editForm.deadline !== isoDateInput(campaign.deadline)) {
        const nextDeadline = new Date(editForm.deadline);
        if (Number.isNaN(nextDeadline.getTime())) {
          throw new Error("Enter a valid deadline.");
        }
        payload.deadline = nextDeadline.toISOString();
      }
      if (!["ORDERED", "CLOSED"].includes(campaign.status)) {
        payload.targetQuantity = Number(editForm.targetQuantity);
        payload.unitPrice = Number(editForm.unitPrice);
      }
      await api.patch(`/admin/campaigns/${id}`, payload);
      notify("Campaign updated.");
      setEditing(false);
      await load();
    } catch (problem) {
      notify(problem.message, "error");
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }

  if (loading) return <Spinner label="Loading campaign" />;
  if (error) return <ErrorNote error={error} />;
  if (!campaign) return null;

  const bestPrice = campaign.quotations[0]?.unitPrice;
  const selected = campaign.quotations.find((quotation) => quotation.status === "SELECTED");
  const remaining = daysLeft(campaign.deadline);
  const locked = ["ORDERED", "CLOSED", "CANCELLED"].includes(campaign.status);
  const canCreateOrders = ["OPEN", "QUORUM_REACHED"].includes(campaign.status);
  const deadlinePassed = new Date(campaign.deadline).getTime() <= Date.now();
  const canPublish = campaign.status === "DRAFT";
  const canClose = ["OPEN", "QUORUM_REACHED"].includes(campaign.status);
  const canReopen = campaign.status === "CLOSED";
  const canCancel = ["DRAFT", "OPEN", "QUORUM_REACHED", "CLOSED"].includes(campaign.status);
  const actionsDisabled = working || busy;

  return (
    <div className="page">
      <Link className="back-link" to="/campaigns">
        ← All campaigns
      </Link>

      <PageHeader
        eyebrow={campaign.code}
        title={campaign.title}
        description={campaign.description || "No description provided."}
        actions={
          <>
            <button type="button" className="btn btn-ghost" onClick={openEdit} disabled={actionsDisabled}>
              Edit details
            </button>
            {canPublish ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  changeStatus(
                    "OPEN",
                    "Publish this campaign and open it for joining",
                    "Campaign published and open for joining."
                  )
                }
                disabled={actionsDisabled || deadlinePassed}
                title={deadlinePassed ? "Extend the deadline before publishing." : undefined}
              >
                Publish campaign
              </button>
            ) : null}
            {canClose ? (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() =>
                  changeStatus("CLOSED", "Close this campaign to new joins", "Campaign closed to new joins.")
                }
                disabled={actionsDisabled}
              >
                Close campaign
              </button>
            ) : null}
            {canReopen ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => changeStatus("OPEN", "Reopen this campaign for joins", "Campaign reopened.")}
                disabled={actionsDisabled || deadlinePassed}
                title={deadlinePassed ? "Extend the deadline before reopening." : undefined}
              >
                Reopen
              </button>
            ) : null}
            {canCancel ? (
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => changeStatus("CANCELLED", "Cancel this campaign", "Campaign cancelled.")}
                disabled={actionsDisabled}
              >
                Cancel
              </button>
            ) : null}
            {campaign._count.orders === 0 ? (
              <button type="button" className="btn btn-danger" onClick={removeCampaign} disabled={actionsDisabled}>
                Delete
              </button>
            ) : null}
          </>
        }
      />

      {campaign.status === "DRAFT" ? (
        <p className="notice notice-info">
          {deadlinePassed
            ? "This draft's deadline has passed. Extend the deadline before publishing it."
            : "This campaign is a draft and is hidden from residents. Publish it to start accepting joins."}
        </p>
      ) : null}
      {canCreateOrders && deadlinePassed ? (
        <p className="notice notice-info">
          The deadline has passed, so residents can no longer join. Extend the deadline or close the
          campaign.
        </p>
      ) : null}
      {canReopen ? (
        <p className="notice notice-info">
          Closed to new joins. Reopen it with a future deadline to accept more residents.
        </p>
      ) : null}
      {campaign.status === "CANCELLED" ? (
        <p className="notice notice-info">
          This campaign was cancelled and cannot be reopened. It can still be deleted when it has no
          orders.
        </p>
      ) : null}
      {campaign.status === "ORDERED" ? (
        <p className="notice notice-info">
          This campaign is final. Bulk orders were created when the quotation was selected, so status
          changes are disabled.
        </p>
      ) : null}

      <div className="detail-meta">
        <Badge value={campaign.status} />
        <span>
          {campaign.community?.name} · PIN {campaign.community?.pinCode}
        </span>
        <span>
          {campaign.product?.name} · {campaign.product?.unit}
        </span>
        <span>
          Deadline {formatDate(campaign.deadline)}
          {remaining != null ? ` · ${remaining < 0 ? "passed" : `${remaining} day(s) left`}` : ""}
        </span>
      </div>

      <section className="stat-grid stat-grid-4">
        <StatCard label="Pooled demand" value={`${num(campaign.totalQuantity)} units`} hint={`Target ${num(campaign.targetQuantity)}`} />
        <StatCard label="Participants" value={num(campaign.participantCount)} hint={`${num(campaign._count.orders)} bulk order(s)`} />
        <StatCard
          label="Winning unit price"
          value={selected ? inr(selected.unitPrice) : "—"}
          hint={selected ? selected.supplier.name : `Projected ${inr(campaign.unitPrice)}`}
          tone={selected ? "dark" : "default"}
        />
        <StatCard
          label="Best quotation"
          value={bestPrice != null ? inr(bestPrice) : "—"}
          hint={campaign.quotations.length ? `${campaign.quotations.length} quote(s) received` : "No quotes yet"}
        />
      </section>

      <section className="panel">
        <header className="panel-head">
          <div>
            <p className="eyebrow">Aggregation</p>
            <h3>Progress to quorum</h3>
          </div>
          <span className="panel-meta">
            {campaign.shortfall > 0 ? `${campaign.shortfall} unit(s) short` : "Quorum reached"}
          </span>
        </header>
        <Progress value={campaign.progress} />
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Resident</th>
                <th>Email</th>
                <th>Quantity</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {campaign.participants.length === 0 ? (
                <tr>
                  <td colSpan={4} className="muted">
                    No residents have joined yet.
                  </td>
                </tr>
              ) : null}
              {campaign.participants.map((participant) => (
                <tr key={participant.id}>
                  <td>
                    <strong>{participant.user.name}</strong>
                  </td>
                  <td className="muted">{participant.user.email}</td>
                  <td className="mono">{participant.quantity}</td>
                  <td>{formatDate(participant.joinedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <header className="panel-head">
          <div>
            <p className="eyebrow">Procurement</p>
            <h3>Supplier quotations</h3>
          </div>
          <div className="panel-actions">
            {!locked ? (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={openQuote}
                disabled={actionsDisabled}
              >
                Add quotation
              </button>
            ) : null}
          </div>
        </header>

        {campaign.status === "ORDERED" ? (
          <p className="notice notice-info">
            This campaign is ordered. {campaign._count.orders} bulk order(s) were generated at{" "}
            {selected ? inr(selected.unitPrice) : inr(campaign.unitPrice)} per unit.{" "}
            <Link to="/orders">Open orders</Link>
          </p>
        ) : null}

        {campaign.quotations.length === 0 ? (
          <p className="muted">No quotations yet. Add at least one to compare prices.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Supplier</th>
                  <th>Unit price</th>
                  <th>Pooled total</th>
                  <th>Lead time</th>
                  <th>Valid until</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {campaign.quotations.map((quotation, index) => {
                  const isBest = bestPrice != null && Number(quotation.unitPrice) === Number(bestPrice);
                  return (
                    <tr key={quotation.id} className={isBest ? "row-best" : ""}>
                      <td>
                        <strong>{quotation.supplier.name}</strong>
                        <span className="sub">{quotation.supplier.city || "—"}</span>
                      </td>
                      <td className="mono">
                        {inr(quotation.unitPrice)}
                        {isBest ? <span className="best-tag">best price</span> : null}
                      </td>
                      <td className="mono">{inr(Number(quotation.unitPrice) * campaign.totalQuantity)}</td>
                      <td className="mono">{quotation.leadTimeDays} day(s)</td>
                      <td>{formatDate(quotation.validUntil)}</td>
                      <td>
                        <Badge value={quotation.status} />
                      </td>
                      <td>
                        <div className="row-actions">
                          {canCreateOrders && quotation.status !== "SELECTED" ? (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => selectQuote(quotation)}
                              disabled={actionsDisabled}
                            >
                              Select
                            </button>
                          ) : null}
                          {quotation.status !== "SELECTED" && quotation.status !== "REJECTED" ? (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => removeQuote(quotation)}
                              disabled={actionsDisabled}
                            >
                              Remove
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {quoting ? (
        <Modal
          title="Add supplier quotation"
          subtitle={campaign.title}
          onClose={() => setQuoting(false)}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setQuoting(false)}>
                Cancel
              </button>
              <button type="submit" form="quote-form" className="btn btn-primary" disabled={busy}>
                {busy ? "Saving…" : "Save quotation"}
              </button>
            </>
          }
        >
          <ErrorNote error={quoteError} />
          <form id="quote-form" className="form" onSubmit={addQuote}>
            <Field label="Supplier">
              <select
                value={quoteForm.supplierId}
                onChange={(event) => setQuoteForm({ ...quoteForm, supplierId: event.target.value })}
                required
              >
                <option value="">Choose a supplier</option>
                {suppliers
                  .filter((supplier) => supplier.active)
                  .map((supplier) => (
                    <option key={supplier.id} value={supplier.id}>
                      {supplier.name} {supplier.city ? `· ${supplier.city}` : ""}
                    </option>
                  ))}
              </select>
            </Field>
            <div className="form-row">
              <Field label="Unit price (₹)">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={quoteForm.unitPrice}
                  onChange={(event) => setQuoteForm({ ...quoteForm, unitPrice: event.target.value })}
                  required
                />
              </Field>
              <Field label="Lead time (days)">
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={quoteForm.leadTimeDays}
                  onChange={(event) => setQuoteForm({ ...quoteForm, leadTimeDays: event.target.value })}
                  required
                />
              </Field>
            </div>
            <Field label="Valid until">
              <input
                type="date"
                value={quoteForm.validUntil}
                onChange={(event) => setQuoteForm({ ...quoteForm, validUntil: event.target.value })}
              />
            </Field>
            <Field label="Notes">
              <textarea
                rows={3}
                value={quoteForm.notes}
                onChange={(event) => setQuoteForm({ ...quoteForm, notes: event.target.value })}
                placeholder="Delivery terms, replacement guarantee…"
              />
            </Field>
          </form>
        </Modal>
      ) : null}

      {editing && editForm ? (
        <Modal
          title="Edit campaign"
          subtitle={locked ? "Price and target are locked after ordering." : undefined}
          onClose={() => setEditing(false)}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>
                Cancel
              </button>
              <button type="submit" form="edit-campaign-form" className="btn btn-primary" disabled={busy}>
                {busy ? "Saving…" : "Save changes"}
              </button>
            </>
          }
        >
          <form id="edit-campaign-form" className="form" onSubmit={saveEdit}>
            <Field label="Title">
              <input
                value={editForm.title}
                onChange={(event) => setEditForm({ ...editForm, title: event.target.value })}
                required
              />
            </Field>
            <Field label="Description">
              <textarea
                rows={3}
                value={editForm.description}
                onChange={(event) => setEditForm({ ...editForm, description: event.target.value })}
              />
            </Field>
            <div className="form-row">
              <Field label="Target quantity">
                <input
                  type="number"
                  min="1"
                  value={editForm.targetQuantity}
                  onChange={(event) => setEditForm({ ...editForm, targetQuantity: event.target.value })}
                  disabled={locked}
                />
              </Field>
              <Field label="Unit price (₹)">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editForm.unitPrice}
                  onChange={(event) => setEditForm({ ...editForm, unitPrice: event.target.value })}
                  disabled={locked}
                />
              </Field>
            </div>
            <Field label="Deadline">
              <input
                type="datetime-local"
                value={editForm.deadline}
                onChange={(event) => setEditForm({ ...editForm, deadline: event.target.value })}
                required
              />
            </Field>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
