// client/src/components/BuildingView.js - FULLY RESPONSIVE v3.0
import React, { useEffect, useState, useMemo, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from '../config';
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutGrid,
  List,
  ArrowLeft,
  Search,
  X,
  Info,
  MapPin,
  Layers,
  Edit3,
  Check,
  RefreshCw,
  AlertCircle,
  Calendar,
  Tag,
  Package,
  Loader2,
  Download,
  Filter,
  CheckCircle2,
  Menu,
  ChevronDown,
} from "lucide-react";
// client/src/components/BuildingView.js
import AIAssistant from './Chatbot';
import { useNavigate } from "react-router-dom";

export default function BuildingView() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [assets, setAssets] = useState([]);
  const [selectedFloor, setSelectedFloor] = useState("");
  const [selectedRoom, setSelectedRoom] = useState("");
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [viewMode, setViewMode] = useState("grid");
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [notification, setNotification] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const showNotification = (message, type = "info") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const fetchAssets = useCallback(async (isRefresh = false) => {
    if (!id) return;
    
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const res = await axios.get(`${API_BASE_URL}/assets?building=${encodeURIComponent(id)}`);
      setAssets(res.data || []);
      
      if (isRefresh) {
        showNotification("Assets refreshed successfully", "success");
      }
    } catch (err) {
      console.error("Error fetching building assets:", err);
      showNotification("Failed to load assets", "error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    fetchAssets();
  }, [fetchAssets]);

  const floors = useMemo(() => {
    const unique = new Set(assets.map((a) => a.floor || "Unknown"));
    return Array.from(unique).sort();
  }, [assets]);

  const rooms = useMemo(() => {
    if (!selectedFloor) return [];
    const filtered = assets.filter((a) => a.floor === selectedFloor);
    const unique = new Set(filtered.map((a) => a.room || "Unknown"));
    return Array.from(unique).sort();
  }, [assets, selectedFloor]);

  const floorCounts = useMemo(() => {
    const counts = {};
    assets.forEach((a) => {
      const floor = a.floor || "Unknown";
      counts[floor] = (counts[floor] || 0) + 1;
    });
    return counts;
  }, [assets]);

  const roomCounts = useMemo(() => {
    const counts = {};
    assets
      .filter((a) => a.floor === selectedFloor)
      .forEach((a) => {
        const room = a.room || "Unknown";
        counts[room] = (counts[room] || 0) + 1;
      });
    return counts;
  }, [assets, selectedFloor]);

  const filteredAssets = useMemo(() => {
    let filtered = assets;

    if (selectedFloor) filtered = filtered.filter((a) => a.floor === selectedFloor);
    if (selectedRoom) filtered = filtered.filter((a) => a.room === selectedRoom);

    if (searchTerm)
      filtered = filtered.filter(
        (a) =>
          a.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          a.id?.toLowerCase().includes(searchTerm.toLowerCase())
      );

    if (statusFilter !== "all")
      filtered = filtered.filter(
        (a) => a.status?.toLowerCase() === statusFilter.toLowerCase()
      );

    return filtered;
  }, [assets, selectedFloor, selectedRoom, searchTerm, statusFilter]);

  const exportAssets = () => {
    try {
      const headers = ["ID", "Name", "Floor", "Room", "Status", "Type", "Condition"];
      const rows = filteredAssets.map(a => [
        a.id,
        a.name,
        a.floor,
        a.room,
        a.status,
        a.type,
        a.condition || "N/A"
      ]);
      
      const csv = [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(",")).join("\n");
      const blob = new Blob([csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${id}-assets-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showNotification("Assets exported successfully", "success");
    } catch (err) {
      showNotification("Export failed", "error");
    }
  };

  const clearFilters = () => {
    setSelectedFloor("");
    setSelectedRoom("");
    setSearchTerm("");
    setStatusFilter("all");
    showNotification("Filters cleared", "info");
  };

  if (loading)
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-gray-50 to-blue-50/30 p-4">
        <div className="text-center">
          <Loader2 className="w-12 h-12 sm:w-16 sm:h-16 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600 text-base sm:text-lg font-medium">Loading assets...</p>
          <p className="text-gray-500 text-xs sm:text-sm mt-2">{decodeURIComponent(id)}</p>
        </div>
      </div>
    );

  if (!assets.length)
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-gradient-to-br from-gray-50 to-blue-50/30 p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 sm:p-12 text-center max-w-md border border-gray-200">
          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 sm:w-10 sm:h-10 text-gray-400" />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-2">No Assets Found</h2>
          <p className="text-sm sm:text-base text-gray-600 mb-6">The building "{decodeURIComponent(id)}" has no assets.</p>
          <Link 
            to="/dashboard" 
            className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold py-3 px-6 rounded-xl transition-all shadow-lg text-sm sm:text-base"
          >
            <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            Return to Dashboard
          </Link>
        </div>
      </div>
    );

  const hasActiveFilters = selectedFloor || selectedRoom || searchTerm || statusFilter !== "all";

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/20 to-gray-50">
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

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <motion.div
            initial={{ opacity: 0, x: -100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -100 }}
            className="fixed inset-0 z-50 lg:hidden"
          >
            <div className="absolute inset-0 bg-black/50" onClick={() => setMobileSidebarOpen(false)} />
            <div className="absolute left-0 top-0 bottom-0 w-80 max-w-[85vw] bg-white shadow-2xl overflow-y-auto">
              <div className="p-6 space-y-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-gray-800">Navigation</h2>
                  <button
                    onClick={() => setMobileSidebarOpen(false)}
                    className="p-2 hover:bg-gray-100 rounded-lg"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <Link
                  to="/dashboard"
                  className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-semibold"
                  onClick={() => setMobileSidebarOpen(false)}
                >
                  <ArrowLeft className="w-5 h-5" />
                  Back to Dashboard
                </Link>

                <div className="pb-6 border-b border-gray-200">
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{decodeURIComponent(id)}</h3>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Package className="w-4 h-4 text-blue-500" />
                    <span className="font-semibold">{assets.length}</span> total assets
                  </div>
                </div>

                {/* Floors */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-semibold text-gray-700">FLOORS</h4>
                    {selectedFloor && (
                      <button
                        onClick={() => {
                          setSelectedFloor("");
                          setSelectedRoom("");
                        }}
                        className="text-xs text-blue-600"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <div className="space-y-2">
                    {floors.map((floor) => (
                      <button
                        key={floor}
                        onClick={() => {
                          setSelectedFloor(floor);
                          setSelectedRoom("");
                          setMobileSidebarOpen(false);
                        }}
                        className={`w-full text-left px-4 py-3 rounded-xl text-sm font-medium ${
                          selectedFloor === floor
                            ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white"
                            : "bg-gray-100 hover:bg-gray-200 text-gray-700"
                        }`}
                      >
                        <div className="flex justify-between items-center">
                          <span>{floor}</span>
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            selectedFloor === floor
                              ? "bg-white/20 text-white"
                              : "bg-gray-200 text-gray-700"
                          }`}>
                            {floorCounts[floor]}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Rooms */}
                {rooms.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-sm font-semibold text-gray-700">ROOMS</h4>
                      {selectedRoom && (
                        <button onClick={() => setSelectedRoom("")} className="text-xs text-blue-600">
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="space-y-2">
                      {rooms.map((room) => (
                        <button
                          key={room}
                          onClick={() => {
                            setSelectedRoom(room);
                            setMobileSidebarOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium ${
                            selectedRoom === room
                              ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white"
                              : "bg-gray-100 hover:bg-gray-200 text-gray-700"
                          }`}
                        >
                          <div className="flex justify-between">
                            <span>Room {room}</span>
                            <span className={`text-xs px-2 py-1 rounded-full ${
                              selectedRoom === room
                                ? "bg-white/20 text-white"
                                : "bg-gray-200 text-gray-700"
                            }`}>
                              {roomCounts[room]}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-80 bg-white/80 backdrop-blur-xl border-r border-gray-200 p-6 shadow-sm sticky top-0 h-screen overflow-y-auto">
        <Link
          to="/dashboard"
          className="flex items-center gap-2 mb-8 text-blue-600 hover:text-blue-700 font-semibold group"
        >
          <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          Back to Dashboard
        </Link>

        <div className="mb-6 pb-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900 mb-2 leading-tight">{decodeURIComponent(id)}</h2>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Package className="w-4 h-4 text-blue-500" />
            <span className="font-semibold">{assets.length}</span> total assets
          </div>
          {hasActiveFilters && (
            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs text-blue-600 font-medium">
                {filteredAssets.length} filtered
              </span>
              <button
                onClick={clearFilters}
                className="text-xs text-gray-500 hover:text-gray-700 underline"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>

        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-semibold text-gray-700">FLOORS</h3>
            </div>
            {selectedFloor && (
              <button
                onClick={() => {
                  setSelectedFloor("");
                  setSelectedRoom("");
                }}
                className="text-xs text-blue-600"
              >
                Clear
              </button>
            )}
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {floors.map((floor) => (
              <button
                key={floor}
                onClick={() => {
                  setSelectedFloor(floor);
                  setSelectedRoom("");
                }}
                className={`w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  selectedFloor === floor
                    ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg"
                    : "bg-gray-100 hover:bg-gray-200 text-gray-700"
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className="font-semibold">{floor}</span>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-bold ${
                    selectedFloor === floor
                      ? "bg-white/20 text-white"
                      : "bg-gray-200 text-gray-700"
                  }`}>
                    {floorCounts[floor]}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {rooms.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-semibold text-gray-700">ROOMS</h3>
              </div>
              {selectedRoom && (
                <button
                  onClick={() => setSelectedRoom("")}
                  className="text-xs text-blue-600"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {rooms.map((room) => (
                <button
                  key={room}
                  onClick={() => setSelectedRoom(room)}
                  className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    selectedRoom === room
                      ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg"
                      : "bg-gray-100 hover:bg-gray-200 text-gray-700"
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span>Room {room}</span>
                    <span className={`text-xs px-2 py-1 rounded-full font-bold ${
                      selectedRoom === room
                        ? "bg-white/20 text-white"
                        : "bg-gray-200 text-gray-700"
                    }`}>
                      {roomCounts[room]}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
        {/* Header Controls */}
        <div className="flex flex-col gap-4 mb-6">
          {/* Mobile Menu Button */}
          <div className="flex items-center justify-between lg:hidden">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium"
            >
              <Menu className="w-4 h-4" />
              Menu
            </button>
            <button
              onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg font-medium"
            >
              <Filter className="w-4 h-4" />
              Filters
            </button>
          </div>

          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
              {selectedRoom
                ? `Room ${selectedRoom}`
                : selectedFloor
                ? selectedFloor
                : "All Assets"}
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 mt-1">
              <span className="font-semibold text-gray-800">{filteredAssets.length}</span> assets
              {hasActiveFilters && <span className="text-gray-500"> filtered</span>}
            </p>
          </div>

          {/* Filters - Collapsible on mobile */}
          <AnimatePresence>
            {(mobileFiltersOpen || window.innerWidth >= 1024) && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="flex flex-col sm:flex-row gap-2 sm:gap-3 flex-wrap"
              >
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 bg-white w-full"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2"
                    >
                      <X className="w-4 h-4 text-gray-400" />
                    </button>
                  )}
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="border border-gray-300 rounded-xl px-4 py-2.5 text-sm text-gray-700 focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="all">All Status</option>
                  <option value="operational">Operational</option>
                  <option value="verification">Verification</option>
                  <option value="maintenance">Maintenance</option>
                </select>

                <button
                  onClick={exportAssets}
                  disabled={filteredAssets.length === 0}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-medium disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                  <span className="hidden sm:inline">Export</span>
                </button>

                <button
                  onClick={() => fetchAssets(true)}
                  disabled={refreshing}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-medium"
                >
                  <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                </button>

                <div className="flex bg-gray-100 rounded-xl overflow-hidden p-1 border border-gray-200">
                  <button
                    onClick={() => setViewMode("grid")}
                    className={`p-2.5 rounded-lg transition-all ${
                      viewMode === "grid"
                        ? "bg-white text-blue-600 shadow-sm"
                        : "text-gray-600"
                    }`}
                  >
                    <LayoutGrid className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setViewMode("list")}
                    className={`p-2.5 rounded-lg transition-all ${
                      viewMode === "list"
                        ? "bg-white text-blue-600 shadow-sm"
                        : "text-gray-600"
                    }`}
                  >
                    <List className="w-5 h-5" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Asset Display */}
        <AnimatePresence mode="wait">
          {filteredAssets.length > 0 ? (
            viewMode === "grid" ? (
              <motion.div
                key="grid"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6"
              >
                {filteredAssets.map((asset, index) => (
                  <motion.div
                    key={asset.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03 }}
                  >
                    <AssetCard asset={asset} onClick={() => setSelectedAsset(asset)} />
                  </motion.div>
                ))}
              </motion.div>
            ) : (
              <motion.div
                key="list"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-3"
              >
                {filteredAssets.map((asset, index) => (
                  <motion.div
                    key={asset.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.02 }}
                  >
                    <AssetListItem asset={asset} onClick={() => setSelectedAsset(asset)} />
                  </motion.div>
                ))}
              </motion.div>
            )
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12 sm:py-20"
            >
              <div className="inline-block p-6 sm:p-8 bg-gray-100 rounded-full mb-6">
                <Search className="w-12 h-12 sm:w-16 sm:h-16 text-gray-400" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-gray-700 mb-2">No assets found</h3>
              <p className="text-sm sm:text-base text-gray-500 mb-4">Try adjusting your filters or search term</p>
              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium"
                >
                  Clear All Filters
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Asset Detail Modal */}
      <AnimatePresence>
        {selectedAsset && (
          <CenteredAssetModal
            asset={selectedAsset}
            onClose={() => setSelectedAsset(null)}
            onUpdate={(updatedAsset) => {
              setAssets((prev) =>
                prev.map((a) => (a.id === updatedAsset.id ? updatedAsset : a))
              );
              setSelectedAsset(updatedAsset);
              showNotification("Asset updated successfully", "success");
            }}
          />
        )}
      </AnimatePresence>

      <AIAssistant 
        assets={assets} 
        onNavigate={navigate}
      />
    </div>
  );
}

/* Centered Asset Modal - RESPONSIVE */
function CenteredAssetModal({ asset, onClose, onUpdate }) {
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({ ...asset });
  const [preview, setPreview] = useState(asset.imageUrl || "");
  const [saving, setSaving] = useState(false);
  const assetId = asset.id;

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("Image size must be less than 5MB");
      return;
    }

    setForm({ ...form, imageFile: file });
    setPreview(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = { ...form };
      delete updated.imageFile;

      const res = await axios.put(`${API_BASE_URL}/assets/${assetId}`, updated);
      let updatedAsset = res.data;

      if (form.imageFile) {
        const formData = new FormData();
        formData.append("image", form.imageFile);

        const imgRes = await axios.post(
          `${API_BASE_URL}/assets/${assetId}/upload-image`,
          formData,
          { headers: { "Content-Type": "multipart/form-data" } }
        );
        updatedAsset.imageUrl = imgRes.data.imageUrl;
      }

      onUpdate(updatedAsset);
      setEditMode(false);
    } catch (err) {
      console.error("Update failed:", err);
      alert("Update failed. Please check console for details.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setForm({ ...asset });
    setPreview(asset.imageUrl || "");
    setEditMode(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[1000] p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden border border-gray-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between z-10 shadow-lg">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="bg-white/20 p-2 rounded-lg">
              <Info className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-bold text-white">Asset Details</h3>
              <p className="text-blue-100 text-xs sm:text-sm">ID: {asset.id}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white hover:bg-white/20 p-2 rounded-lg transition-all"
          >
            <X className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </div>

        {/* Modal Content - Scrollable */}
        <div className="overflow-y-auto max-h-[calc(90vh-80px)]">
          <div className="grid md:grid-cols-2 gap-4 sm:gap-6 p-4 sm:p-6">
            {/* Left Column - Image */}
            <div className="space-y-4">
              <div className="relative rounded-xl overflow-hidden shadow-lg border border-gray-200 bg-gray-100">
                <img
                  src={preview || `https://source.unsplash.com/800x600/?equipment,${asset.type}`}
                  alt={asset.name}
                  className="w-full h-60 sm:h-80 object-cover"
                  onError={(e) => {
                    e.target.src = 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=800&h=600&fit=crop';
                  }}
                />
                <div className={`absolute top-3 right-3 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full text-xs font-bold text-white shadow-lg ${
                  asset.status?.toLowerCase() === "operational" || asset.status?.toLowerCase() === "available"
                    ? "bg-green-500"
                    : asset.status?.toLowerCase() === "maintenance"
                    ? "bg-yellow-500"
                    : "bg-gray-500"
                }`}>
                  {asset.status}
                </div>
              </div>

              {editMode && (
                <div className="bg-blue-50 rounded-xl p-4 border-2 border-dashed border-blue-300">
                  <label className="block text-sm font-semibold text-blue-900 mb-2">
                    Change Asset Image
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700 cursor-pointer"
                  />
                  <p className="text-xs text-blue-600 mt-2">Max: 5MB</p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3">
                {editMode ? (
                  <>
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-semibold transition-all shadow-lg bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white disabled:opacity-50"
                    >
                      {saving ? (
                        <>
                          <RefreshCw className="w-5 h-5 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Check className="w-5 h-5" />
                          Save
                        </>
                      )}
                    </button>
                    <button
                      onClick={handleCancel}
                      disabled={saving}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 disabled:opacity-50"
                    >
                      <X className="w-5 h-5" />
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => setEditMode(true)}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-semibold shadow-lg bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white"
                  >
                    <Edit3 className="w-5 h-5" />
                    Edit Asset
                  </button>
                )}
              </div>
            </div>

            {/* Right Column - Details */}
            <div className="space-y-4">
              {/* Asset Name */}
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border border-blue-200">
                <div className="flex items-center gap-2 mb-2">
                  <Tag className="w-4 h-4 text-blue-600" />
                  <p className="text-xs font-semibold text-blue-700 uppercase">Asset Name</p>
                </div>
                {editMode ? (
                  <input
                    name="name"
                    value={form.name || ""}
                    onChange={handleChange}
                    className="border border-blue-300 rounded-lg w-full px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                ) : (
                  <p className="text-base font-bold text-gray-900">{form.name || "N/A"}</p>
                )}
              </div>

              {/* Info Grid */}
              <div className="grid grid-cols-2 gap-3">
                <InfoField
                  icon={<Layers />}
                  label="Floor"
                  value={form.floor}
                  editMode={editMode}
                  onChange={handleChange}
                  name="floor"
                />
                <InfoField
                  icon={<MapPin />}
                  label="Room"
                  value={form.room}
                  editMode={editMode}
                  onChange={handleChange}
                  name="room"
                />
                <InfoField
                  icon={<Tag />}
                  label="Category"
                  value={form.category}
                  editMode={editMode}
                  onChange={handleChange}
                  name="category"
                />
                <InfoField
                  icon={<Info />}
                  label="Type"
                  value={form.type}
                  editMode={editMode}
                  onChange={handleChange}
                  name="type"
                />
              </div>

              {/* Status */}
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                <div className="flex items-center gap-2 mb-2">
                  <AlertCircle className="w-4 h-4 text-gray-600" />
                  <p className="text-xs font-semibold text-gray-600 uppercase">Status</p>
                </div>
                {editMode ? (
                  <select
                    name="status"
                    value={form.status || ""}
                    onChange={handleChange}
                    className="border border-gray-300 rounded-lg w-full px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-blue-500 bg-white"
                  >
                    <option value="Operational">Operational</option>
                    <option value="verification">Verification</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="inactive">Inactive</option>
                  </select>
                ) : (
                  <p className="text-sm font-semibold text-gray-900">{form.status || "N/A"}</p>
                )}
              </div>

              {/* Condition */}
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                <div className="flex items-center gap-2 mb-2">
                  <Info className="w-4 h-4 text-gray-600" />
                  <p className="text-xs font-semibold text-gray-600 uppercase">Condition</p>
                </div>
                {editMode ? (
                  <input
                    name="condition"
                    value={form.condition || ""}
                    onChange={handleChange}
                    className="border border-gray-300 rounded-lg w-full px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                ) : (
                  <p className="text-sm font-semibold text-gray-900">{form.condition || "N/A"}</p>
                )}
              </div>

              {/* Description */}
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                <div className="flex items-center gap-2 mb-2">
                  <Info className="w-4 h-4 text-gray-600" />
                  <p className="text-xs font-semibold text-gray-600 uppercase">Description</p>
                </div>
                {editMode ? (
                  <textarea
                    name="description"
                    value={form.description || ""}
                    onChange={handleChange}
                    rows="3"
                    className="border border-gray-300 rounded-lg w-full px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 bg-white resize-none"
                  />
                ) : (
                  <p className="text-sm text-gray-800">{form.description || "No description"}</p>
                )}
              </div>

              {/* Metadata */}
              <div className="pt-4 border-t border-gray-200 space-y-2">
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Updated: {new Date(asset.last_updated).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function InfoField({ icon, label, value, editMode, onChange, name }) {
  return (
    <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-3 border border-gray-200">
      <div className="flex items-center gap-2 mb-2">
        <div className="text-blue-600">
          {React.cloneElement(icon, { className: "w-4 h-4" })}
        </div>
        <p className="text-xs font-semibold text-gray-600 uppercase">{label}</p>
      </div>
      {editMode ? (
        <input
          name={name}
          value={value || ""}
          onChange={onChange}
          className="border border-gray-300 rounded-lg w-full px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-blue-500 bg-white"
        />
      ) : (
        <p className="text-sm font-bold text-gray-900 truncate">{value || "N/A"}</p>
      )}
    </div>
  );
}

function AssetCard({ asset, onClick }) {
  return (
    <div
      onClick={onClick}
      className="bg-white border border-gray-200 rounded-2xl shadow-md hover:shadow-xl transition-all cursor-pointer overflow-hidden group"
    >
      <div className="relative overflow-hidden h-36 sm:h-44 bg-gray-100">
        <img
          src={asset.imageUrl || `https://source.unsplash.com/400x300/?equipment,${asset.type}`}
          alt={asset.name}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
          onError={(e) => {
            e.target.src = 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=400&h=300&fit=crop';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
        <div className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-bold text-white shadow-lg ${
          asset.status?.toLowerCase() === "operational" || asset.status?.toLowerCase() === "available"
            ? "bg-green-500"
            : asset.status?.toLowerCase() === "maintenance"
            ? "bg-yellow-500"
            : "bg-blue-500"
        }`}>
          {asset.status}
        </div>
      </div>
      <div className="p-3 sm:p-4">
        <h4 className="font-bold text-gray-900 text-sm mb-1 truncate">{asset.name}</h4>
        <p className="text-xs text-gray-500 font-mono mb-3 truncate">{asset.id}</p>
        <div className="flex items-center justify-between text-xs text-gray-600">
          <span className="flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            Room {asset.room}
          </span>
          <span className="flex items-center gap-1">
            <Layers className="w-3 h-3" />
            {asset.floor}
          </span>
        </div>
      </div>
    </div>
  );
}

function AssetListItem({ asset, onClick }) {
  return (
    <div
      onClick={onClick}
      className="flex items-center bg-white border border-gray-200 rounded-xl p-3 sm:p-4 hover:shadow-lg transition-all cursor-pointer group"
    >
      <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden mr-3 sm:mr-4 flex-shrink-0 bg-gray-100 border border-gray-200">
        <img
          src={asset.imageUrl || `https://source.unsplash.com/100x100/?equipment,${asset.type}`}
          alt={asset.name}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
          onError={(e) => {
            e.target.src = 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=100&h=100&fit=crop';
          }}
        />
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="font-bold text-gray-900 text-sm truncate">{asset.name}</h4>
        <p className="text-xs text-gray-500 mt-1 font-mono truncate">{asset.id}</p>
        <div className="flex items-center gap-2 sm:gap-3 mt-2 text-xs text-gray-600">
          <span className="flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            Room {asset.room}
          </span>
          <span>•</span>
          <span className="flex items-center gap-1">
            <Layers className="w-3 h-3" />
            {asset.floor}
          </span>
        </div>
      </div>
      <span className={`px-2 sm:px-3 py-1 sm:py-1.5 rounded-full text-xs font-bold ml-2 sm:ml-4 flex-shrink-0 ${
        asset.status?.toLowerCase() === "operational" || asset.status?.toLowerCase() === "available"
          ? "bg-green-100 text-green-700"
          : asset.status?.toLowerCase() === "maintenance"
          ? "bg-yellow-100 text-yellow-700"
          : "bg-blue-100 text-blue-700"
      }`}>
        {asset.status}
      </span>
    </div>
  );
}