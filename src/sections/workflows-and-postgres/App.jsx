const features = [
  {
    title: 'Durable, long-running workflows as code',
    description: 'Deploy reliable agents and background processes at scale, without wiring up queues, workers, and retry logic.',
    label: 'Workflow docs',
    href: 'https://render.com/docs/workflows',
    image: 'https://assets.21st.dev/42nd/studio/ba6ca63f47d45f95b82f9e869999111fa9128554380f744d78e788bdfd08cfe9/assets/workflows.png',
  },
  {
    title: 'Enterprise-grade Postgres databases',
    description: 'Deploy fully-managed databases with point-in-time recovery, read replicas, and high availability.',
    label: 'Postgres docs',
    href: 'https://render.com/docs/postgresql',
    image: 'https://assets.21st.dev/42nd/studio/ba6ca63f47d45f95b82f9e869999111fa9128554380f744d78e788bdfd08cfe9/assets/postgres.svg',
  },
];

export function FeatureCard({ title, description, label, href, image }) {
  return (
    <article className="feature-card">
      <div className="feature-copy">
        <div className="feature-description">
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
        <a className="docs-link" href={href}>{label}</a>
      </div>
      <div className="feature-illustration">
        <img src={image} alt="" />
      </div>
    </article>
  );
}

export default function App() {
  return (
    <main className="section-shell">
      <section className="section-border" aria-label="Workflows and Postgres">
        <div className="features-grid">
          {features.map(feature => <FeatureCard key={feature.label} {...feature} />)}
        </div>
      </section>
    </main>
  );
}
