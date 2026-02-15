export default function SectionHeader({ title, sub }) {
  return (
    <div className="container" style={{ padding: "56px 0 18px" }}>
      <h2 style={{ margin: 0, fontSize: "clamp(26px,3.2vw,38px)", fontWeight: 800 }}>{title}</h2>
      {sub && <p style={{ margin: "6px 0 0", color: "#9aa4b2" }}>{sub}</p>}
    </div>
  );
}
