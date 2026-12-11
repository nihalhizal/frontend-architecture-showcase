export function App() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="app-header">
        <span className="brand">Procura</span>
        <span className="brand-sub">Kestrel Supply Co. · synthetic demo</span>
      </header>
      <main id="main" className="app-main" tabIndex={-1}>
        <h1>Procura Console</h1>
        <p>
          The application shell is running. Feature modules (catalog, requests, admin) register here
          through typed contracts.
        </p>
      </main>
    </>
  );
}
