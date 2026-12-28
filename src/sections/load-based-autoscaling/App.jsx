import React from 'react';

export default function App() {
  return <main className="section-frame">
    <section className="autoscaling" aria-labelledby="autoscaling-title">
      <div className="copy">
        <div>
          <h1 id="autoscaling-title">Load-based autoscaling that handles 100x traffic bursts and beyond</h1>
          <p>Keep your workloads running smoothly through viral moments, seasonal spikes, and launch days.</p>
        </div>
        <a className="docs-link" href="https://render.com/docs/scaling">Autoscaling docs</a>
      </div>
      <div className="graphic" aria-label="Compute capacity scaling with traffic">
        <img src="https://assets.21st.dev/42nd/studio/42d874d54edf13e696337f2aa1fc1205ec66108b3e153545a97dff7de127e329/chart.svg" alt="" />
        <div className="compute-plan"><span>Compute plan:</span><br/>64 CPU<br/>512GB RAM</div>
      </div>
    </section>
  </main>;
}
