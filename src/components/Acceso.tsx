/* Pantalla de ingreso que comparten el panel y la entrega de la casa. */
import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Logo } from "./Logo";
import { iniciarSesion } from "../lib/api";
import "../styles/admin.css";

export function Marco({ children }: { children: ReactNode }) {
  return (
    <div className="gate">
      <div className="gate__card">
        <Logo size={76} />
        {children}
      </div>
    </div>
  );
}

export function Login({ titulo, aviso }: { titulo: string; aviso?: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [entrando, setEntrando] = useState(false);

  const entrar = async (e: FormEvent) => {
    e.preventDefault();
    setEntrando(true);
    setError("");
    try {
      await iniciarSesion(email.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo entrar.");
      setEntrando(false);
    }
  };

  return (
    <Marco>
      <h1>{titulo}</h1>
      {aviso && <p className="form-error" role="status">{aviso}</p>}
      <form onSubmit={entrar} className="gate__form">
        <div className="field">
          <label htmlFor="correo">Correo</label>
          <input id="correo" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="clave">Contraseña</label>
          <input id="clave" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" className="btn btn--primary btn--full" disabled={entrando}>
          {entrando ? "Entrando…" : "Entrar"}
        </button>
      </form>
      <Link to="/" className="link-quiet">Volver a la página</Link>
    </Marco>
  );
}
