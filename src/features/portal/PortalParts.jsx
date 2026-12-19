import { PortalIcon } from './PortalShell.jsx'
import { caseDate, caseRef, caseStatus, caseSubject, caseType, formatDate, statusLabel } from './portalHelpers.js'

export function HeroBanner({ eyebrow, title, description, action, dark = false }) {
  return <section className={`portal-hero ${dark ? 'dark' : ''}`}><div><p>{eyebrow}</p><h2>{title}</h2><span>{description}</span></div>{action && <div className="portal-hero-action">{action}</div>}<div className="hero-network" aria-hidden="true"><i/><i/><i/><i/><i/><b/><b/></div></section>
}

export function ButtonLink({ href, children, primary = false, ...props }) {
  return <a className={`portal-button ${primary ? 'primary' : ''}`} href={href} {...props}>{children}</a>
}

export function StatusPill({ status }) {
  const normalized = String(status || 'SUBMITTED').toLowerCase().replaceAll('_', '-')
  return <span className={`status-pill status-${normalized}`}>{statusLabel(status)}</span>
}

export function StatTile({ icon, label, value, detail }) {
  return <article className="portal-stat"><span className="portal-stat-icon"><PortalIcon name={icon}/></span><span className="portal-stat-label">{label}</span><strong>{value ?? 0}</strong><small>{detail}</small></article>
}

export function ErrorNotice({ error, retry }) {
  if (!error) return null
  return <div className="portal-error" role="alert"><span>{error}</span>{retry && <button className="portal-button" onClick={retry}>Try again</button>}</div>
}

export function EmptyNotice({ title, message }) {
  return <div className="portal-empty"><span className="portal-empty-icon"><PortalIcon name="file" size={24}/></span><h3>{title}</h3><p>{message}</p></div>
}

export function LoadingNotice({ label = 'Loading your cases…' }) { return <div className="portal-loading" role="status">{label}</div> }

export function CaseTable({ cases, actions = false, onViewLabel = 'View case' }) {
  if (!cases.length) return <EmptyNotice title="No disputes found" message="Cases will appear here after they have been submitted."/>
  return <div className="portal-table-wrap"><table className="portal-table"><thead><tr><th>Case reference</th><th>Subject</th><th>Issue type</th><th>Status</th><th>Submitted</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{cases.map(item => <tr key={String(item.caseId ?? item.id ?? item.caseReference)}><td className="case-ref-cell">{caseRef(item)}</td><td>{caseSubject(item)}</td><td>{caseType(item)}</td><td><StatusPill status={caseStatus(item)}/></td><td>{formatDate(caseDate(item))}</td><td>{actions && <a className="portal-button compact" href={actions(item)}>{onViewLabel}<PortalIcon name="arrow" size={15}/></a>}</td></tr>)}</tbody></table></div>
}

export function RecentCaseRows({ cases }) {
  if (!cases.length) return <EmptyNotice title="No complaints yet" message="Your latest submissions and their current status will appear here."/>
  return <div className="recent-case-list">{cases.slice(0, 5).map(item => <a className="recent-case-row" href={`/customer/cases/${encodeURIComponent(item.caseId ?? item.id ?? item.caseReference)}`} key={String(item.caseId ?? item.id ?? item.caseReference)}><div><b>{caseRef(item)}</b><span>{caseSubject(item)}</span></div><span>{caseType(item)}</span><StatusPill status={caseStatus(item)}/><span>{formatDate(caseDate(item))}</span><span className="portal-button compact">View details <PortalIcon name="arrow" size={15}/></span></a>)}</div>
}
