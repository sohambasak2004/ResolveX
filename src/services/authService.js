import { getAccessToken } from './sessionStorage.js'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://10.236.241.131:8080/api/v1').replace(/\/$/, '')

export const API_ENDPOINTS = {
  register: import.meta.env.VITE_AUTH_REGISTER_ENDPOINT || '/auth/register',
  login: import.meta.env.VITE_AUTH_LOGIN_ENDPOINT || '/auth/login',
  currentUser: import.meta.env.VITE_AUTH_CURRENT_USER_ENDPOINT || '/auth/me',
  cases: import.meta.env.VITE_CASES_ENDPOINT || '/cases',
  case: import.meta.env.VITE_CASE_ENDPOINT || '/cases/{caseId}',
  caseHistory: import.meta.env.VITE_CASE_HISTORY_ENDPOINT || '/cases/{caseId}/history',
  caseTimeline: import.meta.env.VITE_CASE_TIMELINE_ENDPOINT || '/cases/{caseId}/timeline',
  caseEvidence: import.meta.env.VITE_CASE_EVIDENCE_ENDPOINT || '/cases/{caseId}/evidence',
  evidenceFile: import.meta.env.VITE_EVIDENCE_FILE_ENDPOINT || '/cases/{caseId}/evidence/{evidenceId}',
  agentCases: import.meta.env.VITE_AGENT_CASES_ENDPOINT || '/agent/cases',
  agentCounts: import.meta.env.VITE_AGENT_COUNTS_ENDPOINT || '/agent/cases/counts',
  agentCasesPage: import.meta.env.VITE_AGENT_CASES_PAGE_ENDPOINT || '/agent/cases/page',
  agentCase: import.meta.env.VITE_AGENT_CASE_ENDPOINT || '/cases/agent/{caseId}',
  adminCases: import.meta.env.VITE_ADMIN_CASES_ENDPOINT || '/admin/cases',
  adminCounts: import.meta.env.VITE_ADMIN_COUNTS_ENDPOINT || '/admin/cases/counts',
  adminCase: import.meta.env.VITE_ADMIN_CASE_ENDPOINT || '/admin/cases/{caseId}',
  assignment: import.meta.env.VITE_CASE_ASSIGNMENT_ENDPOINT || '/cases/{caseId}/assign',
  assignments: import.meta.env.VITE_ASSIGNMENT_HISTORY_ENDPOINT || '/admin/cases/{caseId}/assignments',
  caseStatus: import.meta.env.VITE_CASE_STATUS_ENDPOINT || '/cases/{caseId}/status',
  aiSummary: import.meta.env.VITE_AI_SUMMARY_ENDPOINT || '/ai/cases/{caseId}/evidence/{evidenceId}/summary',
  supportAgents: import.meta.env.VITE_SUPPORT_AGENTS_ENDPOINT || '/admin/support-agents',
}

function resolveEndpoint(template, values = {}) {
  return Object.entries(values).reduce((path, [key, value]) => path.replace(`{${key}}`, encodeURIComponent(value)), template)
}

async function request(path, options = {}) {
  const headers = new Headers(options.headers || {})
  const token = getAccessToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers })
  } catch {
    throw new Error('Could not connect to ResolveX. Check that the backend is running and the API URL is correct.')
  }
  if (response.status === 204) return null
  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    const message = response.status === 409
      ? 'An account with this email already exists.'
      : response.status === 401
        ? path === API_ENDPOINTS.login ? 'Email or password is incorrect.' : 'Your session may have expired. Please sign in again.'
        : data.message || data.error || `Request failed (${response.status}).`
    const error = new Error(message)
    error.status = response.status
    throw error
  }
  if (options.responseType === 'blob') return response.blob()
  return response.json().catch(() => null)
}

const jsonBody = value => JSON.stringify(value)
const idPath = (template, caseId) => resolveEndpoint(template, { caseId })

export function registerUser({ fullName, email, password }) {
  return request(API_ENDPOINTS.register, { method: 'POST', body: jsonBody({ fullName, email, password }) })
}
export function loginUser({ email, password }) {
  return request(API_ENDPOINTS.login, { method: 'POST', body: jsonBody({ email, password }) })
}
export function getCurrentUser(token) {
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined
  return request(API_ENDPOINTS.currentUser, { headers })
}
export function listCases(params = {}) {
  const query = new URLSearchParams(params)
  const queryString = query.toString()
  return request(`${API_ENDPOINTS.cases}${queryString ? `?${queryString}` : ''}`)
}
export function createCase(payload) {
  return request(API_ENDPOINTS.cases, { method: 'POST', body: jsonBody(payload) })
}
export function getCase(caseId, { admin = false, agent = false } = {}) {
  if (admin) return request(idPath(API_ENDPOINTS.adminCase, caseId))
  if (agent) return request(idPath(API_ENDPOINTS.agentCase, caseId))
  return request(idPath(API_ENDPOINTS.case, caseId))
}
export function getCaseHistory(caseId) { return request(idPath(API_ENDPOINTS.caseHistory, caseId)) }
export function getCaseTimeline(caseId) { return request(idPath(API_ENDPOINTS.caseTimeline, caseId)) }
export function getAgentCases(params = {}) {
  const query = new URLSearchParams(params)
  const queryString = query.toString()
  const endpoint = queryString ? `${API_ENDPOINTS.agentCasesPage}?${queryString}` : API_ENDPOINTS.agentCases
  return request(endpoint)
}
export function getAgentCounts() { return request(API_ENDPOINTS.agentCounts) }
export function getAdminCases(params = {}) {
  const query = new URLSearchParams(params)
  const queryString = query.toString()
  return request(`${API_ENDPOINTS.adminCases}${queryString ? `?${queryString}` : ''}`)
}
export function getAdminCounts() { return request(API_ENDPOINTS.adminCounts) }
export function assignCase(caseId, supportAgentId, note) {
  return request(idPath(API_ENDPOINTS.assignment, caseId), { method: 'PATCH', body: jsonBody({ supportAgentId, note }) })
}
export function getAssignmentHistory(caseId) { return request(idPath(API_ENDPOINTS.assignments, caseId)) }
export function updateCaseStatus(caseId, targetStatus, note) {
  return request(idPath(API_ENDPOINTS.caseStatus, caseId), { method: 'PATCH', body: jsonBody({ targetStatus, note }) })
}
export function getSupportAgents() { return request(API_ENDPOINTS.supportAgents) }
export function listEvidence(caseId) { return request(idPath(API_ENDPOINTS.caseEvidence, caseId)) }
export function uploadEvidence(caseId, file) {
  const allowed = /\.(pdf|jpe?g|png)$/i.test(file?.name || '')
  if (!allowed) throw new Error('Choose a PDF, JPG, JPEG, or PNG file.')
  if (file.size > 10 * 1024 * 1024) throw new Error('Evidence files must be 10 MB or smaller.')
  const body = new FormData()
  body.append('file', file)
  return request(idPath(API_ENDPOINTS.caseEvidence, caseId), { method: 'POST', body })
}
export async function downloadEvidence(caseId, evidenceId, filename = 'evidence') {
  const blob = await request(resolveEndpoint(API_ENDPOINTS.evidenceFile, { caseId, evidenceId }), { responseType: 'blob' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
export function deleteEvidence(caseId, evidenceId) {
  return request(resolveEndpoint(API_ENDPOINTS.evidenceFile, { caseId, evidenceId }), { method: 'DELETE' })
}
export function generateAiSummary(caseId, evidenceId) {
  return request(resolveEndpoint(API_ENDPOINTS.aiSummary, { caseId, evidenceId }), { method: 'POST' })
}
