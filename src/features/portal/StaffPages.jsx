import { useCallback, useEffect, useMemo, useState } from 'react'
import { assignCase, downloadEvidence, generateAiSummary, getAdminCases, getAdminCounts, getAgentCases, getAgentCounts, getAssignmentHistory, getCase, getCaseTimeline, getSupportAgents, listEvidence, updateCaseStatus } from '../../services/authService.js'
import { asList, caseDate, caseDescription, caseIdOf, caseRef, caseStatus, caseSubject, caseType, countValue, eventDate, eventLabel, evidenceIdOf, evidenceName, formatDate, formatDateTime, formatMoney, getPageInfo, statusLabel, unwrap } from './portalHelpers.js'
import { ButtonLink, EmptyNotice, ErrorNotice, HeroBanner, LoadingNotice, StatTile, StatusPill } from './PortalParts.jsx'
import { PortalIcon } from './PortalShell.jsx'

const STATUS_OPTIONS = [
  ['Submitted', 'SUBMITTED'], ['Under review', 'UNDER_REVIEW'], ['Investigating', 'INVESTIGATING'], ['In progress', 'IN_PROGRESS'], ['Action required', 'ACTION_REQUIRED'], ['Escalated', 'ESCALATED'], ['Resolved', 'RESOLVED'], ['Rejected', 'REJECTED'], ['Closed', 'CLOSED'],
]

function countRows(source) {
  const counts = unwrap(source) || {}
  const rows = counts.statusCounts ?? counts.casesByStatus ?? counts.countsByStatus ?? counts.byStatus ?? counts
  if (Array.isArray(rows)) return rows.map(row => ({ status: row.status ?? row.name ?? 'Other', count: Number(row.count ?? row.total ?? 0) }))
  return Object.entries(rows).filter(([, value]) => typeof value === 'number').map(([status, count]) => ({ status, count }))
}

function CountBars({ source, statuses }) {
  const rows = countRows(source)
  const max = Math.max(1, ...rows.map(row => row.count))
  return <div className="count-bars">{statuses.map(([label, code]) => {
    const value = rows.find(row => String(row.status).toUpperCase() === code)?.count ?? 0
    return <div className="count-bar-row" key={code}><div><span>{label}</span><b>{value}</b></div><i><span style={{ width: `${Math.max(value ? 5 : 0, value / max * 100)}%` }}/></i></div>
  })}</div>
}

function listCounts(counts, keys) { return countValue(unwrap(counts), keys) }

function transitionsForAgent(item) {
  const configured = item.allowedTransitions ?? item.allowedStatuses ?? item.validNextStatuses
  if (Array.isArray(configured)) return configured.map(option => {
    const code = typeof option === 'string' ? option : option.targetStatus ?? option.status ?? option.value
    const label = typeof option === 'string' ? statusLabel(option) : option.label ?? statusLabel(code)
    return [label, code]
  }).filter(([, code]) => code)
  const current = String(caseStatus(item)).toUpperCase()
  const allowed = {
    SUBMITTED: ['UNDER_REVIEW', 'INVESTIGATING', 'ACTION_REQUIRED', 'ESCALATED'],
    UNDER_REVIEW: ['INVESTIGATING', 'IN_PROGRESS', 'ACTION_REQUIRED', 'ESCALATED', 'RESOLVED', 'REJECTED'],
    INVESTIGATING: ['IN_PROGRESS', 'ACTION_REQUIRED', 'ESCALATED', 'RESOLVED', 'REJECTED'],
    IN_PROGRESS: ['UNDER_REVIEW', 'ACTION_REQUIRED', 'ESCALATED', 'RESOLVED', 'REJECTED'],
    ACTION_REQUIRED: ['UNDER_REVIEW', 'INVESTIGATING', 'ESCALATED'],
  }[current] || []
  return STATUS_OPTIONS.filter(([, code]) => allowed.includes(code))
}

