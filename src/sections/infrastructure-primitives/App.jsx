import React from 'react';

const primitives = [
 ['Native language runtimes', 'High-performance environments for nearly every popular framework.'],
 ['Infrastructure as code', 'Define, deploy, and version your entire architecture with a single YAML file.'],
 ['Isolated environments', 'Prevent non-production environments from accessing production services.'],
 ['Object storage', 'Store and retrieve files from your services with lightweight SDKs.', true],
 ['Redis-compatible Key Value', 'Low-latency in-memory storage ideal for shared caches and job queues.'],
 ['WebSockets', 'Build real-time features with long-lived, bi-direction streaming.'],
 ['Edge caching', 'Serve static assets faster with caching powered by Render’s global CDN.'],
 ['Fully-managed TLS', 'Free TLS certificates for every domain, including wildcards.'],
];

export default function App() {
 return <main><section className="infrastructure" aria-labelledby="infrastructure-title"><div className="section-content">
  <h2 id="infrastructure-title">{'Intuitive infrastructure, \ndesigned for builders '}</h2>
  <p className="intro">Ship software faster with integrated primitives that just work.</p>
  <div className="primitives">{primitives.map(([title, description, soon], index) => <article className="primitive" key={title}>
   <img className="primitive-icon" src={`https://assets.21st.dev/42nd/studio/f9bfbf7a4a43543e28aa5ad14f40854af427fa0209402dc4dc31ce7fd74ced6d/assets/icon-${index}.svg`} alt={title} width="24" height="24" />
   <div className="primitive-content"><div className="primitive-heading"><h3>{title}</h3>{soon && <span className="badge"><span>Coming Soon</span></span>}</div><p>{description}</p></div>
  </article>)}</div>
 </div></section></main>;
}
