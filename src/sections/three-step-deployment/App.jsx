const steps = [
  {
    title: 'Select a service',
    description: 'Choose what you need to run your apps, APIs, agent logic, databases, cron jobs, and more.',
    illustration: 'https://assets.21st.dev/42nd/studio/87b69809cc7b638607d2c84e5ad20352224f214656bf870e974cb2585c55039c/step-1.svg',
    alt: 'Deploy static sites, web services, private services, workflows, background workers, cron jobs, databases, and more',
  },
  {
    title: 'Deploy your code',
    description: 'Just run mygit push. mygit syncs your SHA-1 objects and deploys on the right runtime.',
    illustration: 'https://assets.21st.dev/42nd/studio/87b69809cc7b638607d2c84e5ad20352224f214656bf870e974cb2585c55039c/step-2.svg',
    alt: 'Connect your code, run mygit push, and deploy in seconds.',
  },
  {
    title: 'mygit does the rest',
    description: 'Get instant networking, scaling, previews, deploys, rollbacks, and monitoring.',
    illustration: 'https://assets.21st.dev/42nd/studio/87b69809cc7b638607d2c84e5ad20352224f214656bf870e974cb2585c55039c/step-3.svg',
    alt: 'mygit automatically syncs your repositories and deploys Pages whenever you run mygit push.',
  },
];

export default function App() {
  return (
    <main>
      <section className="deployment-section" aria-labelledby="deployment-title">
        <h2 id="deployment-title">Click, click, done.</h2>
        <div className="steps">
          {steps.map((step, index) => (
            <article className="step" key={step.title}>
              <div className="step-copy">
                <div className="step-number">{index + 1}</div>
                <div className="step-description">
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </div>
              </div>
              <div className="illustration">
                <img src={step.illustration} alt={step.alt} />
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
