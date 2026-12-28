const features = [
  ['Private networking', 'Keep internal traffic off the public internet without VPC complexity.'],
  ['Built-in DDoS protection', 'Protect every service from attacks without extra configuration or add-ons.'],
  ['Managed compliance', 'Meet SOC 2 Type 2, HIPAA, ISO 27001, and GDPR requirements without overhead.'],
  ['Audit controls', 'Built-in audit logging and monitoring for platform events.'],
  ['Encryption at rest', 'Minimum AES-256 encryption for databases, backups, and secrets.'],
  ['Unique user identification', 'Control services and resources with role-based access control.'],
];
function Arrow() {
  return <svg width="10" height="20" viewBox="0 0 10 20" fill="currentColor" aria-hidden="true">{[[6,9],[4,7],[2,5],[4,11],[2,13]].map(([x,y])=><rect key={`${x}-${y}`} x={x} y={y} width="2" height="2" />)}</svg>;
}
function ActionLink({href, primary, children}) {
  return <a className={`action ${primary ? 'primary' : 'secondary'}`} href={href}><span className="fill"/><span className="label">{children}</span><Arrow/></a>;
}
export default function App() {
  return <main><section className="security" aria-labelledby="security-heading">
    <div className="corner-grid" aria-hidden="true">{[[12,1],[13,1],[14,1],[15,1],[16,1],[13,2],[14,2],[15,2],[16,2],[15,3],[16,3],[16,4]].map(([col,row])=><i key={`${col}-${row}`} style={{gridColumn:col,gridRow:row}}/>)}</div>
    <div className="content">
      <h2 id="security-heading">{'Stay secure and\nresilient by default'}</h2>
      <p className="intro">Build products, not compliance.</p>
      <div className="features">{features.map(([title,description],i)=><article key={title}><img src={`https://assets.21st.dev/42nd/studio/c749f4ef3fb5d02690152df5e6e141d7cba579e454cc9fa301b7c42054213dc7/assets/icon-${i}.svg`} alt={title} width="40" height="40"/><h3>{title}</h3><p>{description}</p></article>)}</div>
      <div className="actions"><ActionLink primary href="https://render.com/security">Trust center</ActionLink><ActionLink href="https://render.com/features/hipaa">HIPAA on Render</ActionLink></div>
    </div>
  </section></main>;
}
