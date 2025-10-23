// client/src/components/DashboardView.js - PRODUCTION READY v2.0
import React, { useEffect, useMemo, useState, useCallback } from "react";
import axios from "axios";
import MapPanel from "./MapPanel";
import { 
  Search, Filter, Building2, Activity, Package, TrendingUp, 
  MapPin, Grid3x3, Download, RefreshCw, AlertCircle, CheckCircle2,
  Clock, X, Loader2
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function DashboardView() {
  const [assets, setAssets] = useState([]);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState("list");
  const [highlightBuildingId, setHighlightBuildingId] = useState(null);
  const [focusBuildingId, setFocusBuildingId] = useState(null);
  const [filters, setFilters] = useState({
    types: new Set(),
    statuses: new Set(),
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [notification, setNotification] = useState(null);

  // Fetch assets with error handling
  const fetchAssets = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      
      const res = await axios.get("http://localhost:5000/api/assets");
      setAssets(res.data || []);
      setLastUpdated(new Date());
      setError(null);
      
      if (isRefresh) {
        showNotification("Data refreshed successfully", "success");
      }
    } catch (err) {
      console.error("Error fetching assets:", err);
      setError("Failed to load assets. Please check your connection.");
      showNotification("Failed to load assets", "error");
      setAssets([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAssets();
    const interval = setInterval(() => fetchAssets(false), 30000); // Auto-refresh every 30s
    return () => clearInterval(interval);
  }, [fetchAssets]);

  // Notification system
  const showNotification = (message, type = "info") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  // Export to CSV
  const exportToCSV = () => {
    try {
      const headers = ["Building", "Total Assets", "Status", "Type", "Location"];
      const rows = filteredBuildings.map(b => [
        b.name,
        b.total,
        b.status,
        b.type,
        `${b.lat.toFixed(6)}, ${b.lon.toFixed(6)}`
      ]);
      
      const csv = [headers, ...rows].map(row => row.join(",")).join("\n");
      const blob = new Blob([csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `buildings-report-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showNotification("Report exported successfully", "success");
    } catch (err) {
      showNotification("Export failed", "error");
    }
  };

  const buildings = useMemo(() => {
    if (assets.length === 0) return [];

    const grouped = assets.reduce((acc, asset) => {
      const key = asset.building || "Unknown Building";
      if (!acc[key]) acc[key] = [];
      acc[key].push(asset);
      return acc;
    }, {});

    const imageList = ["images/istockSPring.jpg"];

    return Object.entries(grouped).map(([buildingName, items], i) => {
      const avgLat = items.reduce((s, a) => s + (a.lat || 0), 0) / items.length;
      const avgLon = items.reduce((s, a) => s + (a.lon || 0), 0) / items.length;
      const statuses = new Set(items.map((a) => a.status || "unknown"));
      const types = new Set(items.map((a) => a.type || "unknown"));
      const total = items.length;

      return {
        id: `b-${i}`,
        name: buildingName,
        lat: avgLat,
        lon: avgLon,
        total,
        status: statuses.has("available") || statuses.has("Operational")
          ? "Active"
          : statuses.has("maintenance")
          ? "Under Maintenance"
          : "Unknown",
        type: types.size > 1 ? "Mixed Use" : [...types][0],
        desc: `Contains ${total} assets across multiple rooms and floors.`,
        image: `${imageList[i % imageList.length]}?auto=format&fit=crop&w=900&q=80`,
      };
    });
  }, [assets]);

  const filteredBuildings = useMemo(() => {
    const q = search.toLowerCase();
    return buildings.filter((b) => {
      const typeMatch = filters.types.size === 0 || filters.types.has(b.type);
      const statusMatch = filters.statuses.size === 0 || filters.statuses.has(b.status);
      const nameMatch = b.name.toLowerCase().includes(q);
      return typeMatch && statusMatch && nameMatch;
    });
  }, [buildings, search, filters]);

  const toggleFilter = (category, value) => {
    setFilters((prev) => {
      const updated = new Set(prev[category]);
      if (updated.has(value)) updated.delete(value);
      else updated.add(value);
      return { ...prev, [category]: updated };
    });
  };

  const totalAssets = assets.length;
  const activeBuildings = buildings.filter(b => b.status === "Active").length;
  const maintenanceBuildings = buildings.filter(b => b.status === "Under Maintenance").length;

  // Loading State
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50">
        <div className="text-center">
          <Loader2 className="w-16 h-16 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600 text-lg font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  // Error State
  if (error && assets.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50 p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-red-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Connection Error</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={() => fetchAssets()}
            className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-xl font-medium hover:from-blue-700 hover:to-blue-800 transition-all"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50">
      {/* Toast Notification */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-4 right-4 z-[9999] max-w-sm"
          >
            <div className={`rounded-xl shadow-2xl p-4 flex items-center gap-3 ${
              notification.type === "success" ? "bg-green-500" :
              notification.type === "error" ? "bg-red-500" : "bg-blue-500"
            }`}>
              {notification.type === "success" ? (
                <CheckCircle2 className="w-5 h-5 text-white flex-shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 text-white flex-shrink-0" />
              )}
              <p className="text-white font-medium text-sm">{notification.message}</p>
              <button onClick={() => setNotification(null)} className="ml-auto">
                <X className="w-4 h-4 text-white" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODERN HEADER */}
      <header className="bg-white/80 backdrop-blur-xl border-b border-gray-200 shadow-sm sticky top-0 z-50">
        <div className="w-full px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
            >
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">
                SPring-8 Inventory System
              </h1>
              <div className="flex items-center gap-3 mt-1">
                <p className="text-gray-600 text-sm">Real-time asset management dashboard</p>
                {lastUpdated && (
                  <div className="flex items-center gap-1 text-xs text-gray-500">
                    <Clock className="w-3 h-3" />
                    <span>Updated {lastUpdated.toLocaleTimeString()}</span>
                  </div>
                )}
              </div>
            </motion.div>

            <motion.div
              className="flex items-center gap-3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search buildings..."
                  className="w-80 pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white/50 backdrop-blur-sm"
                />
              </div>

              <button
                onClick={exportToCSV}
                disabled={filteredBuildings.length === 0}
                className="flex items-center gap-2 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download className="w-4 h-4" />
                Export
              </button>

              <button
                onClick={() => fetchAssets(true)}
                disabled={refreshing}
                className="flex items-center gap-2 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-medium transition-all disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              
              <div className="flex bg-gray-100 rounded-xl overflow-hidden p-1">
                {[
                  { mode: "list", icon: Grid3x3, label: "List" },
                  { mode: "map", icon: MapPin, label: "Map" }
                ].map(({ mode, icon: Icon, label }) => (
                  <button
                    key={mode}
                    onClick={() => setViewMode(mode)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      viewMode === mode
                        ? "bg-white text-blue-600 shadow-sm"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {label}
                  </button>
                ))}
              </div>
            </motion.div>
          </div>

          {/* Stats Bar */}
          <motion.div
            className="grid grid-cols-4 gap-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <StatCard
              icon={<Package />}
              label="Total Assets"
              value={totalAssets}
              color="blue"
              trend="+12"
            />
            <StatCard
              icon={<Building2 />}
              label="Buildings"
              value={buildings.length}
              color="purple"
            />
            <StatCard
              icon={<Activity />}
              label="Active"
              value={activeBuildings}
              color="green"
              trend="+5%"
            />
            <StatCard
              icon={<TrendingUp />}
              label="Maintenance"
              value={maintenanceBuildings}
              color="yellow"
            />
          </motion.div>
        </div>
      </header>

      {/* LIST VIEW */}
      {viewMode === "list" && (
        <div className="flex flex-1 overflow-hidden h-[calc(100vh-200px)]">
          {/* Modern Sidebar - STICKY */}
          <aside className="hidden lg:flex flex-col w-80 bg-white/80 backdrop-blur-xl border-r border-gray-200/50 overflow-y-auto sticky top-[200px] h-[calc(100vh-200px)]">
            <div className="p-6 space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Filter className="w-5 h-5 text-blue-600" />
                  </div>
                  <h2 className="text-lg font-bold text-gray-800">Filters</h2>
                </div>
                {(filters.types.size > 0 || filters.statuses.size > 0) && (
                  <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-bold rounded-full">
                    {filters.types.size + filters.statuses.size}
                  </span>
                )}
              </div>

              {/* Filter by Type */}
              <FilterSection
                title="Building Type"
                icon={<Building2 />}
                options={["Laboratory", "Office", "Mixed Use", "fixed"]}
                selectedOptions={filters.types}
                onToggle={(value) => toggleFilter("types", value)}
              />

              {/* Filter by Status */}
              <FilterSection
                title="Status"
                icon={<Activity />}
                options={["Active", "Under Maintenance", "Unknown"]}
                selectedOptions={filters.statuses}
                onToggle={(value) => toggleFilter("statuses", value)}
              />

              {/* Reset Button */}
              <button
                onClick={() => setFilters({ types: new Set(), statuses: new Set() })}
                className="w-full bg-gradient-to-r from-gray-100 to-gray-200 hover:from-gray-200 hover:to-gray-300 text-gray-700 text-sm font-medium py-3 rounded-xl transition-all transform hover:scale-[1.02]"
              >
                Reset All Filters
              </button>
            </div>
          </aside>

          {/* Main List */}
          <main className="flex-1 overflow-y-auto px-6 py-6 h-[calc(100vh-200px)]">
            <div className="mb-6 flex items-center justify-between">
              <p className="text-gray-600 text-sm">
                Showing <span className="font-bold text-gray-900">{filteredBuildings.length}</span> of {buildings.length} buildings
              </p>
            </div>

            <motion.div 
              className="space-y-5"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              <AnimatePresence>
                {filteredBuildings.map((b, index) => (
                  <motion.div
                    key={b.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    className="group"
                    onMouseEnter={() => setHighlightBuildingId(b.id)}
                    onMouseLeave={() => setHighlightBuildingId(null)}
                  >
                    <BuildingCard
                      building={b}
                      onShowMap={() => {
                        setFocusBuildingId(b.id);
                        setViewMode("map");
                      }}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>

              {filteredBuildings.length === 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center py-20"
                >
                  <div className="inline-block p-6 bg-gray-100 rounded-full mb-4">
                    <Building2 className="w-12 h-12 text-gray-400" />
                  </div>
                  <p className="text-gray-500 text-lg">No buildings found</p>
                  <p className="text-gray-400 text-sm mt-2">Try adjusting your filters or search</p>
                </motion.div>
              )}
            </motion.div>
          </main>
        </div>
      )}

      {/* MAP VIEW */}
      {viewMode === "map" && (
        <div className="flex flex-1 h-[calc(100vh-200px)]">
          <div className="w-[420px] border-r border-gray-200/50 overflow-y-auto bg-white/80 backdrop-blur-xl p-5 sticky top-[200px] h-[calc(100vh-200px)]">
            <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-blue-600" />
              Building List ({filteredBuildings.length})
            </h3>
            
            <div className="space-y-3">
              {filteredBuildings.map((b) => (
                <motion.div
                  key={b.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className={`flex items-center gap-4 cursor-pointer rounded-xl p-3 transition-all ${
                    highlightBuildingId === b.id
                      ? "bg-blue-50 border-2 border-blue-400 shadow-lg"
                      : "bg-white border border-gray-200 hover:border-blue-300 hover:shadow-md"
                  }`}
                  onMouseEnter={() => setHighlightBuildingId(b.id)}
                  onMouseLeave={() => setHighlightBuildingId(null)}
                  onClick={() => setFocusBuildingId(b.id)}
                >
                  <img
                    src={b.image}
                    alt={b.name}
                    className="w-20 h-20 object-cover rounded-lg"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-gray-800 text-sm truncate">{b.name}</h4>
                    <p className="text-xs text-gray-500 mt-1">
                      <span className="font-semibold text-blue-600">{b.total}</span> assets
                    </p>
                    <span className={`inline-block mt-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${
                      b.status === "Active" 
                        ? "bg-green-100 text-green-700" 
                        : "bg-yellow-100 text-yellow-700"
                    }`}>
                      {b.status}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="flex-1 relative h-[calc(100vh-200px)] overflow-hidden">
            <MapPanel
              buildings={filteredBuildings}
              focusBuildingId={focusBuildingId}
              highlightBuildingId={highlightBuildingId}
              onMarkerHover={(id) => setHighlightBuildingId(id)}
              onMarkerClick={(id) => setFocusBuildingId(id)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

// Stat Card Component
function StatCard({ icon, label, value, color, trend }) {
  const colorClasses = {
    blue: "from-blue-500 to-blue-600",
    purple: "from-purple-500 to-purple-600",
    green: "from-green-500 to-green-600",
    yellow: "from-yellow-500 to-yellow-600",
  };

  return (
    <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 border border-gray-200/50 hover:shadow-lg transition-all">
      <div className="flex items-center justify-between mb-2">
        <div className={`p-2 rounded-lg bg-gradient-to-br ${colorClasses[color]}`}>
          {React.cloneElement(icon, { className: "w-5 h-5 text-white" })}
        </div>
        {trend && (
          <span className="text-xs font-semibold text-green-600 bg-green-50 px-2 py-1 rounded-full">
            {trend}
          </span>
        )}
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-sm text-gray-600 mt-0.5">{label}</p>
    </div>
  );
}

// Filter Section Component
function FilterSection({ title, icon, options, selectedOptions, onToggle }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
        {React.cloneElement(icon, { className: "w-4 h-4 text-blue-600" })}
        {title}
      </h3>
      <div className="space-y-2">
        {options.map((option) => (
          <label
            key={option}
            className="flex items-center gap-3 text-sm text-gray-700 cursor-pointer hover:text-blue-600 transition-colors group"
          >
            <div className="relative">
              <input
                type="checkbox"
                checked={selectedOptions.has(option)}
                onChange={() => onToggle(option)}
                className="peer sr-only"
              />
              <div className="w-5 h-5 border-2 border-gray-300 rounded-md peer-checked:bg-blue-600 peer-checked:border-blue-600 transition-all flex items-center justify-center">
                <svg className="w-3 h-3 text-white hidden peer-checked:block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>
            <span className="group-hover:translate-x-0.5 transition-transform">{option}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

// Building Card Component
function BuildingCard({ building, onShowMap }) {
  return (
    <div className="flex bg-white rounded-2xl overflow-hidden border border-gray-200 hover:shadow-2xl hover:border-blue-300 transition-all duration-300 group">
      <div className="relative w-72 h-52 overflow-hidden flex-shrink-0 bg-gray-100">
        <img
          src={building.image}
          alt={building.name}
          className="w-full h-full object-cover object-center group-hover:scale-110 transition-transform duration-500"
          onError={(e) => {
            e.target.src = 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=400&h=300&fit=crop';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent"></div>
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
          <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium shadow-lg ${
            building.status === "Active" 
              ? "bg-green-500 text-white" 
              : "bg-yellow-500 text-white"
          }`}>
            {building.status}
          </span>
          <span className="inline-block px-2 py-1 rounded-lg text-xs font-bold bg-white/90 text-gray-700 backdrop-blur-sm">
            {building.type}
          </span>
        </div>
      </div>
      
      <div className="flex flex-col justify-between p-6 flex-1">
        <div>
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-xl font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
              {building.name}
            </h3>
            <div className="bg-blue-50 px-3 py-1.5 rounded-lg">
              <p className="text-blue-700 font-bold text-sm">{building.total}</p>
              <p className="text-blue-600 text-xs">Assets</p>
            </div>
          </div>
          <p className="text-gray-600 text-sm leading-relaxed">{building.desc}</p>
          <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5" />
              {building.type}
            </span>
          </div>
        </div>

        <div className="flex gap-3 mt-4">
          <button
            onClick={onShowMap}
            className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-2.5 rounded-xl transition-all flex items-center justify-center gap-2"
          >
            <MapPin className="w-4 h-4" />
            Show on Map
          </button>
          <a
            href={`/building/${encodeURIComponent(building.name)}`}
            className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-medium py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
          >
            <Grid3x3 className="w-4 h-4" />
            View Assets
          </a>
        </div>
      </div>
    </div>
  );
}