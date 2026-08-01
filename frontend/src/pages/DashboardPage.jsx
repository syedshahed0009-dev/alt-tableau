import { useParams } from "react-router-dom";
import DashboardRenderer from "../components/DashboardRenderer";
import { getDashboardBySlug } from "../dashboards";

export default function DashboardPage() {
  const { slug } = useParams();
  const dashboard = getDashboardBySlug(slug);

  if (!dashboard) {
    return (
      <div className="page">
        <h1>Dashboard not found</h1>
        <p className="page-subtitle">No dashboard registered with slug "{slug}".</p>
      </div>
    );
  }

  return (
    <div className="page">
      <DashboardRenderer dashboard={dashboard} />
    </div>
  );
}
