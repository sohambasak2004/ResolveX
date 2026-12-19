import { useCallback, useEffect, useMemo, useState } from 'react'
import { createCase, deleteEvidence, downloadEvidence, getCase, getCaseHistory, getCaseTimeline, listCases, listEvidence, uploadEvidence } from '../../services/authService.js'
import { asList, caseDate, caseDescription, caseIdOf, caseRef, caseStatus, caseSubject, caseType, eventDate, eventLabel, evidenceIdOf, evidenceName, formatDateTime, formatMoney, statsFromCases, unwrap } from './portalHelpers.js'
import { ButtonLink, CaseTable, ErrorNotice, HeroBanner, LoadingNotice, RecentCaseRows, StatTile, StatusPill } from './PortalParts.jsx'
import { PortalIcon } from './PortalShell.jsx'

function useCases() {
  const [state, setState] = useState({ cases: [], loading: true, error: '' })
  const reload = useCallback(async () => {
    setState(current => ({ ...current, loading: true, error: '' }))
    try { setState({ cases: asList(await listCases()), loading: false, error: '' }) }
    catch (error) { setState(current => ({ ...current, loading: false, error: error.message })) }
  }, [])
  useEffect(() => { const timer = window.setTimeout(() => { void reload() }, 0); return () => window.clearTimeout(timer) }, [reload])
  return { ...state, reload }
}

export function CustomerDashboard() {
  const { cases, loading, error, reload } = useCases()
  const stats = useMemo(() => statsFromCases(cases), [cases])
  return <>
    <HeroBanner eyebrow="CUSTOMER PORTAL" title="Your disputes at a glance" description="Track your complaints and see where each case stands." action={<ButtonLink href="/customer/cases/new" primary><PortalIcon name="plus"/>Create New Dispute</ButtonLink>} dark/>
    <ErrorNotice error={error} retry={reload}/>
    {loading ? <LoadingNotice/> : <>
      <section className="portal-stats-grid customer-stats">
        <StatTile icon="file" label="Total disputes" value={stats.total} detail="All cases on your account"/>
        <StatTile icon="clock" label="Submitted" value={stats.submitted} detail="Waiting for initial review"/>
        <StatTile icon="search" label="Under investigation" value={stats.investigating} detail="In progress or under review"/>
        <StatTile icon="check" label="Resolved" value={stats.resolved} detail="Outcome confirmed"/>
      </section>
      <section className="portal-panel recent-complaints"><div className="portal-panel-heading"><div><h2>Recent complaints</h2><p>Your latest submissions and their current status.</p></div><ButtonLink href="/customer/cases">View all cases <PortalIcon name="arrow"/></ButtonLink></div><RecentCaseRows cases={[...cases].sort((a, b) => new Date(caseDate(b)) - new Date(caseDate(a)))}/></section>
    </>}
  </>
}

const CUSTOMER_FILTERS = [
  ['All statuses', ''], ['Submitted', 'SUBMITTED'], ['Under Review', 'UNDER_REVIEW'], ['Investigating', 'INVESTIGATING'], ['Escalated', 'ESCALATED'], ['Resolved', 'RESOLVED'], ['Closed', 'CLOSED'], ['Action Required', 'ACTION_REQUIRED'],
]

export function CustomerCases() {
  const { cases, loading, error, reload } = useCases()
  const [filter, setFilter] = useState('')
  const filtered = useMemo(() => filter ? cases.filter(item => String(caseStatus(item)).toUpperCase() === filter) : cases, [cases, filter])
  return <>
    <HeroBanner eyebrow="CUSTOMER PORTAL" title="My disputes" description="Review your submissions and see where each case stands." action={<ButtonLink href="/customer/cases/new" primary><PortalIcon name="plus"/>New dispute</ButtonLink>}/>
    <section className="portal-panel">
      <div className="portal-panel-heading case-history-heading"><div><h2>Case history</h2><p>{filtered.length} {filtered.length === 1 ? 'case' : 'cases'}</p></div></div>
      <div className="status-filter-row" role="group" aria-label="Filter by status">{CUSTOMER_FILTERS.map(([label, value]) => <button key={label} className={filter === value ? 'selected' : ''} onClick={() => setFilter(value)}>{label}</button>)}</div>
      <ErrorNotice error={error} retry={reload}/>
      {loading ? <LoadingNotice/> : <CaseTable cases={filtered} actions={item => `/customer/cases/${encodeURIComponent(caseIdOf(item))}`}/ >}
      {!loading && filtered.length > 0 && <div className="table-footnote">Showing {filtered.length} {filtered.length === 1 ? 'case' : 'cases'}</div>}
    </section>
  </>
}

