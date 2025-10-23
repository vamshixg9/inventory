// client/src/App.js
import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import DashboardView from "./components/DashboardView";
import BuildingView from "./components/BuildingView";
import BuildingAssetsPage from "./pages/BuildingAssetsPage";

function App() {
  return (
    <Router>
      <Routes>
        {/* 🏠 Main Dashboard */}
        <Route path="/" element={<DashboardView />} />

        {/* 🏢 Building selection (overview/map) */}
        <Route path="/building/:id" element={<BuildingView />} />

        {/* 📦 Assets inside building */}
        <Route
          path="/building/:buildingName/assets"
          element={<BuildingAssetsPage />}
        />
      </Routes>
    </Router>
  );
}

export default App;
