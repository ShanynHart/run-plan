export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <div className="card" style={{ marginTop: 40 }}>
      <h1>Run Plan</h1>
      <p className="sub">Enter your app password.</p>
      <form method="post" action="/api/login">
        <input type="password" name="password" autoFocus autoComplete="current-password" />
        {error && <p style={{ color: "var(--warn)" }}>Wrong password.</p>}
        <button className="btn" type="submit">Open</button>
      </form>
    </div>
  );
}
