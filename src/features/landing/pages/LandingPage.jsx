import '../../../styles/landing.css'

const features = [
  { icon: '▤', title: 'Easy Complaint Submission', text: 'Tell us what happened in a guided, straightforward form. Add supporting details when you are ready.' },
  { icon: '✳', title: 'AI-Assisted Investigation', text: 'ResolveX organizes the evidence and helps the right teams review your complaint with clarity and consistency.' },
  { icon: '◫', title: 'Transparent Resolution Tracking', text: 'See where your case stands, what has been reviewed and what happens next, without chasing for updates.' },
]

const steps = [
  { number: '01', title: 'Submit Complaint', text: 'Share the issue and the transaction details that matter.' },
  { number: '02', title: 'Investigation', text: 'Evidence is organized and reviewed by the appropriate team.' },
  { number: '03', title: 'Resolution', text: 'Receive a clear outcome and a complete record of your case.' },
]

function Brand() {
  return <a className="landing-brand" href="/" aria-label="ResolveX home"><span className="landing-brand-mark">R</span><span>Resolve<span>X</span></span></a>
}

function CasePreview() {
  return (
    <div className="case-preview" aria-label="Example dispute resolution dashboard">
      <div className="preview-window">
        <div className="preview-topbar"><span className="preview-dot"/><span className="preview-line short"/><span className="preview-chip">◈ &nbsp;SECURE</span></div>
        <div className="preview-content">
          <div className="preview-document"><span className="doc-icon">▤</span><div className="preview-lines"><i/><i/><i/></div><div className="preview-note"><i/><i/><span/></div></div>
          <div className="preview-status"><span className="status-check">✓</span><div className="preview-lines"><i/><i/><i/><i/></div></div>
        </div>
      </div>
      <div className="preview-float float-top"><span className="float-icon">▰</span><div className="preview-lines"><i/><i/></div></div>
      <div className="preview-float float-bottom"><span className="float-success">✓</span><span><b>Resolution confirmed</b><small>Case update received</small></span></div>
    </div>
  )
}

function LandingPage() {
  return (
    <main className="landing-page">
      <header className="landing-header">
        <Brand/>
        <nav className="landing-nav" aria-label="Main navigation"><a href="#home">Home</a><a href="/login">My Cases</a></nav>
        <a className="landing-signin" href="/login">Sign In</a>
      </header>

      <section className="landing-hero" id="home">
        <div className="hero-copy">
          <span className="hero-eyebrow"><i/> FAIR OUTCOMES, CLEARLY EXPLAINED</span>
          <h1>Resolve your disputes.<br/><span>Track every step.</span></h1>
          <p>Report payment, refund, delivery and transaction-related problems in one secure place. ResolveX helps you submit the details clearly and stay informed from review to resolution.</p>
          <div className="hero-actions"><a className="button-primary" href="/signup">Submit a Complaint <span>→</span></a><a className="button-secondary" href="/login">Track My Case</a></div>
          <div className="hero-assurances"><span>♧ &nbsp;Secure and confidential</span><span>◉ &nbsp;Updates at every stage</span></div>
        </div>
        <CasePreview/>
      </section>

      <section className="feature-section" id="features">
        <div className="section-heading"><p className="section-kicker">BUILT AROUND YOUR CASE</p><h2>A clearer path to resolution</h2><p>Everything you need to raise an issue, understand the review and follow the outcome.</p></div>
        <div className="feature-grid">{features.map(feature => <article className="feature-card" key={feature.title}><span className="feature-icon">{feature.icon}</span><h3>{feature.title}</h3><p>{feature.text}</p></article>)}</div>
      </section>

      <section className="steps-section" id="how-it-works">
        <div className="section-heading centered"><p className="section-kicker">HOW RESOLVEX WORKS</p><h2>From issue to outcome in three steps</h2></div>
        <div className="steps-grid">{steps.map(step => <article className="step-card" key={step.number}><span className="step-number">{step.number}</span><h3>{step.title}</h3><p>{step.text}</p></article>)}</div>
        <a className="button-primary steps-cta" href="/signup">Start a complaint <span>→</span></a>
      </section>

      <footer className="landing-footer"><Brand/><nav aria-label="Footer navigation"><a href="#home">Home</a><a href="/login">My Cases</a><a href="/login">Sign In</a></nav><small>© 2026 ResolveX. Secure dispute resolution.</small></footer>
    </main>
  )
}

export default LandingPage
