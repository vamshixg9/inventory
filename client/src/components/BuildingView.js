// client/src/components/BuildingView.js - PRODUCTION READY v2.0
import React, { useEffect, useState, useMemo, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import axios from "axios";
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
} from "lucide-react";

export default function BuildingView() {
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

  // Show notification
  const showNotification = (message, type = "info") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  // Fetch building assets
  const fetchAssets = useCallback(async (isRefresh = false) => {
    if (!id) return;
    
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const res = await axios.get(`http://localhost:5000/api/assets?building=${encodeURIComponent(id)}`);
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

  // Floors & Rooms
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

  // Asset counts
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

  // Filtered assets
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

  // Export filtered assets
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

  // Clear all filters
  const clearFilters = () => {
    setSelectedFloor("");
    setSelectedRoom("");
    setSearchTerm("");
    setStatusFilter("all");
    showNotification("Filters cleared", "info");
  };

  if (loading)
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-gray-50 to-blue-50/30">
        <div className="text-center">
          <Loader2 className="w-16 h-16 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600 text-lg font-medium">Loading assets...</p>
          <p className="text-gray-500 text-sm mt-2">{decodeURIComponent(id)}</p>
        </div>
      </div>
    );

  if (!assets.length)
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-gradient-to-br from-gray-50 to-blue-50/30">
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center max-w-md border border-gray-200">
          <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-10 h-10 text-gray-400" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">No Assets Found</h2>
          <p className="text-gray-600 mb-6">The building "{decodeURIComponent(id)}" has no assets in the system.</p>
          <Link 
            to="/" 
            className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold py-3 px-6 rounded-xl transition-all shadow-lg hover:shadow-xl"
          >
            <ArrowLeft className="w-5 h-5" />
            Return to Dashboard
          </Link>
        </div>
      </div>
    );

  const hasActiveFilters = selectedFloor || selectedRoom || searchTerm || statusFilter !== "all";

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/20 to-gray-50">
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

      {/* Modern Sidebar */}
      <aside className="w-80 bg-white/80 backdrop-blur-xl border-r border-gray-200 p-6 flex flex-col shadow-sm sticky top-0 h-screen overflow-y-auto">
        <Link
          to="/"
          className="flex items-center gap-2 mb-8 text-blue-600 hover:text-blue-700 font-semibold transition-colors group"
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

        {/* Floor Selection */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">Floors</h3>
            </div>
            {selectedFloor && (
              <button
                onClick={() => {
                  setSelectedFloor("");
                  setSelectedRoom("");
                }}
                className="text-xs text-blue-600 hover:text-blue-700"
              >
                Clear
              </button>
            )}
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {floors.map((floor) => (
              <motion.button
                key={floor}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  setSelectedFloor(floor);
                  setSelectedRoom("");
                }}
                className={`w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  selectedFloor === floor
                    ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-500/30"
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
              </motion.button>
            ))}
          </div>
        </div>

        {/* Room Selection */}
        {rooms.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">Rooms</h3>
              </div>
              {selectedRoom && (
                <button
                  onClick={() => setSelectedRoom("")}
                  className="text-xs text-blue-600 hover:text-blue-700"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {rooms.map((room) => (
                <motion.button
                  key={room}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setSelectedRoom(room)}
                  className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    selectedRoom === room
                      ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-500/30"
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
                </motion.button>
              ))}
            </div>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-y-auto">
        {/* Header Controls */}
        <div className="flex flex-wrap items-center justify-between mb-8 gap-4">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">
              {selectedRoom
                ? `Room ${selectedRoom}`
                : selectedFloor
                ? selectedFloor
                : "All Assets"}
            </h2>
            <p className="text-sm text-gray-600 mt-1 flex items-center gap-2">
              <span className="inline-flex items-center gap-1">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="font-semibold text-gray-800">{filteredAssets.length}</span> assets
                {hasActiveFilters && <span className="text-gray-500">filtered</span>}
              </span>
            </p>
          </div>

          {/* Controls */}
          <div className="flex gap-3 items-center flex-wrap">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name or ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white w-64"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-gray-300 rounded-xl px-4 py-2.5 text-sm text-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white font-medium"
            >
              <option value="all">All Status</option>
              <option value="operational">Operational</option>
              <option value="available">Available</option>
              <option value="maintenance">Maintenance</option>
            </select>

            <button
              onClick={exportAssets}
              disabled={filteredAssets.length === 0}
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

            <div className="flex bg-gray-100 rounded-xl overflow-hidden p-1 border border-gray-200">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-2.5 rounded-lg transition-all ${
                  viewMode === "grid"
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-gray-600 hover:text-gray-900"
                }`}
                title="Grid view"
              >
                <LayoutGrid className="w-5 h-5" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`p-2.5 rounded-lg transition-all ${
                  viewMode === "list"
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-gray-600 hover:text-gray-900"
                }`}
                title="List view"
              >
                <List className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Asset Display */}
        <AnimatePresence mode="wait">
          {filteredAssets.length > 0 ? (
            viewMode === "grid" ? (
              <motion.div
                key="grid"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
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
                exit={{ opacity: 0 }}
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
              className="text-center py-20"
            >
              <div className="inline-block p-8 bg-gray-100 rounded-full mb-6">
                <Search className="w-16 h-16 text-gray-400" />
              </div>
              <h3 className="text-xl font-bold text-gray-700 mb-2">No assets found</h3>
              <p className="text-gray-500 mb-4">Try adjusting your filters or search term</p>
              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-all"
                >
                  Clear All Filters
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Centered Asset Detail Modal */}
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
    </div>
  );
}

/* Centered Asset Detail Modal - PRODUCTION READY */
function CenteredAssetModal({ asset, onClose, onUpdate }) {
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({ ...asset });
  const [preview, setPreview] = useState(asset.imageUrl || "");
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file size (max 5MB)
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

      const res = await axios.put(`http://localhost:5000/api/assets/${asset.id}`, updated);
      let updatedAsset = res.data;

      if (form.imageFile) {
        const formData = new FormData();
        formData.append("image", form.imageFile);

        const imgRes = await axios.post(
          `http://localhost:5000/api/assets/${asset.id}/upload-image`,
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
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden border border-gray-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4 flex items-center justify-between z-10 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-lg">
              <Info className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">Asset Details</h3>
              <p className="text-blue-100 text-sm">ID: {asset.id}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white hover:bg-white/20 p-2 rounded-lg transition-all"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Modal Content - Scrollable */}
        <div className="overflow-y-auto max-h-[calc(90vh-80px)]">
          <div className="grid md:grid-cols-2 gap-6 p-6">
            {/* Left Column - Image */}
            <div className="space-y-4">
              <div className="relative rounded-xl overflow-hidden shadow-lg border border-gray-200 bg-gray-100">
                <img
                  src={preview || `https://source.unsplash.com/800x600/?equipment,${asset.type}`}
                  alt={asset.name}
                  className="w-full h-80 object-cover object-center"
                  onError={(e) => {
                    e.target.src = 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=800&h=600&fit=crop';
                  }}
                />
                <div className={`absolute top-3 right-3 px-3 py-1.5 rounded-full text-xs font-bold text-white shadow-lg ${
                  asset.status?.toLowerCase() === "operational" || asset.status?.toLowerCase() === "available"
                    ? "bg-green-500"
                    : asset.status?.toLowerCase() === "maintenance"
                    ? "bg-yellow-500"
                    : "bg-gray-500"
                }`}>
                  {asset.status}
                </div>
              </div>

              {/* Change Image */}
              {editMode && (
                <div className="bg-blue-50 rounded-xl p-4 border-2 border-dashed border-blue-300">
                  <label className="block text-sm font-semibold text-blue-900 mb-2">
                    Change Asset Image
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700 cursor-pointer transition-all"
                  />
                  <p className="text-xs text-blue-600 mt-2">Max file size: 5MB</p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3">
                {editMode ? (
                  <>
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-semibold transition-all shadow-lg hover:shadow-xl bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white disabled:opacity-50"
                    >
                      {saving ? (
                        <>
                          <RefreshCw className="w-5 h-5 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Check className="w-5 h-5" />
                          Save Changes
                        </>
                      )}
                    </button>
                    <button
                      onClick={handleCancel}
                      disabled={saving}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-semibold transition-all bg-gray-100 hover:bg-gray-200 text-gray-700 disabled:opacity-50"
                    >
                      <X className="w-5 h-5" />
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => setEditMode(true)}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-semibold transition-all shadow-lg hover:shadow-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white"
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
                  <p className="text-xs font-semibold text-blue-700 uppercase tracking-wider">Asset Name</p>
                </div>
                {editMode ? (
                  <input
                    name="name"
                    value={form.name || ""}
                    onChange={handleChange}
                    className="border border-blue-300 rounded-lg w-full px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                    placeholder="Enter asset name"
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
                  <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</p>
                </div>
                {editMode ? (
                  <select
                    name="status"
                    value={form.status || ""}
                    onChange={handleChange}
                    className="border border-gray-300 rounded-lg w-full px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                  >
                    <option value="Operational">Operational</option>
                    <option value="available">Available</option>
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
                  <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider">Condition</p>
                </div>
                {editMode ? (
                  <input
                    name="condition"
                    value={form.condition || ""}
                    onChange={handleChange}
                    className="border border-gray-300 rounded-lg w-full px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                    placeholder="e.g., Good, Fair, Poor"
                  />
                ) : (
                  <p className="text-sm font-semibold text-gray-900">{form.condition || "N/A"}</p>
                )}
              </div>

              {/* Description */}
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                <div className="flex items-center gap-2 mb-2">
                  <Info className="w-4 h-4 text-gray-600" />
                  <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider">Description</p>
                </div>
                {editMode ? (
                  <textarea
                    name="description"
                    value={form.description || ""}
                    onChange={handleChange}
                    rows="3"
                    className="border border-gray-300 rounded-lg w-full px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white resize-none"
                    placeholder="Enter asset description..."
                  />
                ) : (
                  <p className="text-sm text-gray-800">{form.description || "No description available"}</p>
                )}
              </div>

              {/* Notes */}
              {(form.notes || editMode) && (
                <div className="bg-yellow-50 rounded-xl p-4 border border-yellow-200">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertCircle className="w-4 h-4 text-yellow-600" />
                    <p className="text-xs font-semibold text-yellow-700 uppercase tracking-wider">Notes</p>
                  </div>
                  {editMode ? (
                    <textarea
                      name="notes"
                      value={form.notes || ""}
                      onChange={handleChange}
                      rows="2"
                      className="border border-yellow-300 rounded-lg w-full px-3 py-2 text-sm focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 bg-white resize-none"
                      placeholder="Add special notes..."
                    />
                  ) : (
                    <p className="text-sm text-yellow-800">{form.notes}</p>
                  )}
                </div>
              )}

              {/* Metadata */}
              <div className="pt-4 border-t border-gray-200 space-y-2">
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Last Updated: {new Date(asset.last_updated).toLocaleString()}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <Tag className="w-3.5 h-3.5" />
                  <span className="font-mono">{asset.id}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* Info Field Component */
function InfoField({ icon, label, value, editMode, onChange, name }) {
  return (
    <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-3 border border-gray-200">
      <div className="flex items-center gap-2 mb-2">
        <div className="text-blue-600">
          {React.cloneElement(icon, { className: "w-4 h-4" })}
        </div>
        <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider">{label}</p>
      </div>
      {editMode ? (
        <input
          name={name}
          value={value || ""}
          onChange={onChange}
          className="border border-gray-300 rounded-lg w-full px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
          placeholder={`Enter ${label.toLowerCase()}`}
        />
      ) : (
        <p className="text-sm font-bold text-gray-900 truncate" title={value || "N/A"}>{value || "N/A"}</p>
      )}
    </div>
  );
}

/* Asset Card - PRODUCTION READY */
function AssetCard({ asset, onClick }) {
  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="bg-white border border-gray-200 rounded-2xl shadow-md hover:shadow-xl transition-all cursor-pointer overflow-hidden group"
    >
      <div className="relative overflow-hidden h-44 flex-shrink-0 bg-gray-100">
        <img
          src={asset.imageUrl || `https://source.unsplash.com/400x300/?lab,equipment,${asset.type}`}
          alt={asset.name}
          className="w-full h-full object-cover object-center group-hover:scale-110 transition-transform duration-500"
          onError={(e) => {
            e.target.src = 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=400&h=300&fit=crop';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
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
      <div className="p-4">
        <h4 className="font-bold text-gray-900 text-sm mb-1 truncate" title={asset.name}>{asset.name}</h4>
        <p className="text-xs text-gray-500 font-mono mb-3 truncate" title={asset.id}>{asset.id}</p>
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
    </motion.div>
  );
}

/* Asset List Item - PRODUCTION READY */
function AssetListItem({ asset, onClick }) {
  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      onClick={onClick}
      className="flex items-center bg-white border border-gray-200 rounded-xl p-4 hover:shadow-lg transition-all cursor-pointer group"
    >
      <div className="relative w-20 h-20 rounded-lg overflow-hidden mr-4 flex-shrink-0 bg-gray-100 border border-gray-200">
        <img
          src={asset.imageUrl || `https://source.unsplash.com/100x100/?equipment,${asset.type}`}
          alt={asset.name}
          className="w-full h-full object-cover object-center group-hover:scale-110 transition-transform duration-300"
          onError={(e) => {
            e.target.src = 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=100&h=100&fit=crop';
          }}
        />
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="font-bold text-gray-900 text-sm truncate" title={asset.name}>{asset.name}</h4>
        <p className="text-xs text-gray-500 mt-1 font-mono truncate" title={asset.id}>{asset.id}</p>
        <div className="flex items-center gap-3 mt-2 text-xs text-gray-600">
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
      <span className={`px-3 py-1.5 rounded-full text-xs font-bold ml-4 flex-shrink-0 ${
        asset.status?.toLowerCase() === "operational" || asset.status?.toLowerCase() === "available"
          ? "bg-green-100 text-green-700"
          : asset.status?.toLowerCase() === "maintenance"
          ? "bg-yellow-100 text-yellow-700"
          : "bg-blue-100 text-blue-700"
      }`}>
        {asset.status}
      </span>
    </motion.div>
  );
}