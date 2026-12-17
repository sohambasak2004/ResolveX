import Brand from './Brand.jsx'
import NetworkIllustration from './NetworkIllustration.jsx'

export default function BrandPanel() {
  return (
    <section className="brand-panel">
      <Brand/>
      <div className="brand-copy">
        <p className="eyebrow">CLARITY AT EVERY STEP</p>
        <h1>Resolve disputes.<br/>Build trust.</h1>
        <p className="brand-description">A smarter, more transparent way to manage customer<br className="desktop-break"/> disputes and resolutions.</p>
      </div>
      <NetworkIllustration/>
      <div className="trust-notes"><span><i/>Secure by design</span><span><i/>AI-assisted review</span></div>
    </section>
  )
}
