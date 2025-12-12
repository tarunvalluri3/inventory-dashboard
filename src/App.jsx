import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import SideBar from "./components/sidebar/SideBar";
import { InventoryProvider } from "./context/InventoryContext";

import InventoryPage from "./pages/inventory/InventoryPage";
import DashboardPage from "./pages/dashboard/DashboardPage";
import SalesPage from "./pages/sales/SalesPage";
import InsightsPage from "./pages/insights/InsightsPage";

import "./index.css";

const App = () => {
  return (
    <BrowserRouter>
      <InventoryProvider>
        <div className="app-layout">
          {/* Sidebar visible on all screens */}
          <SideBar />

          {/* Main content area */}
          <main className="main-content" id="main-content" tabIndex="-1">
            <Routes>
              {/* Default route */}
              <Route path="/" element={<Navigate to="/dashboard" replace />} />

              {/* Pages */}
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/inventory" element={<InventoryPage />} />
              <Route path="/sales" element={<SalesPage />} />
              <Route path="/insights" element={<InsightsPage />} />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </main>
        </div>
      </InventoryProvider>
    </BrowserRouter>
  );
};

export default App;
