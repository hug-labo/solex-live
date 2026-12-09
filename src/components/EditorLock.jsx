import { useState } from 'react';

// Éditeur verrouillé : on peut choisir un circuit (menu du haut) mais pas le modifier.
export default function EditorLock({ onUnlock, circuits }) {
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const ok = await onUnlock(code);
    setBusy(false);
    if (!ok) setMsg('Code incorrect');
  };

  return (
    <div className="editor">
      <div className="card">
        <div className="card-title">🔒 Éditeur verrouillé</div>
        <p className="small">
          La modification des circuits est protégée par un code. Sans code, vous pouvez toujours choisir un
          circuit dans le menu en haut et lancer une course.
        </p>
        <form className="search" onSubmit={submit}>
          <input
            type="password"
            placeholder="Code de l'éditeur"
            value={code}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            onChange={(e) => { setCode(e.target.value); setMsg(''); }}
          />
          <button type="submit" className="primary" disabled={!code || busy}>Déverrouiller</button>
        </form>
        {msg && <p className="tx-errtxt small">{msg}</p>}
        <p className="muted small">Le code est demandé une seule fois par PC. {circuits.length} circuit(s) disponible(s).</p>
      </div>
    </div>
  );
}
