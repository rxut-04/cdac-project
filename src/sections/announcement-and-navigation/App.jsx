import React, { useState, useEffect, useRef } from 'react';
import { ElevenLabsOrb } from '@/components/ui/elevenlabs-orb';

const item = (label, path, badge) => ({ label, path, badge });

const menus = {
  Platform: {
    cards: [item('Workspace Overview', '#dashboard')],
    groups: [
      [
        'Core Git & Cloud',
        [
          item('Byte-Compatible Git', '#docs'),
          item('Python CLI (mygit)', '#docs'),
          item('Pages Auto-Deploy', '#dashboard'),
          item('Redis Session & Cache', '#docs'),
          item('gRPC + Kafka Events', '#docs'),
        ],
      ],
      [
        'Collaboration',
        [
          item('AI Code Reviewer', '#dashboard', 'AI'),
          item('WebRTC Video Rooms', '#dashboard', 'Live'),
          item('Excalidraw Whiteboards', '#dashboard'),
          item('Repo AI Assistant', '#dashboard'),
          item('Pull Requests & Issues', '#dashboard'),
        ],
      ],
    ],
  },
  Developers: {
    cards: [
      { ...item('Docs', '#docs'), desc: 'Learn how to install the mygit CLI and deploy' },
      { ...item('AI Assistant', '#dashboard'), desc: 'Review PRs and chat with your codebase' },
    ],
    groups: [
      ['Get started', [item('CLI Quickstart', '#docs'), item('Create Account', '#signup')]],
      ['Resources', [item('Dashboard', '#dashboard'), item('Sign In', '#login')]],
    ],
  },
};

const order = ['Platform', 'Developers', 'Docs', 'Dashboard'];

function Arrow({ down = false }) {
  return down ? (
    <svg viewBox="0 0 15 9" width="12" height="9" className="chevron">
      <path fill="currentColor" d="M0 0h3v3h3v3h3V3h3V0h3v3h-3v3H9v3H6V6H3V3H0z" />
    </svg>
  ) : (
    <svg viewBox="0 0 10 20" width="14" height="14" className="arrow">
      <path fill="currentColor" d="M2 5h2v2h2v2h2v2H6v2H4v2H2v-2h2v-2h2V9H4V7H2z" />
    </svg>
  );
}

function NavLink({ label, path, className = '', onClick }) {
  return (
    <a className={'text-link ' + className} href={path} onClick={onClick}>
      <span className="highlight">
        <span>{label}</span>
      </span>
    </a>
  );
}