export function AgentDashboard() {
  const [state, setState] = useState({ counts: null, cases: [], loading: true, error: '' })
  const load = useCallback(async () => {
    setState(current => ({ ...current, loading: true, error: '' }))
    const [counts, cases] = await Promise.allSettled([getAgentCounts(), getAgentCases()])
    if (counts.status === 'rejected' && cases.status === 'rejected') { setState({ counts: null, cases: [], loading: false, error: counts.reason.message }); return }
    setState({ counts: counts.status === 'fulfilled' ? unwrap(counts.value) : null, cases: cases.status === 'fulfilled' ? asList(cases.value) : [], loading: false, error: cases.status === 'rejected' ? cases.reason.message : '' })
  }, [])
  useEffect(() => { const timer = window.setTimeout(() => { void load() }, 0); return () => window.clearTimeout(timer) }, [load])
  const counts = state.counts || {}
  const cases = state.cases
  const workload = counts.statusCounts ?? counts.casesByStatus ?? counts.countsByStatus ?? counts
  const pending = listCounts(counts, ['pendingEvidence', 'actionRequired', 'ACTION_REQUIRED'])
  return <>
    <HeroBanner eyebrow="SUPPORT AGENT" title="Agent dashboard" description="Track your assigned disputes, follow up on evidence, and move cases through review." dark/>
    <ErrorNotice error={state.error} retry={load}/>
    {state.loading ? <LoadingNotice label="Loading your assigned cases…"/> : <>
      <section className="portal-stats-grid staff-stats"><StatTile icon="file" label="Total assigned" value={listCounts(counts, ['totalAssigned', 'totalCases', 'assignedCases', 'total']) || cases.length} detail="Cases currently assigned to you"/><StatTile icon="clock" label="Open cases" value={listCounts(counts, ['openCases', 'open', 'inProgress'])} detail="Awaiting a final decision"/><StatTile icon="bell" label="Pending evidence" value={pending} detail="Customer action is required"/><StatTile icon="flag" label="Escalated cases" value={listCounts(counts, ['escalatedCases', 'escalated', 'ESCALATED'])} detail="Flagged for further review"/></section>
      <div className="staff-dashboard-grid"><section className="portal-panel"><div className="portal-panel-heading"><div><h2>Recently assigned cases</h2><p>{cases.length} {cases.length === 1 ? 'case' : 'cases'} in this view</p></div><ButtonLink href="/agent/cases">Assigned queue <PortalIcon name="arrow"/></ButtonLink></div>{cases.length ? cases.slice(0, 6).map(item => <a key={caseIdOf(item)} className="staff-case-row" href={`/agent/cases/${encodeURIComponent(caseIdOf(item))}`}><div><b className="case-ref-text">{caseRef(item)}</b><strong>{caseSubject(item)}</strong><span>{caseType(item)} · Assigned {formatDate(caseDate(item))}</span></div><StatusPill status={caseStatus(item)}/><span className="portal-button compact">Investigate <PortalIcon name="arrow" size={15}/></span></a>) : <EmptyNotice title="No assigned cases" message="Cases assigned to you will appear here."/>}</section>
        <section className="portal-panel"><div className="portal-panel-heading"><div><h2>Cases by status</h2><p>Select a status to filter your queue.</p></div></div><CountBars source={workload} statuses={STATUS_OPTIONS.filter(([, code]) => ['SUBMITTED', 'IN_PROGRESS', 'ACTION_REQUIRED', 'UNDER_REVIEW', 'ESCALATED', 'RESOLVED', 'REJECTED'].includes(code))}/></section></div>
    </>}
  </>
}

