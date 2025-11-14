// client/src/components/DashboardView.js - VISUALLY ENHANCED COMPLETE
import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from '../config';
import MapPanel from "./MapPanel";
import { 
  Search, Building2, Activity, Package, ShieldAlert,
  MapPin, Grid3x3, Download, RefreshCw, AlertCircle,
  Clock, Loader2, Menu, LogOut, User
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function DashboardView() {
  const navigate = useNavigate();
  const [assets, setAssets] = useState([]);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState("list");
  const [highlightBuildingId, setHighlightBuildingId] = useState(null);
  const [focusBuildingId, setFocusBuildingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [notification, setNotification] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const fetchAssets = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      
      const res = await axios.get(`${API_BASE_URL}/assets`);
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
      const headers = ["Building", "Total Assets", "Location"];
      const rows = filteredBuildings.map(b => [
        b.name,
        b.total,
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
      const total = items.length;

      return {
        id: `b-${i}`,
        name: buildingName,
        lat: avgLat,
        lon: avgLon,
        total,
        desc: `Contains ${total} assets across multiple rooms and floors.`,
        image: `${imageList[i % imageList.length]}?auto=format&fit=crop&w=900&q=80`,
      };
    });
  }, [assets]);

  const filteredBuildings = useMemo(() => {
    const q = search.toLowerCase();
    return buildings.filter((b) => b.name.toLowerCase().includes(q));
  }, [buildings, search]);

  const totalAssets = assets.length;
  const verificationPendingCount = assets.filter(
    (a) => a.status?.toLowerCase() === "verification"
  ).length;
  const maintenanceAssetCount = assets.filter(
    (a) => a.status?.toLowerCase().includes("maintenance")
  ).length;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-purple-50 p-4">
        <div className="text-center">
          <Loader2 className="w-12 h-12 sm:w-16 sm:h-16 text-indigo-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-700 text-base sm:text-lg font-semibold">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error && assets.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-purple-50 p-4">
        <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-8 max-w-md w-full text-center border border-gray-100">
          <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gradient-to-br from-red-500 to-pink-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
            <AlertCircle className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">Connection Error</h2>
          <p className="text-sm sm:text-base text-gray-600 mb-6">{error}</p>
          <button
            onClick={() => fetchAssets()}
            className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-6 py-3 rounded-xl font-semibold hover:from-indigo-700 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 w-full sm:w-auto"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      {/* Notifications */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-4 right-4 z-[9999]"
          >
            <div className={`px-6 py-3 rounded-xl shadow-2xl ${
              notification.type === "success" 
                ? "bg-gradient-to-r from-green-500 to-emerald-500" 
                : "bg-gradient-to-r from-red-500 to-pink-500"
            } text-white font-semibold`}>
              {notification.message}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Logout Confirmation Modal */}
      <AnimatePresence>
        {showLogoutConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[9999] flex items-center justify-center p-4"
            onClick={() => setShowLogoutConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full border border-gray-100"
            >
              <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-pink-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                  <LogOut className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Logout Confirmation</h3>
                <p className="text-gray-600 mb-6">Are you sure you want to logout?</p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowLogoutConfirm(false)}
                    className="flex-1 px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleLogout}
                    className="flex-1 px-4 py-3 bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-700 hover:to-pink-700 text-white rounded-xl font-semibold transition-all shadow-lg"
                  >
                    Logout
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-50 border-b border-gray-100">
        <div className="w-full px-4 sm:px-6 py-3">
          <div className="flex items-center justify-between gap-4">
            {/* Left: Title & Stats */}
            <div className="flex items-center gap-3 sm:gap-6 flex-1 min-w-0">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex-shrink-0"
              >
                <h1 className="text-lg sm:text-xl lg:text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  SPring-8
                </h1>
                {lastUpdated && (
                  <div className="hidden sm:flex items-center gap-1 text-xs text-gray-500 mt-0.5">
                    <Clock className="w-3 h-3" />
                    <span>{lastUpdated.toLocaleTimeString()}</span>
                  </div>
                )}
              </motion.div>

              {/* Compact Stats in Top Bar */}
              <div className="hidden md:flex items-center gap-2 lg:gap-3">
                <CompactStat icon={<Package />} value={totalAssets} label="Assets" color="blue" />
                <CompactStat icon={<Building2 />} value={buildings.length} label="Buildings" color="purple" />
                <CompactStat icon={<Activity />} value={verificationPendingCount} label="Verify" color="green" />
                <CompactStat icon={<ShieldAlert />} value={maintenanceAssetCount} label="Maint." color="orange" />
              </div>
            </div>

            {/* Right: Controls */}
            <div className="flex items-center gap-2">
              {/* Desktop Search */}
              <div className="hidden lg:block relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search buildings..."
                  className="w-56 xl:w-64 pl-10 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all bg-white shadow-sm"
                />
              </div>

              {/* Desktop Action Buttons */}
              <div className="hidden lg:flex items-center gap-2">
                <button
                  onClick={exportToCSV}
                  disabled={filteredBuildings.length === 0}
                  className="p-2 bg-gradient-to-br from-gray-50 to-gray-100 hover:from-gray-100 hover:to-gray-200 text-gray-700 rounded-xl transition-all disabled:opacity-50 shadow-sm border border-gray-200"
                  title="Export CSV"
                >
                  <Download className="w-4 h-4" />
                </button>

                <button
                  onClick={() => fetchAssets(true)}
                  disabled={refreshing}
                  className="p-2 bg-gradient-to-br from-gray-50 to-gray-100 hover:from-gray-100 hover:to-gray-200 text-gray-700 rounded-xl transition-all disabled:opacity-50 shadow-sm border border-gray-200"
                  title="Refresh"
                >
                  <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                </button>
                
                <div className="flex bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl overflow-hidden p-0.5 shadow-sm border border-gray-200">
                  <button
                    onClick={() => setViewMode("list")}
                    className={`p-2 rounded-lg transition-all ${
                      viewMode === "list"
                        ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                    title="List View"
                  >
                    <Grid3x3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setViewMode("map")}
                    className={`p-2 rounded-lg transition-all ${
                      viewMode === "map"
                        ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                    title="Map View"
                  >
                    <MapPin className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* User & Logout - Desktop */}
              <div className="hidden lg:flex items-center gap-2 ml-2 pl-2 border-l border-gray-200">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl border border-indigo-100">
                  <div className="w-7 h-7 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-full flex items-center justify-center shadow-md">
                    <User className="w-4 h-4 text-white" />
                  </div>
                  <div className="hidden xl:block">
                    <p className="text-xs font-semibold text-gray-800 leading-tight">{user.name || "User"}</p>
                    <p className="text-xs text-gray-500 leading-tight">{user.role || "Staff"}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowLogoutConfirm(true)}
                  className="p-2 bg-gradient-to-br from-red-50 to-pink-50 hover:from-red-100 hover:to-pink-100 text-red-600 rounded-xl transition-all shadow-sm border border-red-100"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>

              {/* Mobile Menu Toggle */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-xl bg-gradient-to-br from-gray-50 to-gray-100 hover:from-gray-100 hover:to-gray-200 transition-all shadow-sm border border-gray-200"
              >
                <Menu className="w-5 h-5 text-gray-700" />
              </button>
            </div>
          </div>

          {/* Mobile Stats Below Header */}
          <div className="md:hidden grid grid-cols-4 gap-2 mt-3">
            <CompactStat icon={<Package />} value={totalAssets} label="Assets" color="blue" isMobile />
            <CompactStat icon={<Building2 />} value={buildings.length} label="Buildings" color="purple" isMobile />
            <CompactStat icon={<Activity />} value={verificationPendingCount} label="Verify" color="green" isMobile />
            <CompactStat icon={<ShieldAlert />} value={maintenanceAssetCount} label="Maint." color="orange" isMobile />
          </div>

          {/* Mobile Search */}
          <div className="lg:hidden mt-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search..."
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 bg-white shadow-sm"
              />
            </div>
          </div>

          {/* Mobile Menu */}
          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="lg:hidden mt-3 overflow-hidden"
              >
                <div className="flex flex-col gap-2 p-3 bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl shadow-sm border border-gray-200">
                  <div className="flex items-center gap-3 mb-2 px-4 py-3 bg-white rounded-xl shadow-sm border border-gray-200">
                    <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-full flex items-center justify-center shadow-md">
                      <User className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-800">{user.name || "User"}</p>
                      <p className="text-xs text-gray-500">{user.role || "Staff"}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setViewMode("list")}
                      className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold shadow-sm ${
                        viewMode === "list"
                          ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white"
                          : "bg-white text-gray-700 border border-gray-200"
                      }`}
                    >
                      <Grid3x3 className="w-4 h-4" />
                      List
                    </button>
                    <button
                      onClick={() => setViewMode("map")}
                      className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold shadow-sm ${
                        viewMode === "map"
                          ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white"
                          : "bg-white text-gray-700 border border-gray-200"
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
                      className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white hover:bg-gray-50 text-gray-700 rounded-xl text-sm font-semibold disabled:opacity-50 shadow-sm border border-gray-200"
                    >
                      <Download className="w-4 h-4" />
                      Export
                    </button>
                    <button
                      onClick={() => fetchAssets(true)}
                      disabled={refreshing}
                      className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white hover:bg-gray-50 text-gray-700 rounded-xl text-sm font-semibold shadow-sm border border-gray-200"
                    >
                      <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                      Refresh
                    </button>
                  </div>

                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setShowLogoutConfirm(true);
                    }}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-br from-red-50 to-pink-50 hover:from-red-100 hover:to-pink-100 text-red-600 rounded-xl text-sm font-semibold shadow-sm border border-red-200"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Main Content - List View */}
      {viewMode === "list" && (
        <main className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-6">
          <p className="text-gray-600 text-xs sm:text-sm mb-4 font-medium">
            Showing <span className="font-bold text-indigo-600">{filteredBuildings.length}</span> of {buildings.length} buildings
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5">
            {filteredBuildings.map((b, i) => (
              <motion.div
                key={b.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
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
              <div className="col-span-full text-center py-16 bg-white rounded-2xl shadow-sm border border-gray-100">
                <Building2 className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 font-medium">No buildings found</p>
              </div>
            )}
          </div>
        </main>
      )}

    {/* Main Content - Map View with Sticky Map */}
      {viewMode === "map" && (
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 relative">
          {/* Sidebar - Scrollable */}
          <div className="w-full lg:w-96 flex-shrink-0 border-b lg:border-r border-gray-200 overflow-y-auto bg-white p-3 sm:p-5 shadow-sm lg:absolute lg:left-0 lg:top-0 lg:bottom-0 lg:z-10">
            <h3 className="text-base font-bold text-gray-800 mb-3 flex items-center gap-2 sticky top-0 bg-white z-10 pb-2">
              <MapPin className="w-5 h-5 text-indigo-600" />
              Buildings ({filteredBuildings.length})
            </h3>
            
            <div className="space-y-2 pb-4">
              {filteredBuildings.map((b) => (
                <div
                  key={b.id}
                  className={`flex items-center gap-3 cursor-pointer rounded-xl p-2 sm:p-3 transition-all ${
                    highlightBuildingId === b.id
                      ? "bg-gradient-to-r from-indigo-50 to-purple-50 border-2 border-indigo-300 shadow-md"
                      : "bg-white border border-gray-200 hover:border-indigo-200 hover:shadow-md"
                  }`}
                  onMouseEnter={() => setHighlightBuildingId(b.id)}
                  onMouseLeave={() => setHighlightBuildingId(null)}
                  onClick={() => setFocusBuildingId(b.id)}
                >
                  <img src={b.image} alt={b.name} className="w-16 h-16 object-cover rounded-lg shadow-sm" />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-sm truncate text-gray-900">{b.name}</h4>
                    <p className="text-xs text-gray-500 font-medium">{b.total} assets</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Map - Fixed/Sticky */}
          <div className="flex-1 min-h-0 overflow-hidden lg:pl-96">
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

// Compact Stat Component
function CompactStat({ icon, value, label, color, isMobile }) {
  const colors = {
    blue: "from-blue-500 to-blue-600",
    purple: "from-purple-500 to-purple-600",
    green: "from-green-500 to-emerald-600",
    orange: "from-orange-500 to-amber-600",
  };

  if (isMobile) {
    return (
      <div className="bg-white rounded-xl p-2 border border-gray-200 text-center shadow-sm">
        <div className={`p-1.5 rounded-lg bg-gradient-to-br ${colors[color]} w-fit mx-auto mb-1 shadow-md`}>
          {React.cloneElement(icon, { className: "w-3.5 h-3.5 text-white" })}
        </div>
        <p className="text-base font-bold text-gray-900">{value}</p>
        <p className="text-[10px] text-gray-600 leading-tight font-medium">{label}</p>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 bg-white rounded-xl px-3 py-1.5 border border-gray-200 shadow-sm">
      <div className={`p-1.5 rounded-lg bg-gradient-to-br ${colors[color]} shadow-md`}>
        {React.cloneElement(icon, { className: "w-3.5 h-3.5 text-white" })}
      </div>
      <div>
        <p className="text-sm font-bold text-gray-900 leading-tight">{value}</p>
        <p className="text-xs text-gray-600 leading-tight font-medium">{label}</p>
      </div>
    </div>
  );
}

// Building Card Component
function BuildingCard({ building, onShowMap }) {
  return (
    <div className="group bg-white rounded-2xl overflow-hidden border border-gray-200 hover:border-indigo-300 hover:shadow-2xl transition-all duration-300 h-full flex flex-col">
      <div className="relative h-44 flex-shrink-0 bg-gray-100 overflow-hidden">
        <img
          src={building.image}
          alt={building.name}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
          onError={(e) => {
            e.target.src = 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=400&h=300&fit=crop';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
        <div className="absolute bottom-3 left-3 right-3">
          <h3 className="text-white font-bold text-lg drop-shadow-lg truncate">
            {building.name}
          </h3>
        </div>
      </div>
      
      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-lg shadow-md">
              <Package className="w-4 h-4 text-white" />
            </div>
            <span className="text-2xl font-bold text-gray-900">{building.total}</span>
          </div>
          <span className="text-sm text-gray-600 font-medium">Assets</span>
        </div>

        <p className="text-gray-600 text-sm leading-relaxed mb-4 flex-1">
          {building.desc}
        </p>

        <div className="flex gap-2">
          <button
            onClick={onShowMap}
            className="flex-1 bg-gradient-to-br from-gray-50 to-gray-100 hover:from-gray-100 hover:to-gray-200 text-gray-700 font-semibold py-2 rounded-xl transition-all flex items-center justify-center gap-2 text-sm shadow-sm border border-gray-200"
          >
            <MapPin className="w-4 h-4" />
            Map
          </button>
          <a
            href={`/building/${encodeURIComponent(building.name)}`}
            className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold py-2 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-xl text-sm"
          >
            <Grid3x3 className="w-4 h-4" />
            View
          </a>
        </div>
      </div>
    </div>
  );
}