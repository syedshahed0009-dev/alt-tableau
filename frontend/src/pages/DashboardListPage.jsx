import { Link } from "react-router-dom";
import dashboards from "../dashboards";

export default function DashboardListPage() {
  return (
    <div className="page">
      <h1>Dashboards</h1>
      {dashboards.length === 0 && (
        <p className="page-subtitle">
          No dashboards yet. Upload data, then add a config file under{" "}
          <code>src/dashboards/</code> (see <code>CLAUDE.md</code> for the format).
        </p>
      )}
      <ul className="dashboard-list">
        {dashboards.map((d) => (
          <li key={d.slug}>
            <Link to={`/dashboards/${d.slug}`}>{d.title}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