const ISSUE_TYPES = [
  ['Payment deducted but order failed', 'PAYMENT_DEDUCTED_ORDER_FAILED'],
  ['Duplicate charge', 'DUPLICATE_CHARGE'],
  ['Refund not received', 'REFUND_NOT_RECEIVED'],
  ['Order not delivered', 'ORDER_NOT_DELIVERED'],
  ['Incorrect or damaged item', 'INCORRECT_OR_DAMAGED_ITEM'],
  ['Other transaction issue', 'OTHER'],
]

export function NewCustomerCase() {
  const [form, setForm] = useState({ subject: '', issueType: '', description: '', disputedAmount: '', currency: '', orderReference: '', transactionReference: '' })
  const [file, setFile] = useState(null)
  const [createdCase, setCreatedCase] = useState(null)
  const [busy, setBusy] = useState(false)
  const [uploadBusy, setUploadBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [evidence, setEvidence] = useState([])
  const [evidenceError, setEvidenceError] = useState('')
  function update(field) { return event => setForm(current => ({ ...current, [field]: event.target.value })) }

  async function submit(event) {
    event.preventDefault()
    setError(''); setSuccess('')
    if (Boolean(form.disputedAmount) !== Boolean(form.currency)) { setError('Enter both the disputed amount and its currency, or leave both blank.'); return }
    if (form.disputedAmount && Number(form.disputedAmount) < 0) { setError('Disputed amount cannot be negative.'); return }
    setBusy(true)
    try {
      const response = unwrap(await createCase({
        subject: form.subject.trim(), issueType: form.issueType, description: form.description.trim(),
        ...(form.disputedAmount ? { disputedAmount: Number(form.disputedAmount), currency: form.currency } : {}),
        ...(form.orderReference.trim() ? { orderReference: form.orderReference.trim() } : {}),
        ...(form.transactionReference.trim() ? { transactionReference: form.transactionReference.trim() } : {}),
      }))
      const item = response?.case ?? response
      setCreatedCase(item)
      setSuccess('Your dispute was submitted. Add evidence below or open the case to track it.')
      const id = caseIdOf(item)
      if (id) {
        try { setEvidence(asList(await listEvidence(id))) } catch { setEvidence([]) }
      }
    } catch (submitError) { setError(submitError.message) }
    finally { setBusy(false) }
  }

  async function attachEvidence(event) {
    event.preventDefault()
    const caseId = caseIdOf(createdCase)
    if (!caseId || !file) return
    setUploadBusy(true); setEvidenceError('')
    try {
      await uploadEvidence(caseId, file)
      setEvidence(asList(await listEvidence(caseId)))
      setFile(null)
    } catch (uploadError) { setEvidenceError(uploadError.message) }
    finally { setUploadBusy(false) }
  }

  async function removeEvidence(item) {
    const id = evidenceIdOf(item)
    const caseId = caseIdOf(createdCase)
    if (!id || !caseId || !window.confirm(`Delete ${evidenceName(item)} from this case?`)) return
    setUploadBusy(true); setEvidenceError('')
    try { await deleteEvidence(caseId, id); setEvidence(asList(await listEvidence(caseId))) }
    catch (removeError) { setEvidenceError(removeError.message) }
    finally { setUploadBusy(false) }
  }

  return <div className="customer-form-page">
    <section className="portal-form-hero"><h2>{createdCase ? 'Your dispute is submitted' : 'Submit a dispute'}</h2><p>Tell us what happened, then add evidence once you have a case reference.</p></section>
    <div className="form-layout-columns">
      <div className="form-main-column">
        <section className="portal-panel portal-form-panel"><div className="form-section-title"><h2>Complaint details</h2><p>Fields marked with an asterisk are required.</p></div>
          {error && <ErrorNotice error={error}/>}{success && <div className="portal-success" role="status">{success}{createdCase && <b> Case reference: {caseRef(createdCase)}</b>}</div>}
          {!createdCase && <form className="portal-form" onSubmit={submit}>
            <label>Complaint subject *<input required maxLength={160} value={form.subject} onChange={update('subject')} placeholder="e.g. Charged twice for one order"/></label>
            <label>Issue type *<select required value={form.issueType} onChange={update('issueType')}><option value="">Select an issue type</option>{ISSUE_TYPES.map(([label, value]) => <option value={value} key={value}>{label}</option>)}</select></label>
            <label>Description *<textarea required rows={5} maxLength={5000} value={form.description} onChange={update('description')} placeholder="Describe what happened and the outcome you expected."/></label>
            <div className="form-divider-title"><b>Transaction details</b><span/></div><p className="form-helper">Optional. If you enter an amount, choose its currency too.</p>
            <div className="portal-form-grid"><label>Disputed amount<input type="number" min="0" step="0.01" value={form.disputedAmount} onChange={update('disputedAmount')} placeholder="0.00"/></label><label>Currency<select value={form.currency} onChange={update('currency')}><option value="">Select a currency</option><option value="INR">INR – Indian Rupee</option><option value="USD">USD – US Dollar</option><option value="EUR">EUR – Euro</option><option value="GBP">GBP – Pound Sterling</option></select></label><label>Order reference<input value={form.orderReference} onChange={update('orderReference')} placeholder="e.g. ORD-12345" maxLength={120}/></label><label>Transaction reference<input value={form.transactionReference} onChange={update('transactionReference')} placeholder="e.g. TXN-12345" maxLength={120}/></label></div>
            <div className="form-actions"><ButtonLink href="/customer/dashboard">Cancel</ButtonLink><button className="portal-button primary" disabled={busy}>{busy ? 'Submitting…' : 'Submit dispute'}</button></div>
          </form>}
        </section>
        {createdCase && <section className="portal-panel evidence-panel"><div className="form-section-title"><h2>Evidence upload</h2><p>Attach a receipt, screenshot, or document to support your case.</p></div><div className="evidence-list">{evidence.map(item => <div className="evidence-row" key={evidenceIdOf(item)}><div><b>{evidenceName(item)}</b><span>{formatDateTime(item.uploadedAt ?? item.createdAt)}</span></div>{evidenceIdOf(item) && <div className="evidence-actions"><button className="portal-button compact" onClick={() => downloadEvidence(caseIdOf(createdCase), evidenceIdOf(item), evidenceName(item))}>Download</button><button className="portal-button compact danger" disabled={uploadBusy} onClick={() => removeEvidence(item)}>Delete</button></div>}</div>)}{!evidence.length && <p className="form-helper">No evidence has been uploaded yet.</p>}</div>{evidenceError && <ErrorNotice error={evidenceError}/>}<form onSubmit={attachEvidence} className="upload-form"><label>Choose a file<input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={event => setFile(event.target.files?.[0] ?? null)}/></label><small>PDF, JPG, JPEG, or PNG · Up to 10 MB per file</small><button className="portal-button primary" disabled={!file || uploadBusy || !caseIdOf(createdCase)}>{uploadBusy ? 'Attaching…' : 'Attach file'}</button></form><div className="form-actions"><ButtonLink href={`/customer/cases/${encodeURIComponent(caseIdOf(createdCase))}`} primary>View case details <PortalIcon name="arrow"/></ButtonLink><ButtonLink href="/customer/cases">Go to My Cases</ButtonLink></div></section>}
      </div>
      <aside className="portal-panel how-it-works"><h2>How it works</h2><ol><li><b>1</b><span>Describe the issue and include any relevant transaction details.</span></li><li><b>2</b><span>Submit the form to receive your case reference.</span></li><li><b>3</b><span>Attach supporting evidence and track progress in My Cases.</span></li></ol><p>Don’t include passwords, PINs, or full card numbers.</p></aside>
    </div>
  </div>
}

export function CustomerCaseDetail({ caseId }) {
  const [state, setState] = useState({ item: null, timeline: [], history: [], evidence: [], loading: true, error: '' })
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const load = useCallback(async () => {
    setState(current => ({ ...current, loading: true, error: '' }))
    try {
      const [caseResult, timelineResult, historyResult, evidenceResult] = await Promise.allSettled([getCase(caseId), getCaseTimeline(caseId), getCaseHistory(caseId), listEvidence(caseId)])
      if (caseResult.status === 'rejected') throw caseResult.reason
      const raw = unwrap(caseResult.value)
      const item = raw?.case ?? raw
      setState({ item, timeline: timelineResult.status === 'fulfilled' ? asList(timelineResult.value) : [], history: historyResult.status === 'fulfilled' ? asList(historyResult.value) : [], evidence: evidenceResult.status === 'fulfilled' ? asList(evidenceResult.value) : [], loading: false, error: '' })
    } catch (error) { setState(current => ({ ...current, loading: false, error: error.message })) }
  }, [caseId])
  useEffect(() => { const timer = window.setTimeout(() => { void load() }, 0); return () => window.clearTimeout(timer) }, [load])
  async function attach(event) {
    event.preventDefault(); if (!file) return
    setBusy(true); setActionError('')
    try { await uploadEvidence(caseId, file); setFile(null); await load() }
    catch (error) { setActionError(error.message) }
    finally { setBusy(false) }
  }
  async function remove(item) {
    const id = evidenceIdOf(item)
    if (!id || !window.confirm(`Delete ${evidenceName(item)} from this case?`)) return
    setBusy(true); setActionError('')
    try { await deleteEvidence(caseId, id); await load() }
    catch (error) { setActionError(error.message) }
    finally { setBusy(false) }
  }
  if (state.loading) return <LoadingNotice label="Loading case details…"/>
  if (state.error) return <ErrorNotice error={state.error} retry={load}/>
  const item = state.item || {}
  const events = [...state.timeline].sort((a, b) => new Date(eventDate(b)) - new Date(eventDate(a)))
  const history = [...state.history].sort((a, b) => new Date(eventDate(b)) - new Date(eventDate(a)))
  return <div className="case-detail-page"><a className="back-link" href="/customer/cases">← Back to My Cases</a>
    <section className="case-detail-hero"><div><p>Case reference: {caseRef(item)}</p><h2>{caseSubject(item)}</h2></div><div><span>Current status</span><StatusPill status={caseStatus(item)}/></div></section>
    <div className="case-detail-grid"><div className="case-detail-main">
      <section className="portal-panel detail-card"><h2>Complaint details</h2><dl className="detail-grid"><div><dt>Issue type</dt><dd>{caseType(item)}</dd></div><div><dt>Submitted</dt><dd>{formatDateTime(caseDate(item))}</dd></div><div><dt>Last case update</dt><dd>{formatDateTime(item.updatedAt ?? item.lastUpdatedAt)}</dd></div><div><dt>Disputed amount</dt><dd>{formatMoney(item.disputedAmount, item.currency || 'INR')}</dd></div><div><dt>Order reference</dt><dd>{item.orderReference || '—'}</dd></div><div><dt>Transaction reference</dt><dd>{item.transactionReference || '—'}</dd></div></dl><div className="detail-description"><b>Description</b><p>{caseDescription(item) || 'No description was provided.'}</p></div></section>
      <section className="portal-panel detail-card"><div className="portal-panel-heading"><h2>Uploaded evidence</h2><span>{state.evidence.length} {state.evidence.length === 1 ? 'file' : 'files'}</span></div>{state.evidence.length ? state.evidence.map(fileItem => <div className="evidence-row" key={evidenceIdOf(fileItem)}><div><b>{evidenceName(fileItem)}</b><span>{formatDateTime(fileItem.uploadedAt ?? fileItem.createdAt)}</span></div>{evidenceIdOf(fileItem) && <div className="evidence-actions"><button className="portal-button compact" onClick={() => downloadEvidence(caseId, evidenceIdOf(fileItem), evidenceName(fileItem))}>Download</button><button className="portal-button compact danger" disabled={busy} onClick={() => remove(fileItem)}>Delete</button></div>}</div>) : <p className="form-helper">No evidence has been uploaded for this case.</p>}<div className="detail-description upload-evidence-inline"><b>Upload more evidence</b><p>Add a receipt, screenshot, or another document to this case.</p>{actionError && <ErrorNotice error={actionError}/>}<form className="upload-form" onSubmit={attach}><label>Choose a file<input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={event => setFile(event.target.files?.[0] ?? null)}/></label><small>PDF, JPG, JPEG, or PNG · Up to 10 MB per file</small><button className="portal-button primary" disabled={!file || busy}>{busy ? 'Attaching…' : 'Attach file'}</button></form></div></section>
    </div><aside className="portal-panel timeline-card"><h2>Timeline &amp; status history</h2><p>Recorded case activity, most recent first.</p>{events.length ? <ol className="timeline-list">{events.map((event, index) => <li key={event.id ?? index}><b>{eventLabel(event)}</b><span>{formatDateTime(eventDate(event))}</span></li>)}</ol> : <div className="timeline-empty">Case opened <span>{formatDateTime(caseDate(item))}</span></div>}{history.length > 0 && <><hr/><h3>Status changes</h3><ol className="timeline-list">{history.map((event, index) => <li key={event.id ?? `h-${index}`}><b>{eventLabel(event)}</b><span>{formatDateTime(eventDate(event))}</span></li>)}</ol></>}{!history.length && <p className="timeline-no-updates">No status changes have been recorded for this case yet.</p>}</aside></div>
  </div>
}

export function CustomerProfile({ user }) {
  return <section className="portal-panel profile-panel"><h2>Your profile</h2><dl className="detail-grid"><div><dt>Full name</dt><dd>{user?.fullName || '—'}</dd></div><div><dt>Email address</dt><dd>{user?.email || '—'}</dd></div><div><dt>Account role</dt><dd>{user?.role || 'CUSTOMER'}</dd></div></dl></section>
}
