import {useEffect, useState} from 'react';

const customers = [
  ['Base 44', 'base-44'], ['Fortune', 'fortune'], ['OpenAI', 'openai'],
  ['Bluesky', 'bluesky'], ['BlackRock', 'blackrock'], ['Shopify', 'shopify'],
  ['Conductor', 'conductor'], ['Basis', 'basis'], ['Commure', 'commure'], ['Fleet', 'fleet'],
];

export function CustomerLogos() {
  return <section className="customer-logos" aria-label="Our customers">
    <div className="eyebrow">Trusted by over 7 million builders</div>
    <div className="logo-grid">
      {customers.map(([name, asset]) => <div className="logo-cell" key={asset}>
        <div className="logo-frame"><img src={`https://assets.21st.dev/42nd/studio/8789291604cefff11a2bfca2224b5c2e622d9f5da95ae53e4fef5509e7a79fee/assets/${asset}.svg`} alt={name} /></div>
      </div>)}
    </div>
    <a className="stories-link" href="https://render.com/customers">See customer stories</a>
  </section>;
}

function ThemeToggle({dark, onToggle}) {
  return <button className="theme-toggle" aria-label="Toggle theme" aria-pressed={dark} onClick={onToggle}>
    <span className="theme-icon sun"><svg width="30" height="30" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="15" cy="15" r="6.25"/>
      <path d="M15 1.25v2.5M15 26.25v2.5M5.27344 5.27344l1.775 1.775M22.9492 22.9531l1.775 1.775M1.25 15h2.5M26.25 15h2.5M5.27344 24.7281l1.775-1.775M22.9492 7.04844l1.775-1.775"/>
    </svg></span>
    <span className="theme-icon moon"><svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22.0804 13.4495C21.915 15.2392 21.2433 16.9448 20.144 18.3667C19.0446 19.7886 17.563 20.868 15.8726 21.4785C14.1822 22.0891 12.3528 22.2057 10.5986 21.8145C8.84432 21.4234 7.23775 20.5407 5.96685 19.2698C4.69595 17.9989 3.81328 16.3923 3.42212 14.6381C3.03097 12.8838 3.14751 11.0545 3.7581 9.36404C4.3687 7.67361 5.44809 6.19203 6.86999 5.09267C8.29189 3.99331 9.99747 3.32164 11.7872 3.15625C10.7394 4.57382 10.2351 6.32039 10.3662 8.0783C10.4973 9.8362 11.255 11.4887 12.5015 12.7352C13.748 13.9816 15.4004 14.7393 17.1584 14.8704C18.9163 15.0015 20.6628 14.4973 22.0804 13.4495Z"/></svg></span>
  </button>;
}

export default function App() {
  const [dark, setDark] = useState(() => localStorage.getItem('customer-theme') === 'dark');
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    localStorage.setItem('customer-theme', dark ? 'dark' : 'light');
  }, [dark]);
  return <main><CustomerLogos/><ThemeToggle dark={dark} onToggle={() => setDark(value => !value)}/></main>;
}
