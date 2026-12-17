import AppIcon from './AppIcon.jsx'

export default function PasswordField({ label, value, onChange, visible, onToggle, autoComplete, placeholder }) {
  return (
    <label>{label}
      <span className="password-wrap">
        <input type={visible ? 'text' : 'password'} autoComplete={autoComplete} value={value} placeholder={placeholder} onChange={onChange}/>
        <button className="eye" type="button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={onToggle}>
          <span aria-hidden="true">{visible ? '◉' : '◉̸'}</span>
        </button>
      </span>
    </label>
  )
}
