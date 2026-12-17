import AppIcon from './AppIcon.jsx'

export default function NetworkIllustration() {
  return (
    <div className="network" aria-hidden="true">
      <svg className="network-lines" viewBox="0 0 620 360" preserveAspectRatio="none">
        <path d="M310 180H80M310 180H540M310 180V35M310 180V325M80 90l230 90m0 0 230-90M80 270l230-90m0 0 230 90"/>
        <path className="dash" d="M80 180h460M310 35v290"/>
        <circle cx="80" cy="180" r="5"/><circle cx="540" cy="180" r="5"/>
        <circle cx="310" cy="35" r="5"/><circle cx="310" cy="325" r="5"/>
      </svg>
      <span className="net-node node-top"><AppIcon name="case"/></span>
      <span className="net-node node-left"><AppIcon name="list"/></span>
      <span className="net-node node-right"><AppIcon name="plus"/></span>
      <span className="net-node node-bottom"><AppIcon name="plus"/></span>
      <span className="net-node node-user"><AppIcon name="person"/></span>
      <span className="net-node node-small"><AppIcon name="check"/></span>
      <span className="net-center"><span><AppIcon name="check"/></span></span>
    </div>
  )
}
