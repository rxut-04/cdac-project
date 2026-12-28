import React from 'react';

export default function App() {
  return (
    <main>
      <section className="monitoring" aria-labelledby="monitoring-title">
        <div className="copy">
          <div>
            <h1 id="monitoring-title">Integrated logs and monitoring for builds, deploys and live services</h1>
            <p>See critical metrics for all of your Render infrastructure from day zero, and stream telemetry to external tools.</p>
          </div>
          <a className="docs-link" href="https://render.com/docs/service-metrics">Observability docs</a>
        </div>
        <div className="illustration">
          <img src="https://assets.21st.dev/42nd/studio/9501657a30ad926ab809275f4967426f6a2775d78a64d8f4f845945d8abbc0cb/illustration.svg" alt="Log entries alongside a memory usage chart" />
        </div>
      </section>
    </main>
  );
}
