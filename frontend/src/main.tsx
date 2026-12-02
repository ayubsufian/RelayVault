import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

function App() {
  return (
    <main className="shell">
      <section className="card" aria-labelledby="title">
        <p className="eyebrow">RelayVault</p>
        <h1 id="title">Secure emergency handoffs.</h1>
        <p className="lede">
          The frontend boundary is ready for authentication, handoff creation,
          and one-time redemption flows.
        </p>
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