export function AgentQueue() {
  const [cases, setCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const load = useCallback(async () => {
    setLoading(true); setError('')
    try { setCases(asList(await getAgentCases({ page: 0, size: 50, ...(status ? { status } : {}) }))) }
    catch (loadError) { setError(loadError.message) }
    finally { setLoading(false) }
  }, [status])
  useEffect(() => { const timer = window.setTimeout(() => { void load() }, 0); return () => window.clearTimeout(timer) }, [load])
  const filtered = useMemo(() => cases.filter(item => `${caseRef(item)} ${caseSubject(item)} ${caseType(item)}`.toLowerCase().includes(search.toLowerCase())), [cases, search])
  return <><HeroBanner eyebrow="SUPPORT OPERATIONS" title="Assigned queue" description="Work only on cases currently assigned to you."/><section className="portal-panel queue-panel"><div className="portal-panel-heading"><div><h2>Assigned cases</h2><p>{filtered.length} cases in this view</p></div></div><div className="queue-filters"><label>Search<input value={search} onChange={event => setSearch(event.target.value)} placeholder="Case number or subject"/></label><label>Status<select value={status} onChange={event => setStatus(event.target.value)}><option value="">All statuses</option>{STATUS_OPTIONS.map(([label, code]) => <option key={code} value={code}>{label}</option>)}</select></label></div><ErrorNotice error={error} retry={load}/>{loading ? <LoadingNotice/> : filtered.length ? <div className="staff-queue-list">{filtered.map(item => <a href={`/agent/cases/${encodeURIComponent(caseIdOf(item))}`} key={caseIdOf(item)} className="staff-case-row"><div><b className="case-ref-text">{caseRef(item)}</b><strong>{caseSubject(item)}</strong><span>{caseType(item)} · Submitted {formatDate(caseDate(item))}</span></div><StatusPill status={caseStatus(item)}/><span className="portal-button compact">Open case <PortalIcon name="arrow" size={15}/></span></a>)}</div> : <EmptyNotice title="No cases match these filters" message="Try another status or search phrase."/>}</section></>
}

function dataBlock(value) {
  if (value === null || value === undefined || value === '') return 'No result available yet.'
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  const preferred = ['classification', 'issueType', 'confidence', 'summary', 'recommendedAction', 'outcome', 'result', 'status', 'rationale', 'message', 'text']
  const parts = preferred.filter(key => value[key] !== undefined && value[key] !== null).map(key => `${statusLabel(key)}: ${typeof value[key] === 'object' ? JSON.stringify(value[key]) : value[key]}`)
  return parts.length ? parts.join(' · ') : JSON.stringify(value)
}

export function AgentCaseWorkspace({ caseId }) {
  const [state, setState] = useState({ item: null, timeline: [], evidence: [], loading: true, error: '' })
  const [targetStatus, setTargetStatus] = useState('')
  const [note, setNote] = useState('')
  const [evidenceRequest, setEvidenceRequest] = useState('')
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [actionSuccess, setActionSuccess] = useState('')
  const [aiSummary, setAiSummary] = useState(null)
  const [aiBusy, setAiBusy] = useState(false)
  const load = useCallback(async () => {
    setState(current => ({ ...current, loading: true, error: '' }))
    const [caseResult, timeline, evidence] = await Promise.allSettled([getCase(caseId, { agent: true }), getCaseTimeline(caseId), listEvidence(caseId)])
    if (caseResult.status === 'rejected') { setState(current => ({ ...current, loading: false, error: caseResult.reason.message })); return }
    const raw = unwrap(caseResult.value)
    setState({ item: raw?.case ?? raw, timeline: timeline.status === 'fulfilled' ? asList(timeline.value) : [], evidence: evidence.status === 'fulfilled' ? asList(evidence.value) : [], loading: false, error: '' })
  }, [caseId])
  useEffect(() => { const timer = window.setTimeout(() => { void load() }, 0); return () => window.clearTimeout(timer) }, [load])
  async function statusAction(event) {
    event.preventDefault(); setActionError(''); setActionSuccess('')
    if (!targetStatus || !note.trim()) { setActionError('Choose a status and enter a note.'); return }
    setBusy(true)
    try { await updateCaseStatus(caseId, targetStatus, note.trim()); setActionSuccess('Case status updated.'); setTargetStatus(''); setNote(''); await load() }
    catch (error) { setActionError(error.message) }
    finally { setBusy(false) }
  }
  async function requestEvidence(event) {
    event.preventDefault(); setActionError(''); setActionSuccess('')
    if (!evidenceRequest.trim()) { setActionError('Describe the evidence the customer should provide.'); return }
    setBusy(true)
    try { await updateCaseStatus(caseId, 'ACTION_REQUIRED', evidenceRequest.trim()); setActionSuccess('Evidence request sent and case marked Action Required.'); setEvidenceRequest(''); await load() }
    catch (error) { setActionError(error.message) }
    finally { setBusy(false) }
  }
  async function createSummary(evidenceId) {
    setAiBusy(true); setActionError('')
    try { setAiSummary(unwrap(await generateAiSummary(caseId, evidenceId))) }
    catch (error) { setActionError(error.message) }
    finally { setAiBusy(false) }
  }
  if (state.loading) return <LoadingNotice label="Loading case investigation…"/>
  if (state.error) return <ErrorNotice error={state.error} retry={load}/>
  const item = state.item || {}
  const allowedTransitions = transitionsForAgent(item)
  const events = [...state.timeline].sort((a, b) => new Date(eventDate(b)) - new Date(eventDate(a)))
  const results = [
    ['Classification result', item.classificationResult ?? item.classification],
    ['Extracted evidence information', item.evidenceExtraction ?? item.extractedEvidence ?? item.evidenceResult],
    ['Transaction verification result', item.transactionVerification ?? item.verificationResult ?? item.verification],
    ['AI resolution recommendation', item.resolutionRecommendation ?? item.recommendation],
    ['AI-generated case summary', aiSummary ?? item.caseSummary ?? item.summary],
  ]
  return <div className="case-detail-page staff-workspace"><a className="back-link" href="/agent/cases">← Back to assigned queue</a><section className="case-detail-hero dark"><div><p>{caseRef(item)}</p><h2>{caseSubject(item)}</h2><span>Case investigation workspace</span></div><div><span>Current status</span><StatusPill status={caseStatus(item)}/></div></section>
    {actionError && <ErrorNotice error={actionError}/>} {actionSuccess && <div className="portal-success">{actionSuccess}</div>}
    <div className="case-detail-grid staff-detail-grid"><div className="case-detail-main"><section className="portal-panel detail-card"><h2>Customer complaint</h2><p className="complaint-description">{caseDescription(item)}</p><dl className="detail-grid"><div><dt>Issue type</dt><dd>{caseType(item)}</dd></div><div><dt>Submitted</dt><dd>{formatDateTime(caseDate(item))}</dd></div><div><dt>Assigned</dt><dd>{formatDateTime(item.assignedAt)}</dd></div><div><dt>Last updated</dt><dd>{formatDateTime(item.updatedAt ?? item.lastUpdatedAt)}</dd></div><div><dt>Disputed amount</dt><dd>{formatMoney(item.disputedAmount, item.currency || 'INR')}</dd></div><div><dt>Order reference</dt><dd>{item.orderReference || '—'}</dd></div><div><dt>Transaction reference</dt><dd>{item.transactionReference || '—'}</dd></div></dl></section>
      <section className="portal-panel detail-card"><div className="portal-panel-heading"><div><h2>Evidence viewer</h2><p>{state.evidence.length} {state.evidence.length === 1 ? 'file' : 'files'}</p></div></div>{state.evidence.length ? state.evidence.map(file => <div className="evidence-row" key={evidenceIdOf(file)}><div><b>{evidenceName(file)}</b><span>{formatDateTime(file.uploadedAt ?? file.createdAt)}</span></div>{evidenceIdOf(file) && <button className="portal-button compact" onClick={() => downloadEvidence(caseId, evidenceIdOf(file), evidenceName(file))}>Download</button>}</div>) : <p className="form-helper">No evidence has been uploaded to this case.</p>}</section>
      <section className="portal-panel detail-card"><div className="portal-panel-heading"><div><h2>Investigation results</h2><p>Saved analysis and verification results for this case.</p></div></div><div className="investigation-results">{results.map(([label, value]) => <article key={label}><b>{label}</b><p>{dataBlock(value)}</p></article>)}</div>{state.evidence.length > 0 && <div className="summary-action"><p>Generate an integrated case summary from an evidence file.</p><div>{state.evidence.map(file => evidenceIdOf(file) && <button key={evidenceIdOf(file)} className="portal-button" disabled={aiBusy} onClick={() => createSummary(evidenceIdOf(file))}>{aiBusy ? 'Generating…' : `Summarize ${evidenceName(file)}`}</button>)}</div></div>}<p className="form-helper">Classification, extraction, verification and recommendation results appear when supplied by the backend. The frontend does not call the Python agent service directly.</p></section>
      <section className="portal-panel detail-card"><h2>Case timeline</h2>{events.length ? <ol className="timeline-list">{events.map((event, index) => <li key={event.id ?? index}><b>{eventLabel(event)}</b><span>{formatDateTime(eventDate(event))}</span></li>)}</ol> : <p className="form-helper">No timeline activity is available.</p>}</section>
    </div><aside className="case-detail-side"><section className="portal-panel workflow-panel"><h2>Workflow actions</h2><p>Only valid moves for the current status are available.</p><form onSubmit={statusAction}><label>Move case to<select value={targetStatus} onChange={event => setTargetStatus(event.target.value)}><option value="">Choose a status</option>{allowedTransitions.map(([label, code]) => <option key={code} value={code}>{label}</option>)}</select></label><label>Decision note<textarea rows={3} value={note} onChange={event => setNote(event.target.value)} placeholder="Explain the status change"/></label><button className="portal-button primary" disabled={busy || !allowedTransitions.length}>{busy ? 'Updating…' : 'Update status'}</button></form><hr/><form onSubmit={requestEvidence}><label>What evidence should the customer provide?<textarea rows={3} value={evidenceRequest} onChange={event => setEvidenceRequest(event.target.value)} placeholder="Describe the information or document needed"/></label><button className="portal-button primary" disabled={busy}>{busy ? 'Sending…' : 'Request additional evidence'}</button><small>Posts the request on the case and marks it Action Required.</small></form></section>
      <section className="portal-panel timeline-card"><h2>Case timeline</h2>{events.length ? <ol className="timeline-list">{events.slice(0, 8).map((event, index) => <li key={event.id ?? index}><b>{eventLabel(event)}</b><span>{formatDateTime(eventDate(event))}</span></li>)}</ol> : <p className="form-helper">No timeline activity is available.</p>}</section>
      <section className="portal-panel workflow-panel"><h2>Internal notes</h2><p>Private to support staff. Customers cannot see these notes.</p><div className="unsupported-feature"><b>Not connected yet</b><span>The supplied API contract does not include an internal notes endpoint.</span></div></section></aside></div>
  </div>
}

const ADMIN_STATUS_FILTERS = [['All statuses', ''], ['Open cases', 'OPEN'], ...STATUS_OPTIONS]

export function AdminDashboard() {
  const [state, setState] = useState({ counts: null, cases: [], loading: true, error: '' })
  const load = useCallback(async () => {
    setState(current => ({ ...current, loading: true, error: '' }))
    const [counts, cases] = await Promise.allSettled([getAdminCounts(), getAdminCases({ page: 0, size: 10 })])
    if (counts.status === 'rejected' && cases.status === 'rejected') { setState({ counts: null, cases: [], loading: false, error: counts.reason.message }); return }
    setState({ counts: counts.status === 'fulfilled' ? unwrap(counts.value) : null, cases: cases.status === 'fulfilled' ? asList(cases.value) : [], loading: false, error: cases.status === 'rejected' ? cases.reason.message : '' })
  }, [])
  useEffect(() => { const timer = window.setTimeout(() => { void load() }, 0); return () => window.clearTimeout(timer) }, [load])
  const counts = state.counts || {}
  const workloads = counts.agentWorkloads ?? counts.agentWorkload ?? counts.workloads ?? []
  return <>
    <HeroBanner eyebrow="CASE OPERATIONS" title="Admin dashboard" description="Monitor platform cases, check agent workload, and see what needs attention." dark/>
    <ErrorNotice error={state.error} retry={load}/>
    {state.loading ? <LoadingNotice label="Loading platform overview…"/> : <>
      <section className="portal-stats-grid admin-stats"><StatTile icon="file" label="Total platform cases" value={listCounts(counts, ['totalCases', 'total', 'totalPlatformCases'])} detail="Across all statuses"/><StatTile icon="clock" label="Open cases" value={listCounts(counts, ['openCases', 'open', 'inProgress'])} detail="Awaiting a final decision"/><StatTile icon="check" label="Resolved cases" value={listCounts(counts, ['resolvedCases', 'resolved', 'RESOLVED'])} detail="Completed with a resolution"/><StatTile icon="user" label="Unassigned cases" value={listCounts(counts, ['unassignedCases', 'unassigned'])} detail="No support agent assigned"/></section>
      <div className="admin-dashboard-grid"><section className="portal-panel"><div className="portal-panel-heading"><div><h2>Cases by status</h2><p>Select a status to open its case queue.</p></div></div><CountBars source={counts.statusCounts ?? counts.casesByStatus ?? counts.countsByStatus ?? counts} statuses={STATUS_OPTIONS.filter(([, code]) => code !== 'CLOSED')}/></section><section className="portal-panel"><div className="portal-panel-heading"><div><h2>Agent workload</h2><p>Open cases currently assigned to each support agent.</p></div></div>{Array.isArray(workloads) && workloads.length ? <div className="workload-list">{workloads.map((agent, index) => <div key={agent.supportAgentId ?? agent.agentId ?? agent.id ?? index}><span>{agent.fullName ?? agent.name ?? agent.email ?? 'Support agent'}</span><b>{agent.openCases ?? agent.openCount ?? agent.totalOpen ?? 0} open</b></div>)}</div> : <div className="unsupported-feature"><b>Workload data unavailable</b><span>The admin workload response did not include agent workload rows.</span></div>}</section></div>
      <section className="portal-panel"><div className="portal-panel-heading"><div><h2>Recent platform activity</h2><p>The latest case submissions and updates.</p></div><ButtonLink href="/admin/cases">All cases <PortalIcon name="arrow"/></ButtonLink></div>{state.cases.length ? <div className="admin-activity-list">{state.cases.slice(0, 6).map(item => <a href={`/admin/cases/${encodeURIComponent(caseIdOf(item))}`} key={caseIdOf(item)}><div><b>{caseSubject(item)}</b><span>{caseRef(item)} · {formatDateTime(caseDate(item))}</span></div><StatusPill status={caseStatus(item)}/></a>)}</div> : <EmptyNotice title="No platform cases" message="Newly submitted cases will appear here."/>}</section>
    </>}
  </>
}

export function AdminCases() {
  const [items, setItems] = useState([])
  const [pageInfo, setPageInfo] = useState({ page: 0, totalPages: 1, totalElements: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [assignment, setAssignment] = useState('')
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const page = 0
  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const params = { page, size: 10, ...(status && status !== 'OPEN' ? { status } : {}) }
      const response = await getAdminCases(params)
      setItems(asList(response)); setPageInfo(getPageInfo(response))
    } catch (loadError) { setError(loadError.message) }
    finally { setLoading(false) }
  }, [status])
  useEffect(() => { const timer = window.setTimeout(() => { void load() }, 0); return () => window.clearTimeout(timer) }, [load])
  const filtered = useMemo(() => items.filter(item => {
    const matchesText = `${caseRef(item)} ${caseSubject(item)} ${caseType(item)}`.toLowerCase().includes(query.toLowerCase())
    const matchesAssignment = !assignment || (assignment === 'UNASSIGNED' ? !item.supportAgentId && !item.assignedAgentId && !item.assignedTo : (item.supportAgentId ?? item.assignedAgentId ?? item.assignedTo?.id) === assignment)
    const matchesOpen = status !== 'OPEN' || !['RESOLVED', 'REJECTED', 'CLOSED'].includes(String(caseStatus(item)).toUpperCase())
    return matchesText && matchesAssignment && matchesOpen
  }), [items, query, assignment, status])
  return <><HeroBanner eyebrow="CASE OPERATIONS" title="All cases" description="Search the platform queue, review case status, and assign work to support agents."/><section className="portal-panel admin-queue-panel"><div className="portal-panel-heading"><div><h2>Case queue</h2><p>{pageInfo.totalElements || filtered.length} cases in this view</p></div></div><form className="admin-filters" onSubmit={event => { event.preventDefault(); setQuery(search.trim()) }}><label>Search<input value={search} onChange={event => setSearch(event.target.value)} placeholder="Case number or subject"/></label><label>Status<select value={status} onChange={event => setStatus(event.target.value)}>{ADMIN_STATUS_FILTERS.map(([label, code]) => <option key={label} value={code}>{label}</option>)}</select></label><label>Assignment<select value={assignment} onChange={event => setAssignment(event.target.value)}><option value="">All assignments</option><option value="UNASSIGNED">Unassigned</option>{[...new Map(items.map(item => { const person = item.supportAgent ?? item.assignedAgent ?? item.assignedTo; return [person?.id ?? item.supportAgentId ?? item.assignedAgentId, person?.fullName ?? person?.name ?? person?.email] }).filter(([id, name]) => id && name)).entries()].map(([id, name]) => <option value={id} key={id}>{name}</option>)}</select></label><button className="portal-button primary" type="submit">Filter</button><button className="portal-button" type="button" onClick={() => { setSearch(''); setQuery(''); setStatus(''); setAssignment('') }}>Clear</button></form><ErrorNotice error={error} retry={load}/>{loading ? <LoadingNotice label="Loading platform cases…"/> : filtered.length ? <div className="admin-case-list">{filtered.map(item => { const person = item.supportAgent ?? item.assignedAgent ?? item.assignedTo; return <article key={caseIdOf(item)} className="admin-case-row"><div className="admin-case-summary"><a href={`/admin/cases/${encodeURIComponent(caseIdOf(item))}`}>{caseSubject(item)}</a><StatusPill status={caseStatus(item)}/><span>{caseRef(item)} · {caseType(item)}</span><small>Updated {formatDate(item.updatedAt ?? item.lastUpdatedAt ?? caseDate(item))}</small></div><div className="admin-case-assign"><span>Assigned agent: <b>{person?.fullName ?? person?.name ?? person?.email ?? 'Unassigned'}</b></span><small>Manage this case assignment in case oversight.</small><ButtonLink href={`/admin/cases/${encodeURIComponent(caseIdOf(item))}`}>Open case <PortalIcon name="arrow" size={15}/></ButtonLink></div></article> })}</div> : <EmptyNotice title="No cases match these filters" message="Change your filters and try again."/>}{pageInfo.totalPages > 1 && <p className="form-helper">Showing page {pageInfo.page + 1} of {pageInfo.totalPages}. Pagination is available through the API; this queue currently loads the first page.</p>}</section></>
}

