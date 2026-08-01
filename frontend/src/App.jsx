import { NavLink, Route, Routes } from "react-router-dom";
import DashboardListPage from "./pages/DashboardListPage";
import DashboardPage from "./pages/DashboardPage";
import UploadPage from "./pages/UploadPage";

export default function App() {
  return (
    <div className="app">
      <header className="app-header">
        <span className="app-title">alt-tableau</span>
        <nav className="app-nav">
          <NavLink to="/" end>
            Dashboards
          </NavLink>
          <NavLink to="/upload">Upload data</NavLink>
        </nav>
      </header>
      <main className="app-main">
        <Routes>
          <Route path="/" element={<DashboardListPage />} />
          <Route path="/upload" element={<UploadPage />} />
          <Route path="/dashboards/:slug" element={<DashboardPage />} />
        </Routes>
      </main>
    </div>
  );
}
