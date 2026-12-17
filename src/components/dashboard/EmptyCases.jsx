import DashboardIcon from './DashboardIcon.jsx'

export default function EmptyCases({ onNewDispute }) {
  return (
    <section className="recent-cases">
      <h2>Recent Cases</h2>
      <div className="empty-cases">
        <span className="empty-case-icon"><DashboardIcon name="file"/></span>
        <h3>No disputes yet</h3>
        <p>When you report a payment, refund, delivery or<br className="desktop-break"/> transaction problem, you can follow every step of it here.</p>
        <button className="dashboard-primary-button" onClick={onNewDispute}><DashboardIcon name="plus"/>New Dispute</button>
      </div>
    </section>
  )
}
