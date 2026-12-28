import React from 'react';

const services = [
  ['web services', '#8a05ff'], ['Postgres databases', '#009e7a'],
  ['cron jobs', '#d67f2e'], ['workflows', '#f680ff'],
  ['static sites', '#0088e5'], ['background jobs', '#c29800'],
  ['key value stores', '#e96770'], ['private services', '#5dc70a'],
  ['WebSockets', '#8a05ff'], ['edge caches', '#009e7a'],
  ['isolated environments', '#d67f2e'],
];

export default function App() {
  return (
    <main className="hosting-section" aria-labelledby="hosting-heading">
      <div className="glow" aria-hidden="true" />
      <div className="content">
        <h2 id="hosting-heading">Deploy apps and agents<br />with <span className="gradient-text">zero ops</span></h2>
        <div className="feature-grid">
          <article className="hosting-card">
            <h3>Intuitive hosting and private networking for{' '}
              {services.map(([name,color]) => <span key={name} style={{color}}>{name}, </span>)}
            </h3>
            <div className="fade" aria-hidden="true" />
          </article>
          <article className="preview-card">
            <div className="description">
              <div>
                <h3>Full-stack previews for every pull request</h3>
                <p>Iterate quickly with ephemeral previews of your entire application architecture for every change.</p>
              </div>
              <a className="docs-link" href="https://render.com/docs/preview-environments">Preview environment docs </a>
            </div>
            <img className="diagram" src="https://assets.21st.dev/42nd/studio/83208a574c130a5ffbb423ffc1e019267a8efc0c5a47d522bc30bf19193a4eed/diagram.svg" alt="A pull request with passing checks connected to a preview environment with web, API, database, and workflow services available." />
          </article>
        </div>
      </div>
    </main>
  );
}
