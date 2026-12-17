const paths = {
  person: <><circle cx="12" cy="8" r="3.5"/><path d="M5.5 20c.4-3.8 2.6-5.8 6.5-5.8s6.1 2 6.5 5.8"/></>,
  case: <path d="M4 7h16v11H4zM8 7V4h8v3M4 11h16M10 11v2h4v-2"/>,
  plus: <path d="M12 4v16M4 12h16"/>,
  list: <path d="M6 6h13M6 12h13M6 18h13"/>,
  check: <path d="m5 12 4.5 4.5L19 7"/>,
  shield: <><path d="M12 3 5 6v5c0 4.7 2.8 8.2 7 10 4.2-1.8 7-5.3 7-10V6l-7-3Z"/><path d="m9 12 2 2 4-4"/></>,
}

export default function AppIcon({ name }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true">{paths[name] || paths.shield}</svg>
}
