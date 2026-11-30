const modules = [
  { title: "Funding programs", detail: "Create and manage funding opportunities", status: "Coming in Milestone 3" },
  { title: "Applications", detail: "Track submissions and applicant progress", status: "Coming in Milestone 4" },
  { title: "Reviews & decisions", detail: "Structured evaluation with conflict controls", status: "Coming in Milestone 4" },
  { title: "Awards & disbursements", detail: "Manage approved budgets and payment records", status: "Coming in Milestone 5" }
];

export default function App() {
  return <main className="shell">
    <header className="topbar"><div className="brand-mark">G</div><div><strong>GrantPilot</strong><span>Funding operations workspace</span></div><span className="environment">FOUNDATION PREVIEW</span></header>
    <section className="hero"><p className="eyebrow">GRANT LIFECYCLE MANAGEMENT</p><h1>Bring every funding program<br/>into clear focus.</h1><p className="intro">A single workspace for program teams to coordinate opportunities, applications, evaluations and outcomes—with transparent governance at every stage.</p><div className="hero-actions"><span className="primary">Workspace foundation ready</span><span className="secondary">Milestone 1</span></div></section>
    <section className="section-head"><div><p className="eyebrow">PLATFORM ROADMAP</p><h2>One connected funding lifecycle</h2></div><span className="muted">Modules unlock by milestone</span></section>
    <section className="grid">{modules.map((item, index) => <article className="module" key={item.title}><div className="module-number">0{index + 1}</div><h3>{item.title}</h3><p>{item.detail}</p><span className="tag">{item.status}</span></article>)}</section>
    <footer>GrantPilot · Enterprise foundation · No live funding decisions or payments are performed by this preview.</footer>
  </main>;
}
