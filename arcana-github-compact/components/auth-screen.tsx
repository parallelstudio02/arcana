"use client";
import { useEffect, useState } from "react";
import {
  BookOpen,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";
import { BuddyDrawing } from "./journal-buddy";
type SetupUser = {
  username: string;
  code: string;
  confirm: string;
  show: boolean;
};
function generateCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length])
    .join("")
    .match(/.{1,5}/g)!
    .join("-");
}
export default function AuthScreen({
  configured,
  localPreview = false,
}: {
  configured: boolean;
  localPreview?: boolean;
}) {
  const [username, setUsername] = useState(""),
    [code, setCode] = useState(""),
    [show, setShow] = useState(false),
    [setupKey, setSetupKey] = useState(""),
    [users, setUsers] = useState<SetupUser[]>([
      { username: "", code: "", confirm: "", show: false },
      { username: "", code: "", confirm: "", show: false },
    ]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    if (configured) return;
    const key = new URLSearchParams(window.location.hash.slice(1)).get("setup");
    if (key) {
      setSetupKey(key);
      sessionStorage.setItem("arcana-setup-key", key);
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    } else setSetupKey(sessionStorage.getItem("arcana-setup-key") || "");
  }, [configured]);
  function editUser(index: number, patch: Partial<SetupUser>) {
    setUsers((old) =>
      old.map((u, i) => (i === index ? { ...u, ...patch } : u)),
    );
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!configured && users.some((u) => u.code !== u.confirm)) {
      setError("The access-code confirmations need to match.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(
        `/api/auth/${configured ? "login" : "setup"}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            configured
              ? { username, code }
              : {
                  setupKey,
                  users: users.map((u) => ({
                    username: u.username,
                    code: u.code,
                  })),
                },
          ),
        },
      );
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Please try again.");
      sessionStorage.removeItem("arcana-setup-key");
      window.location.assign("/");
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <main className={`auth-page ${configured ? "" : "setup-page"}`}>
      <div className="auth-brand">
        <span>
          <BookOpen size={27} />
        </span>
        <div>
          <strong>Arcana</strong>
          <small>Have a moment?</small>
        </div>
      </div>
      {localPreview && (
        <div className="auth-preview">
          Local test preview · accounts and readings on this computer only
        </div>
      )}
      <div className="auth-buddies" aria-hidden="true">
        <BuddyDrawing kind="dog" />
        <BuddyDrawing kind="penguin" />
      </div>
      <section className="auth-card">
        <div className="auth-heading">
          <h1>
            {configured
              ? "Sign in to your journal"
              : "Create your two accounts"}
          </h1>
          <p>
            {configured
              ? "Enter your username and access code. Each account has its own private readings and notes."
              : "Choose two different usernames and an access code for each. The first account keeps any readings already saved in this journal."}
          </p>
        </div>
        {error && (
          <div className="notice error" role="alert">
            {error}
          </div>
        )}
        <form onSubmit={submit}>
          <fieldset disabled={busy} className="auth-fields">
            {configured ? (
              <>
                <label className="field">
                  Username
                  <input
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    minLength={3}
                    maxLength={32}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </label>
                <label className="field">
                  Access code
                  <div className="code-input">
                    <input
                      type={show ? "text" : "password"}
                      aria-label="Access code"
                      autoComplete="current-password"
                      required
                      maxLength={128}
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                    />
                    <button
                      type="button"
                      className="tool"
                      aria-label={
                        show ? "Hide access code" : "Show access code"
                      }
                      onClick={() => setShow(!show)}
                    >
                      {show ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                </label>
              </>
            ) : (
              <>
                {!setupKey && (
                  <label className="field">
                    Private setup key
                    <input
                      type="password"
                      autoComplete="off"
                      required
                      value={setupKey}
                      onChange={(e) => setSetupKey(e.target.value)}
                    />
                    <span className="optional">
                      Open the private setup link shared with you, or enter its
                      key here.
                    </span>
                  </label>
                )}
                {setupKey && (
                  <p className="setup-link-present">
                    <KeyRound size={17} /> Private setup link loaded
                  </p>
                )}
                <div className="setup-users">
                  {users.map((user, i) => (
                    <section className="setup-user" key={i}>
                      <h2>{i === 0 ? "Your account" : "Second account"}</h2>
                      <p>
                        {i === 0
                          ? "Keeps the existing journal"
                          : "Starts with an empty private journal"}
                      </p>
                      <label className="field">
                        Username
                        <input
                          autoComplete="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          pattern="[a-zA-Z0-9][a-zA-Z0-9_.-]{2,31}"
                          required
                          minLength={3}
                          maxLength={32}
                          value={user.username}
                          onChange={(e) =>
                            editUser(i, { username: e.target.value })
                          }
                        />
                        <span className="optional">
                          3–32 letters, numbers, dots, hyphens, or underscores
                        </span>
                      </label>
                      <label className="field">
                        Access code
                        <div className="code-input">
                          <input
                            type={user.show ? "text" : "password"}
                            autoComplete="new-password"
                            required
                            minLength={12}
                            maxLength={128}
                            value={user.code}
                            onChange={(e) =>
                              editUser(i, { code: e.target.value })
                            }
                          />
                          <button
                            type="button"
                            className="tool"
                            aria-label={`${user.show ? "Hide" : "Show"} access code for user ${i + 1}`}
                            onClick={() => editUser(i, { show: !user.show })}
                          >
                            {user.show ? (
                              <EyeOff size={19} />
                            ) : (
                              <Eye size={19} />
                            )}
                          </button>
                        </div>
                        <span className="optional">
                          At least 12 characters. Keep it somewhere you can find
                          again.
                        </span>
                      </label>
                      <button
                        type="button"
                        className="text-button generate-code"
                        onClick={() => {
                          const generated = generateCode();
                          editUser(i, {
                            code: generated,
                            confirm: generated,
                            show: true,
                          });
                        }}
                      >
                        <RefreshCw size={16} />
                        Generate an access code
                      </button>
                      <label className="field">
                        Repeat access code
                        <input
                          type={user.show ? "text" : "password"}
                          autoComplete="new-password"
                          required
                          minLength={12}
                          maxLength={128}
                          value={user.confirm}
                          onChange={(e) =>
                            editUser(i, { confirm: e.target.value })
                          }
                        />
                      </label>
                    </section>
                  ))}
                </div>
                <p className="auth-setup-note">
                  Setup creates exactly two accounts and then closes. Each
                  person signs in with their own username and code.
                </p>
              </>
            )}
            <button className="primary auth-submit" type="submit">
              {busy ? (
                <LoaderCircle className="spin" size={19} />
              ) : (
                <KeyRound size={18} />
              )}{" "}
              {busy
                ? "Please wait…"
                : configured
                  ? "Sign in"
                  : "Create both accounts"}
            </button>
          </fieldset>
        </form>
      </section>
      <p className="auth-footer">
        Your tarot journal ·{" "}
        {configured
          ? "Two users, two separate private journals"
          : "No email address or external account needed"}
      </p>
    </main>
  );
}
