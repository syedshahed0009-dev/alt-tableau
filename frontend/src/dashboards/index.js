import salesOverview from "./sales-overview";
import unitsByProduct from "./units-by-product";
import revenuePerUnit from "./revenue-per-unit";
import netflixFinancialPerformance from "./netflix-financial-performance";

const dashboards = [salesOverview, unitsByProduct, revenuePerUnit, netflixFinancialPerformance];

export default dashboards;

export function getDashboardBySlug(slug) {
  return dashboards.find((d) => d.slug === slug);
}
