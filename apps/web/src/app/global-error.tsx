"use client";

import "./globals.css";
import "./unified.css";

export default function GlobalError({ retry, reset }: { retry?: () => void; reset: () => void }) {
  return (
    <html lang="es">
      <body>
        <title>AgendaTuTurno · Error</title>
        <main className="content">
          <h1>No pudimos cargar esta página</h1>
          <p>Podés volver a intentar o ir al inicio.</p>
          <div className="inline">
            <button type="button" className="button" onClick={retry ?? reset}>Reintentar</button>
            <a className="button secondary" href="/">Volver al inicio</a>
          </div>
        </main>
      </body>
    </html>
  );
}
