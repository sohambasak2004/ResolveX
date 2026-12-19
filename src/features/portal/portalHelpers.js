export function unwrap(value) {
  return value?.data ?? value?.result ?? value
}

export function asList(value) {
  const unwrapped = unwrap(value)
  if (Array.isArray(unwrapped)) return unwrapped
  if (Array.isArray(unwrapped?.content)) return unwrapped.content
  if (Array.isArray(unwrapped?.items)) return unwrapped.items
  if (Array.isArray(unwrapped?.cases)) return unwrapped.cases
  if (Array.isArray(unwrapped?.records)) return unwrapped.records
  for (const key of ['timeline', 'history', 'statusHistory', 'evidence', 'assignments', 'supportAgents', 'agents']) {
    if (Array.isArray(unwrapped?.[key])) return unwrapped[key]
  }
  return []
}

export function caseIdOf(item) {
  return item?.caseId ?? item?.id ?? item?.caseUuid ?? item?.uuid ?? item?.reference ?? item?.caseReference ?? ''
}

export function caseRef(item) {
  return item?.caseReference ?? item?.reference ?? item?.caseNumber ?? item?.caseId ?? item?.id ?? 'Case reference pending'
}

export function caseSubject(item) {
  return item?.subject ?? item?.title ?? item?.complaintSubject ?? 'Untitled dispute'
}

export function caseDescription(item) {
  return item?.description ?? item?.complaintDescription ?? ''
}

export function caseStatus(item) {
  return item?.status ?? item?.caseStatus ?? item?.currentStatus ?? 'SUBMITTED'
}

export function statusLabel(status = '') {
  return String(status).toLowerCase().replaceAll('_', ' ').replace(/\b\w/g, char => char.toUpperCase())
}

export function caseDate(item) {
  return item?.submittedAt ?? item?.createdAt ?? item?.submissionDate ?? item?.createdDate ?? ''
}

export function caseType(item) {
  return item?.issueType ?? item?.category ?? item?.issueCategory ?? '—'
}

export function caseKey(item) {
  return String(caseIdOf(item) || caseRef(item))
}

export function formatDate(value, options = {}) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? String(value) : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', ...options }).format(date)
}

export function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? String(value) : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(date) + ' UTC'
}

export function formatMoney(amount, currency = 'INR') {
  if (amount === null || amount === undefined || amount === '') return '—'
  const numeric = Number(amount)
  if (!Number.isFinite(numeric)) return `${amount} ${currency}`
  try { return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(numeric) }
  catch { return `${numeric.toFixed(2)} ${currency}` }
}

export function normalizedUser(value) {
  return value?.user ?? value?.data?.user ?? value?.data ?? value ?? {}
}

export function getRole(user) {
  return String(user?.role ?? user?.authorities?.[0]?.authority ?? 'CUSTOMER').toUpperCase().replace(/^ROLE_/, '')
}

export function getHomeForRole(role) {
  if (role === 'ADMIN') return '/admin/dashboard'
  if (role === 'SUPPORT_AGENT') return '/agent/dashboard'
  return '/customer/dashboard'
}

export function eventLabel(event) {
  return event?.description ?? event?.note ?? event?.event ?? event?.action ?? event?.statusLabel ?? (event?.status ? statusLabel(event.status) : 'Case activity')
}

export function eventDate(event) {
  return event?.createdAt ?? event?.timestamp ?? event?.changedAt ?? event?.eventTime ?? event?.occurredAt ?? ''
}

export function evidenceIdOf(item) {
  return item?.evidenceId ?? item?.id ?? item?.fileId ?? item?.uuid ?? ''
}

export function evidenceName(item) {
  return item?.fileName ?? item?.originalFileName ?? item?.name ?? item?.filename ?? 'Evidence file'
}

export function getPageInfo(value) {
  const data = unwrap(value)
  return { page: data?.number ?? data?.page ?? 0, totalPages: data?.totalPages ?? data?.pageCount ?? 1, totalElements: data?.totalElements ?? data?.totalCount ?? data?.count ?? asList(value).length }
}

export function statsFromCases(cases) {
  const statuses = cases.map(item => caseStatus(item).toUpperCase())
  return {
    total: cases.length,
    submitted: statuses.filter(status => status === 'SUBMITTED').length,
    investigating: statuses.filter(status => ['UNDER_REVIEW', 'INVESTIGATING', 'IN_PROGRESS'].includes(status)).length,
    resolved: statuses.filter(status => ['RESOLVED', 'CLOSED'].includes(status)).length,
  }
}

export function countValue(counts, keys) {
  for (const key of keys) {
    if (counts?.[key] !== undefined) return counts[key]
    const lower = key.toLowerCase()
    if (counts?.[lower] !== undefined) return counts[lower]
  }
  return 0
}
