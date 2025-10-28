// client/src/components/DashboardView.js - With Logout Button
import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import MapPanel from "./MapPanel";
import { 
  Search, Filter, Building2, Activity, Package,ShieldAlert,
  MapPin, Grid3x3, Download, RefreshCw, AlertCircle, CheckCircle2,
  Clock, X, Loader2, Menu, ChevronDown, LogOut, User
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function DashboardView() {
  const navigate = useNavigate();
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Get user info
  const user = JSON.parse(localStorage.getItem("user") || "{}");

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
  fetchAssets(); // Fetch once when the page loads
}, [fetchAssets]);


  const showNotification = (message, type = "info") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleLogout = () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
    navigate("/login");
    showNotification("Logged out successfully", "success");
  };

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
  // New stat counts (real-time)
const verificationPendingCount = assets.filter(
  (a) => a.status?.toLowerCase() === "verification"
).length;

const maintenanceAssetCount = assets.filter(
  (a) => a.status?.toLowerCase().includes("maintenance")
).length;


  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50 p-4">
        <div className="text-center">
          <Loader2 className="w-12 h-12 sm:w-16 sm:h-16 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600 text-base sm:text-lg font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error && assets.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50 p-4">
        <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 max-w-md w-full text-center">
          <div className="w-12 h-12 sm:w-16 sm:h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-6 h-6 sm:w-8 sm:h-8 text-red-600" />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-2">Connection Error</h2>
          <p className="text-sm sm:text-base text-gray-600 mb-6">{error}</p>
          <button
            onClick={() => fetchAssets()}
            className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-xl font-medium hover:from-blue-700 hover:to-blue-800 transition-all w-full sm:w-auto"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50">
      {/* Logout Confirmation Modal */}
      <AnimatePresence>
        {showLogoutConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9999] flex items-center justify-center p-4"
            onClick={() => setShowLogoutConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full"
            >
              <div className="text-center">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <LogOut className="w-8 h-8 text-red-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Logout Confirmation</h3>
                <p className="text-gray-600 mb-6">Are you sure you want to logout?</p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowLogoutConfirm(false)}
                    className="flex-1 px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleLogout}
                    className="flex-1 px-4 py-3 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-xl font-medium transition-all"
                  >
                    Logout
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-4 left-4 right-4 sm:left-auto sm:right-4 z-[9999] max-w-sm mx-auto sm:mx-0"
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
              <p className="text-white font-medium text-sm flex-1">{notification.message}</p>
              <button onClick={() => setNotification(null)} className="ml-auto">
                <X className="w-4 h-4 text-white" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <header className="bg-white/80 backdrop-blur-xl border-b border-gray-200 shadow-sm sticky top-0 z-50">
        <div className="w-full px-4 sm:px-6 py-3 sm:py-4">
          <div className="flex items-center justify-between mb-3 sm:mb-4">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
              className="flex-1 min-w-0"
            >
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent truncate">
                SPring-8 Inventory
              </h1>
              <div className="flex items-center gap-2 sm:gap-3 mt-1 flex-wrap">
                <p className="text-gray-600 text-xs sm:text-sm">Real-time management</p>
                {lastUpdated && (
                  <div className="hidden sm:flex items-center gap-1 text-xs text-gray-500">
                    <Clock className="w-3 h-3" />
                    <span>{lastUpdated.toLocaleTimeString()}</span>
                  </div>
                )}
              </div>
            </motion.div>

            <div className="flex items-center gap-2">
              {/* User Info - Desktop */}
              <div className="hidden lg:flex items-center gap-3 mr-3 px-4 py-2 bg-gray-100 rounded-xl">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-full flex items-center justify-center">
                  <User className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-800">{user.name || "User"}</p>
                  <p className="text-xs text-gray-500">{user.role || "Staff"}</p>
                </div>
              </div>

              {/* Mobile Menu Toggle */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-all"
              >
                <Menu className="w-5 h-5 text-gray-700" />
              </button>

              {/* Desktop Controls */}
              <motion.div
                className="hidden lg:flex items-center gap-3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
              >
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search buildings..."
                    className="w-64 xl:w-80 pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white/50"
                  />
                </div>

                <button
                  onClick={exportToCSV}
                  disabled={filteredBuildings.length === 0}
                  className="flex items-center gap-2 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-medium transition-all disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                  <span className="hidden xl:inline">Export</span>
                </button>

                <button
                  onClick={() => fetchAssets(true)}
                  disabled={refreshing}
                  className="flex items-center gap-2 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-medium transition-all disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                </button>
                
                <div className="flex bg-gray-100 rounded-xl overflow-hidden p-1">
                  {[
                    { mode: "list", icon: Grid3x3 },
                    { mode: "map", icon: MapPin }
                  ].map(({ mode, icon: Icon }) => (
                    <button
                      key={mode}
                      onClick={() => setViewMode(mode)}
                      className={`p-2.5 rounded-lg transition-all ${
                        viewMode === mode
                          ? "bg-white text-blue-600 shadow-sm"
                          : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </button>
                  ))}
                </div>

                {/* Logout Button - Desktop */}
                <button
                  onClick={() => setShowLogoutConfirm(true)}
                  className="flex items-center gap-2 px-4 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-sm font-medium transition-all"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden xl:inline">Logout</span>
                </button>
              </motion.div>
            </div>
          </div>

          <div className="lg:hidden mb-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search..."
                className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 bg-white"
              />
            </div>
          </div>

          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="lg:hidden mb-3 overflow-hidden"
              >
                <div className="flex flex-col gap-2 p-3 bg-gray-50 rounded-xl">
                  {/* User Info Mobile */}
                  <div className="flex items-center gap-3 mb-2 px-4 py-3 bg-white rounded-lg">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-full flex items-center justify-center">
                      <User className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-800">{user.name || "User"}</p>
                      <p className="text-xs text-gray-500">{user.role || "Staff"}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)}
                    className="flex items-center justify-between w-full px-4 py-2.5 bg-white hover:bg-gray-100 text-gray-700 rounded-lg text-sm font-medium"
                  >
                    <span className="flex items-center gap-2">
                      <Filter className="w-4 h-4" />
                      Filters
                      {(filters.types.size + filters.statuses.size > 0) && (
                        <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full">
                          {filters.types.size + filters.statuses.size}
                        </span>
                      )}
                    </span>
                    <ChevronDown className={`w-4 h-4 transition-transform ${mobileFiltersOpen ? 'rotate-180' : ''}`} />
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setViewMode("list")}
                      className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium ${
                        viewMode === "list"
                          ? "bg-blue-600 text-white shadow-md"
                          : "bg-white text-gray-700"
                      }`}
                    >
                      <Grid3x3 className="w-4 h-4" />
                      List
                    </button>
                    <button
                      onClick={() => setViewMode("map")}
                      className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium ${
                        viewMode === "map"
                          ? "bg-blue-600 text-white shadow-md"
                          : "bg-white text-gray-700"
                      }`}
                    >
                      <MapPin className="w-4 h-4" />
                      Map
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={exportToCSV}
                      disabled={filteredBuildings.length === 0}
                      className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white hover:bg-gray-100 text-gray-700 rounded-lg text-sm font-medium disabled:opacity-50"
                    >
                      <Download className="w-4 h-4" />
                      Export
                    </button>
                    <button
                      onClick={() => fetchAssets(true)}
                      disabled={refreshing}
                      className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white hover:bg-gray-100 text-gray-700 rounded-lg text-sm font-medium"
                    >
                      <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                      Refresh
                    </button>
                  </div>

                  {/* Logout Button Mobile */}
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setShowLogoutConfirm(true);
                    }}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-sm font-medium"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div
            className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <StatCard icon={<Package />} label="Assets" value={totalAssets} color="blue" />
            <StatCard icon={<Building2 />} label="Buildings" value={buildings.length} color="purple" />
<StatCard
  icon={<Activity />}
  label="Need Verification"
  value={verificationPendingCount}
  color="green"
/>
<StatCard
  icon={<ShieldAlert/>}
  label="Assets Under Maintenance"
  value={maintenanceAssetCount}
  color="yellow"
/>

          </motion.div>
        </div>
      </header>

      <AnimatePresence>
        {mobileFiltersOpen && (
          <motion.div
            initial={{ opacity: 0, x: -100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -100 }}
            className="fixed inset-0 z-40 lg:hidden"
          >
            <div className="absolute inset-0 bg-black/50" onClick={() => setMobileFiltersOpen(false)} />
            <div className="absolute left-0 top-0 bottom-0 w-80 max-w-[85vw] bg-white shadow-2xl overflow-y-auto">
              <div className="p-6 space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-gray-800">Filters</h2>
                  <button
                    onClick={() => setMobileFiltersOpen(false)}
                    className="p-2 hover:bg-gray-100 rounded-lg"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <FilterSection
                  title="Building Type"
                  options={["Laboratory", "Office", "Mixed Use",]}
                  selectedOptions={filters.types}
                  onToggle={(value) => toggleFilter("types", value)}
                />

                <FilterSection
                  title="Status"
                  options={["Under Maintenance", "Unknown"]}
                  selectedOptions={filters.statuses}
                  onToggle={(value) => toggleFilter("statuses", value)}
                />

                <button
                  onClick={() => {
                    setFilters({ types: new Set(), statuses: new Set() });
                    setMobileFiltersOpen(false);
                  }}
                  className="w-full bg-gray-200 hover:bg-gray-300 text-gray-700 text-sm font-medium py-3 rounded-xl"
                >
                  Reset Filters
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {viewMode === "list" && (
        <div className="flex flex-1 overflow-hidden">
          <aside className="hidden lg:flex flex-col w-80 bg-white/80 backdrop-blur-xl border-r border-gray-200/50 overflow-y-auto">
            <div className="p-6 space-y-6 sticky top-0">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-800">Filters</h2>
                {(filters.types.size > 0 || filters.statuses.size > 0) && (
                  <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-bold rounded-full">
                    {filters.types.size + filters.statuses.size}
                  </span>
                )}
              </div>

              <FilterSection
                title="Building Type"
                options={["Laboratory", "Office", "Mixed Use",]}
                selectedOptions={filters.types}
                onToggle={(value) => toggleFilter("types", value)}
              />

              <FilterSection
                title="Status"
                options={["Under Maintenance", "Unknown"]}
                selectedOptions={filters.statuses}
                onToggle={(value) => toggleFilter("statuses", value)}
              />

              <button
                onClick={() => setFilters({ types: new Set(), statuses: new Set() })}
                className="w-full bg-gray-200 hover:bg-gray-300 text-gray-700 text-sm font-medium py-3 rounded-xl"
              >
                Reset Filters
              </button>
            </div>
          </aside>

          <main className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-6">
            <p className="text-gray-600 text-xs sm:text-sm mb-4">
              Showing <span className="font-bold">{filteredBuildings.length}</span> of {buildings.length}
            </p>

            <div className="space-y-4">
              {filteredBuildings.map((b, i) => (
                <motion.div
                  key={b.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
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

              {filteredBuildings.length === 0 && (
                <div className="text-center py-12">
                  <Building2 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No buildings found</p>
                </div>
              )}
            </div>
          </main>
        </div>
      )}

      {viewMode === "map" && (
        <div className="flex flex-1 flex-col lg:flex-row overflow-hidden">
          <div className="w-full lg:w-96 border-b lg:border-r border-gray-200 overflow-y-auto bg-white/80 p-3 sm:p-5 max-h-[40vh] lg:max-h-none">
            <h3 className="text-base font-bold text-gray-800 mb-3 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-blue-600" />
              Buildings ({filteredBuildings.length})
            </h3>
            
            <div className="space-y-2">
              {filteredBuildings.map((b) => (
                <div
                  key={b.id}
                  className={`flex items-center gap-3 cursor-pointer rounded-xl p-2 sm:p-3 transition-all ${
                    highlightBuildingId === b.id
                      ? "bg-blue-50 border-2 border-blue-400"
                      : "bg-white border border-gray-200"
                  }`}
                  onMouseEnter={() => setHighlightBuildingId(b.id)}
                  onMouseLeave={() => setHighlightBuildingId(null)}
                  onClick={() => setFocusBuildingId(b.id)}
                >
                  <img src={b.image} alt={b.name} className="w-16 h-16 object-cover rounded-lg" />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-sm truncate">{b.name}</h4>
                    <p className="text-xs text-gray-500">{b.total} assets</p>
                    <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs ${
                      b.status === "Active" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"
                    }`}>
                      {b.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex-1 h-[60vh] lg:h-auto">
            <MapPanel
              buildings={filteredBuildings}
              focusBuildingId={focusBuildingId}
              highlightBuildingId={highlightBuildingId}
              onMarkerHover={setHighlightBuildingId}
              onMarkerClick={setFocusBuildingId}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, color }) {
  const colors = {
    blue: "from-blue-500 to-blue-600",
    purple: "from-purple-500 to-purple-600",
    green: "from-green-500 to-green-600",
    yellow: "from-yellow-500 to-yellow-600",
  };

  return (
    <div className="bg-white/80 backdrop-blur-sm rounded-xl p-3 sm:p-4 border border-gray-200/50">
      <div className={`p-2 rounded-lg bg-gradient-to-br ${colors[color]} w-fit mb-2`}>
        {React.cloneElement(icon, { className: "w-4 h-4 sm:w-5 sm:h-5 text-white" })}
      </div>
      <p className="text-xl sm:text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-xs sm:text-sm text-gray-600 mt-0.5">{label}</p>
    </div>
  );
}

function FilterSection({ title, options, selectedOptions, onToggle }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-gray-700 mb-3">{title}</h3>
      <div className="space-y-2">
        {options.map((option) => (
          <label
            key={option}
            className="flex items-center gap-3 text-sm text-gray-700 cursor-pointer hover:text-blue-600"
          >
            <input
              type="checkbox"
              checked={selectedOptions.has(option)}
              onChange={() => onToggle(option)}
              className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

function BuildingCard({ building, onShowMap }) {
  return (
    <div className="flex flex-col sm:flex-row bg-white rounded-2xl overflow-hidden border border-gray-200 hover:shadow-2xl transition-all">
      <div className="relative w-full sm:w-60 md:w-72 h-40 sm:h-52 flex-shrink-0 bg-gray-100">
        <img
          src={building.image}
          alt={building.name}
          className="w-full h-full object-cover"
          onError={(e) => {
            e.target.src = 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=400&h=300&fit=crop';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
          <span className={`px-3 py-1 rounded-full text-xs font-medium text-white ${
            building.status === "Active" ? "bg-green-500" : "bg-yellow-500"
          }`}>
            {building.status}
          </span>
          
        </div>
      </div>
      
      <div className="flex flex-col justify-between p-4 sm:p-6 flex-1">
        <div>
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-lg sm:text-xl font-bold text-gray-900 group-hover:text-blue-600">
              {building.name}
            </h3>
            <div className="bg-blue-50 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg">
              <p className="text-blue-700 font-bold text-xs sm:text-sm">{building.total}</p>
              <p className="text-blue-600 text-xs">Assets</p>
            </div>
          </div>
          <p className="text-gray-600 text-xs sm:text-sm leading-relaxed">{building.desc}</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 mt-4">
          <button
            onClick={onShowMap}
            className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-2 sm:py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 text-sm"
          >
            <MapPin className="w-4 h-4" />
            <span className="hidden sm:inline">Show on Map</span>
            <span className="sm:hidden">Map</span>
          </button>
          <a
            href={`/building/${encodeURIComponent(building.name)}`}
            className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-medium py-2 sm:py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg text-sm"
          >
            <Grid3x3 className="w-4 h-4" />
            <span className="hidden sm:inline">View Assets</span>
            <span className="sm:hidden">Assets</span>
          </a>
        </div>
      </div>
    </div>
  );
}