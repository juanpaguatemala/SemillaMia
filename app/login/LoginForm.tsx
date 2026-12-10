"use client";

import { useActionState } from "react";
import { login } from "@/lib/actions";

export default function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="form-stack">
      <input type="hidden" name="next" value={next} />
      <label>
        Contraseña
        <input type="password" name="password" autoComplete="current-password" autoFocus required />
      </label>
      {state?.error && <p className="msg msg-bad" role="alert">{state.error}</p>}
      <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={pending}>
        {pending ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
