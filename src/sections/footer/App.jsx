import data from './footer-data.json';

function LinkGroup({ title, links }) {
  return (
    <section className="link-group" aria-label={title}>
      <h2>{title}</h2>
      <ul>
        {links.map(({ text, href }) => (
          <li key={text}>
            <a href={href}>{text}</a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function App() {
  return (
    <footer className="render-footer">
      <div className="footer-grid">
        <div className="tiles" aria-hidden="true">
          {data.tiles.map((tile, i) => (
            <div
              key={i}
              className="tile"
              style={{ gridColumn: tile.col, '--tile-row': tile.row }}
              dangerouslySetInnerHTML={{ __html: tile.svg }}
            />
          ))}
        </div>
        <nav className="footer-panel" aria-label="Footer">
          <div className="columns">
            {data.columns.map((groups, i) => (
              <div className="column" key={i}>
                {groups.map((group) => (
                  <LinkGroup key={group.title} {...group} />
                ))}
              </div>
            ))}
          </div>
        </nav>
      </div>
      <div className="footer-bottom">
        <ul className="social-links">
          {[
            ['GitHub', 'https://github.com/rxut-04'],
            ['Docs', '#docs'],
            ['Dashboard', '#dashboard'],
          ].map(([text, href]) => (
            <li key={text}>
              <a href={href}>
                <span>{text}</span>
              </a>
            </li>
          ))}
        </ul>
        <span>© mygit 2026</span>
      </div>
    </footer>
  );
}