function MenuContent({ name, onNavigate }) {
  const m = menus[name];
  return (
    <div className="menu-content">
      {m.cards && (
        <div className={'cards ' + (name === 'Platform' ? 'overview' : '')}>
          {m.cards.map((c) => (
            <a
              key={c.label}
              className="card"
              href={c.path}
              onClick={(e) => onNavigate && onNavigate(e, c.path)}
            >
              <div className="card-title">
                {c.label}
                <Arrow />
              </div>
              {c.desc && <div className="description">{c.desc}</div>}
            </a>
          ))}
        </div>
      )}
      <div className="columns">
        {m.groups.map(([title, links]) => (
          <div key={title}>
            {title && <div className="group-title">{title}</div>}
            <ul>
              {links.map((l) => (
                <li key={l.label}>
                  <NavLink
                    {...l}
                    onClick={(e) => onNavigate && onNavigate(e, l.path)}
                  />
                  {l.badge && <span className="badge">{l.badge}</span>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App({ onSignIn, onSignUp, onDashboard }) {
  const [active, setActive] = useState(null);
  const [mobile, setMobile] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const header = useRef(null);

  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape') {
        setActive(null);
        setMobile(false);
        setExpanded(null);
      }
    };
    const click = (e) => {
      if (!header.current?.contains(e.target)) setActive(null);
    };
    window.addEventListener('keydown', key);
    window.addEventListener('pointerdown', click);
    return () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('pointerdown', click);
    };
  }, []);

  const handleNav = (e, path) => {
    if (path === '#login' && onSignIn) {
      e.preventDefault();
      onSignIn();
    } else if (path === '#signup' && onSignUp) {
      e.preventDefault();
      onSignUp();
    } else if (path === '#dashboard' && onDashboard) {
      e.preventDefault();
      onDashboard();
    } else if (path === '#docs') {
      e.preventDefault();
      window.location.hash = 'docs';
    }
    setActive(null);
    setMobile(false);
  };

  return (
    <section id="announcement-navigation">
      <div className="announcement">
        <p>mygit v2 is live: Byte-compatible Git, AI Code Reviews, WebRTC Calls &amp; Polyglot Cloud.</p>
        <a href="#docs" onClick={(e) => handleNav(e, '#docs')}>
          Read docs
        </a>
      </div>
      <header ref={header}>
        <div className="nav-row">
          <div className="nav-left">
            <button
              className={'hamburger ' + (mobile ? 'is-open' : '')}
              aria-label={mobile ? 'Close menu' : 'Open menu'}
              aria-expanded={mobile}
              onClick={() => {
                setMobile(!mobile);
                setExpanded(null);
              }}
            >
              <i />
              <i />
              <i />
            </button>
            <a
              className="logo"
              href="#home"
              style={{
                alignItems: 'center',
                gap: '8px',
                fontWeight: 700,
                fontSize: '20px',
                letterSpacing: '-0.03em',
                color: '#0d0d0d',
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect width="24" height="24" rx="5" fill="#0d0d0d" />
                <circle cx="8" cy="7" r="2" fill="#e7dbff" />
                <circle cx="8" cy="17" r="2" fill="#e7dbff" />
                <circle cx="16" cy="12" r="2" fill="#00db76" />
                <path d="M8 9v6M8 9c0 3 8 0 8 3" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              <span>mygit</span>
            </a>
            <nav aria-label="Main navigation">
              {order.map((name) =>
                menus[name] ? (
                  <div
                    className="dropdown"
                    key={name}
                    onMouseEnter={() => setActive(name)}
                    onMouseLeave={() => setActive(null)}
                  >
                    <a
                      href="#"
                      className="text-link nav-link"
                      aria-expanded={active === name}
                      onClick={(e) => {
                        e.preventDefault();
                        setActive(name);
                      }}
                      onFocus={() => setActive(name)}
                    >
                      <span className="highlight">
                        <span>{name}</span>
                      </span>
                    </a>
                    <div
                      className={'panel ' + (active === name ? 'visible' : '')}
                      aria-hidden={active !== name}
                      inert={active !== name ? '' : undefined}
                    >
                      <MenuContent name={name} onNavigate={handleNav} />
                    </div>
                  </div>
                ) : (
                  <NavLink
                    key={name}
                    label={name}
                    path={name === 'Docs' ? '#docs' : '#dashboard'}
                    className="nav-link"
                    onClick={(e) => handleNav(e, name === 'Docs' ? '#docs' : '#dashboard')}
                  />
                )
              )}
            </nav>
          </div>
          <div className="nav-right" style={{ gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', marginRight: '4px' }}>
              <ElevenLabsOrb />
            </div>
            <NavLink
              label="Sign in"
              path="#login"
              className="nav-link signin"
              onClick={(e) => handleNav(e, '#login')}
            />
            <a
              className="get-started"
              href="#signup"
              onClick={(e) => handleNav(e, '#signup')}
            >
              <span>Get started</span>
            </a>
          </div>
        </div>
        <div className={'mobile-menu ' + (mobile ? 'visible' : '')} inert={!mobile ? '' : undefined}>
          {[...order, 'Sign in', 'Get started'].map((name) => (
            <div className="mobile-item" key={name}>
              {menus[name] ? (
                <>
                  <button
                    aria-expanded={expanded === name}
                    onClick={() => setExpanded(expanded === name ? null : name)}
                  >
                    {name}
                    <Arrow down />
                  </button>
                  <div className={'accordion ' + (expanded === name ? 'expanded' : '')}>
                    <div>
                      <MenuContent name={name} onNavigate={handleNav} />
                    </div>
                  </div>
                </>
              ) : (
                <a
                  href={
                    name === 'Docs'
                      ? '#docs'
                      : name === 'Dashboard'
                        ? '#dashboard'
                        : name === 'Sign in'
                          ? '#login'
                          : '#signup'
                  }
                  onClick={(e) =>
                    handleNav(
                      e,
                      name === 'Docs'
                        ? '#docs'
                        : name === 'Dashboard'
                          ? '#dashboard'
                          : name === 'Sign in'
                            ? '#login'
                            : '#signup'
                    )
                  }
                >
                  {name}
                </a>
              )}
            </div>
          ))}
        </div>
      </header>
    </section>
  );
}
