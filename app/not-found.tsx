export default function NotFound() {
  return (
    <div className="stack" style={{ paddingBlock: 60, alignItems: "flex-start" }}>
      <span className="eyebrow">404</span>
      <h1>Page not found</h1>
      <p className="lede">That page doesn&apos;t exist. It may have moved in the v2 relaunch.</p>
      <div className="row"><a className="btn primary" href="/">Vaults</a><a className="btn" href="/docs">Docs</a></div>
    </div>
  );
}