export function AdminCaseOversight({ caseId }) {
  const [state, setState] = useState({ item: null, timeline: [], evidence: [], assignments: [], agents: [], loading: true, error: '', agentError: '' })
  const [assignedAgent, setAssignedAgent] = useState('')
  const [assignNote, setAssignNote] = useState('')
  const [status, setStatus] = useState('')
  const [statusNote, setStatusNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [actionMessage, setActionMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const load = useCallback(async () => {
    setState(current => ({ ...current, loading: true, error: '' }))
    const [caseResult, timeline, evidence, assignments, agents] = await Promise.allSettled([getCase(caseId, { admin: true }), getCaseTimeline(caseId), listEvidence(caseId), getAssignmentHistory(caseId), getSupportAgents()])
    if (caseResult.status === 'rejected') { setState(current => ({ ...current, loading: false, error: caseResult.reason.message })); return }
    const raw = unwrap(caseResult.value); const item = raw?.case ?? raw
    const agentRows = agents.status === 'fulfilled' ? asList(agents.value) : []
    const person = item.supportAgent ?? item.assignedAgent ?? item.assignedTo
    setAssignedAgent(person?.id ?? person?.supportAgentId ?? item.supportAgentId ?? item.assignedAgentId ?? '')
    setState({ item, timeline: timeline.status === 'fulfilled' ? asList(timeline.value) : [], evidence: evidence.status === 'fulfilled' ? asList(evidence.value) : [], assignments: assignments.status === 'fulfilled' ? asList(assignments.value) : [], agents: agentRows, loading: false, error: '', agentError: agents.status === 'rejected' ? agents.reason.message : '' })
  }, [caseId])
  useEffect(() => { const timer = window.setTimeout(() => { void load() }, 0); return () => window.clearTimeout(timer) }, [load])
  async function saveAssignment(event) {
    event.preventDefault(); setActionError(''); setActionMessage('')
    if (!assignedAgent || !assignNote.trim()) { setActionError('Choose an enabled support agent and add an assignment note.'); return }
    setBusy(true)
    try { await assignCase(caseId, assignedAgent, assignNote.trim()); setActionMessage('Support agent assignment saved.'); setAssignNote(''); await load() }
    catch (error) { setActionError(error.message) }
    finally { setBusy(false) }
  }
  async function saveStatus(event) {
    event.preventDefault(); setActionError(''); setActionMessage('')
    if (!status || !statusNote.trim()) { setActionError('Choose a status and enter a note.'); return }
    setBusy(true)
    try { await updateCaseStatus(caseId, status, statusNote.trim()); setActionMessage(`Case marked ${statusLabel(status)}.`); setStatus(''); setStatusNote(''); await load() }
    catch (error) { setActionError(error.message) }
    finally { setBusy(false) }
  }
  if (state.loading) return <LoadingNotice label="Loading case oversight…"/>
  if (state.error) return <ErrorNotice error={state.error} retry={load}/>
  const item = state.item || {}
  const events = [...state.timeline].sort((a, b) => new Date(eventDate(b)) - new Date(eventDate(a)))
  return <div className="admin-case-detail-page"><HeroBanner eyebrow="CASE OPERATIONS" title="Case oversight" description={caseRef(item)} dark/><a className="back-link" href="/admin/cases">← Back to all cases</a>{actionError && <ErrorNotice error={actionError}/>} {actionMessage && <div className="portal-success">{actionMessage}</div>}
    <div className="admin-oversight-grid"><div className="admin-case-main"><section className="portal-panel detail-card"><div className="portal-panel-heading"><div><h2>Case details</h2><p><b>{caseSubject(item)}</b> <StatusPill status={caseStatus(item)}/></p></div></div><dl className="detail-grid"><div><dt>Customer</dt><dd>{item.customerName ?? item.customer?.fullName ?? item.fullName ?? '—'}{(item.customerEmail ?? item.customer?.email ?? item.email) && <span>{item.customerEmail ?? item.customer?.email ?? item.email}</span>}</dd></div><div><dt>Category</dt><dd>{caseType(item)}</dd></div><div><dt>Submitted</dt><dd>{formatDateTime(caseDate(item))}</dd></div><div><dt>Last updated</dt><dd>{formatDateTime(item.updatedAt ?? item.lastUpdatedAt)}</dd></div><div><dt>Disputed amount</dt><dd>{formatMoney(item.disputedAmount, item.currency || 'INR')}</dd></div><div><dt>Order reference</dt><dd>{item.orderReference || '—'}</dd></div><div><dt>Transaction reference</dt><dd>{item.transactionReference || '—'}</dd></div></dl><div className="detail-description"><b>Description</b><p>{caseDescription(item) || 'No description was provided.'}</p></div></section>
      <section className="portal-panel detail-card"><h2>Evidence</h2>{state.evidence.length ? state.evidence.map(file => <div className="evidence-row" key={evidenceIdOf(file)}><div><b>{evidenceName(file)}</b><span>{formatDateTime(file.uploadedAt ?? file.createdAt)}</span></div>{evidenceIdOf(file) && <button className="portal-button compact" onClick={() => downloadEvidence(caseId, evidenceIdOf(file), evidenceName(file))}>Download</button>}</div>) : <p className="form-helper">No evidence files are available.</p>}</section>
      <section className="portal-panel detail-card"><h2>Investigation results</h2><p className="form-helper">This workspace displays saved backend results; it does not run AI investigations automatically.</p><div className="investigation-results">{[['Classification', item.classificationResult ?? item.classification], ['Evidence extraction', item.evidenceExtraction ?? item.extractedEvidence], ['Transaction verification', item.transactionVerification ?? item.verificationResult], ['Resolution recommendation', item.resolutionRecommendation], ['Case summary', item.caseSummary ?? item.summary]].map(([label, value]) => <article key={label}><b>{label}</b><p>{dataBlock(value)}</p></article>)}</div></section>
      <section className="portal-panel timeline-card"><h2>Operational timeline</h2>{events.length ? <ol className="timeline-list">{events.map((event, index) => <li key={event.id ?? index}><b>{eventLabel(event)}</b><span>{formatDateTime(eventDate(event))}</span></li>)}</ol> : <p className="form-helper">No case activity is available.</p>}</section></div>
      <aside className="admin-case-side"><section className="portal-panel workflow-panel"><h2>Manage case</h2><form onSubmit={saveAssignment}><label>Support agent<select value={assignedAgent} onChange={event => setAssignedAgent(event.target.value)}><option value="">Unassigned</option>{state.agents.map(agent => <option key={agent.supportAgentId ?? agent.id ?? agent.userId} value={agent.supportAgentId ?? agent.id ?? agent.userId}>{agent.fullName ?? agent.name ?? agent.email ?? 'Support agent'}</option>)}</select></label>{state.agentError && <div className="inline-api-note">Support agent directory unavailable: {state.agentError}</div>}<label>Assignment note<textarea rows={2} value={assignNote} onChange={event => setAssignNote(event.target.value)} placeholder="Why is this case being assigned?"/></label><button className="portal-button" disabled={busy || !state.agents.length}>{busy ? 'Saving…' : 'Save assignment'}</button></form><hr/><form onSubmit={saveStatus}><label>Case status<select value={status} onChange={event => setStatus(event.target.value)}><option value="">Choose a status</option>{STATUS_OPTIONS.map(([label, code]) => <option key={code} value={code}>{label}</option>)}</select></label><label>Status note<textarea rows={2} value={statusNote} onChange={event => setStatusNote(event.target.value)} placeholder="Record the reason for this decision"/></label><button className="portal-button primary" disabled={busy}>{busy ? 'Saving…' : 'Save status'}</button><small>Approval policy is enforced by Spring Boot when a status update is submitted.</small></form></section>
      <section className="portal-panel timeline-card"><h2>Assignment history</h2>{state.assignments.length ? <ol className="timeline-list">{state.assignments.map((event, index) => <li key={event.id ?? index}><b>{event.assignedAgentName ?? event.supportAgentName ?? eventLabel(event)}</b><span>{event.note || event.previousAgentName || ''}</span><span>{formatDateTime(eventDate(event))}</span></li>)}</ol> : <p className="form-helper">No assignment changes have been recorded.</p>}</section></aside>
    </div>
  </div>
}
