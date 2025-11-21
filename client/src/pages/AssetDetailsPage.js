// client/src/pages/AssetDetailsPage.js
import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from '../config';
import { motion } from "framer-motion";
import {
  ArrowLeft,
  MapPin,
  Loader2,
  Download,
  Building2,
  User,
  Barcode,
  Clock,
  Users,
  FileText,
  Edit,
  Save,
  X,
  Package,
  Layers,
  AlertCircle,
  Calendar,
  Info,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export default function AssetDetailsPage() {
  const { assetId } = useParams();
  const navigate = useNavigate();
  const [asset, setAsset] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editedAsset, setEditedAsset] = useState(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [notification, setNotification] = useState(null);

  const showNotification = (message, type = "info") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  useEffect(() => {
    fetchAssetDetails();
  }, [assetId]);

  const fetchAssetDetails = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE_URL}/assets/${assetId}`);
      setAsset(response.data);
      setEditedAsset(response.data);
    } catch (err) {
      console.error("Error fetching asset details:", err);
      showNotification("Failed to load asset details", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const response = await axios.put(`${API_BASE_URL}/assets/${assetId}`, editedAsset);
      setAsset(response.data);
      setEditedAsset(response.data);
      setIsEditing(false);
      showNotification("Asset updated successfully", "success");
    } catch (err) {
      console.error("Error updating asset:", err);
      showNotification("Failed to update asset", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditedAsset({ ...asset });
    setIsEditing(false);
  };

  const handleDownloadData = () => {
    const data = {
      assetNumber: asset.id,
      managementLocation: "To be configured",
      productName: asset.name,
      companyName: "To be configured",
      qrCode: "To be generated",
      userName: asset.user || "To be configured",
      actualUserName: asset.actual_user || "To be configured",
      building: asset.building,
      floor: asset.floor,
      room: asset.room,
      status: asset.status,
      condition: asset.condition || "N/A",
      description: asset.description || "N/A",
      notes: asset.notes || "N/A",
      lastUpdated: asset.last_updated,
      createdAt: asset.created_at,
      coordinates: asset.lat && asset.lon ? `${asset.lat}, ${asset.lon}` : "N/A"
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `asset-${asset.id}-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showNotification("Asset data downloaded successfully", "success");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
        <div className="text-center">
          <Loader2 className="w-16 h-16 text-indigo-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-700 text-lg font-semibold">Loading asset details...</p>
        </div>
      </div>
    );
  }

  if (!asset) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 p-4">
        <div className="bg-white rounded-3xl shadow-2xl p-12 text-center max-w-md border border-gray-100">
          <AlertCircle className="w-20 h-20 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Asset Not Found</h2>
          <p className="text-gray-600 mb-6">The asset you're looking for doesn't exist.</p>
          <button 
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold py-3 px-6 rounded-xl transition-all shadow-lg"
          >
            <ArrowLeft className="w-5 h-5" />
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const assetImages = asset.image_url ? [asset.image_url] : [];
  const placeholderImage = 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=1200&h=800&fit=crop';
  const displayImages = assetImages.length > 0 ? assetImages : [placeholderImage];

  const nextImage = () => setSelectedImageIndex((prev) => (prev + 1) % displayImages.length);
  const prevImage = () => setSelectedImageIndex((prev) => (prev - 1 + displayImages.length) % displayImages.length);

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      {/* Notification */}
      {notification && (
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -50 }}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50"
        >
          <div className={`px-6 py-3 rounded-xl shadow-2xl flex items-center gap-2 ${
            notification.type === "success" 
              ? "bg-gradient-to-r from-green-500 to-emerald-500" 
              : notification.type === "error"
              ? "bg-gradient-to-r from-red-500 to-pink-500"
              : "bg-gradient-to-r from-blue-500 to-indigo-500"
          } text-white font-semibold min-w-[280px] justify-center`}>
            {notification.message}
          </div>
        </motion.div>
      )}

      {/* Header */}
      <header className="bg-white/80 backdrop-blur-xl border-b border-gray-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate(-1)}
                className="flex items-center gap-2 text-indigo-600 hover:text-indigo-700 font-semibold group"
              >
                <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                <span className="hidden sm:inline">Back</span>
              </button>
              <div className="h-8 w-px bg-gray-300"></div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Asset Details</h1>
                <p className="text-sm text-gray-600 mt-0.5">{asset.building}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isEditing ? (
                <>
                  <button
                    onClick={handleCancel}
                    disabled={saving}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium transition-all shadow-sm disabled:opacity-50"
                  >
                    <X className="w-4 h-4" />
                    <span className="hidden sm:inline">Cancel</span>
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-lg font-medium transition-all shadow-sm disabled:opacity-50"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span className="hidden sm:inline">Saving...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        <span className="hidden sm:inline">Save</span>
                      </>
                    )}
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={handleDownloadData}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium transition-all shadow-sm"
                  >
                    <Download className="w-4 h-4" />
                    <span className="hidden sm:inline">Download</span>
                  </button>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-lg font-medium transition-all shadow-sm"
                  >
                    <Edit className="w-4 h-4" />
                    <span className="hidden sm:inline">Edit</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* LEFT COLUMN - Images & Location */}
          <div className="lg:col-span-1 space-y-6">
            {/* Image Gallery */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
              <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-3">
                <h3 className="text-sm font-semibold text-white">Asset Images</h3>
              </div>
              <div className="p-4">
                {/* Main Image */}
                <div className="relative aspect-square rounded-xl overflow-hidden bg-gray-100 mb-3">
                  <img
                    src={displayImages[selectedImageIndex]}
                    alt={asset.name}
                    className="w-full h-full object-cover"
                    onError={(e) => e.target.src = placeholderImage}
                  />
                  {displayImages.length > 1 && (
                    <>
                      <button
                        onClick={prevImage}
                        className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/90 p-2 rounded-full shadow-lg hover:bg-white transition-all"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        onClick={nextImage}
                        className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/90 p-2 rounded-full shadow-lg hover:bg-white transition-all"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-black/50 text-white text-xs px-3 py-1 rounded-full">
                        {selectedImageIndex + 1} / {displayImages.length}
                      </div>
                    </>
                  )}
                </div>

                {/* Thumbnails */}
                {displayImages.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto">
                    {displayImages.map((img, idx) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedImageIndex(idx)}
                        className={`w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 border-2 transition-all ${
                          selectedImageIndex === idx ? "border-indigo-600 ring-2 ring-indigo-200" : "border-gray-200"
                        }`}
                      >
                        <img src={img} alt="" className="w-full h-full object-cover" onError={(e) => e.target.src = placeholderImage} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Location Info */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
              <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-3">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  Location Details
                </h3>
              </div>
              <div className="p-4 space-y-3">
                <InfoField icon={Building2} label="Building" value={asset.building} color="indigo" />
                <InfoField icon={Layers} label="Floor" value={asset.floor} color="purple" />
                <InfoField icon={MapPin} label="Room" value={`Room ${asset.room}`} color="pink" />
                {asset.lat && asset.lon && (
                  <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                    <p className="text-xs font-semibold text-gray-600 mb-1">GPS Coordinates</p>
                    <p className="text-sm text-gray-800 font-mono">{asset.lat.toFixed(6)}, {asset.lon.toFixed(6)}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Recent Changes */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
              <div className="bg-yellow-100 px-4 py-3 border-b border-yellow-200">
                <h3 className="text-sm font-semibold text-yellow-800 flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Recent Activity
                </h3>
              </div>
              <div className="p-4 space-y-2">
                <div className="bg-yellow-50 rounded-lg p-3 border border-yellow-100">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs text-gray-600">
                      {new Date(asset.last_updated || asset.created_at).toLocaleDateString('en-US', { 
                        month: 'short', 
                        day: 'numeric', 
                        year: 'numeric' 
                      })}
                    </p>
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-semibold">Latest</span>
                  </div>
                  <p className="text-sm text-gray-700">{asset.notes || "No recent changes recorded"}</p>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN - Asset Information */}
          <div className="lg:col-span-2 space-y-6">
            {/* Primary Information */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
              <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-3">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Package className="w-4 h-4" />
                  Primary Information
                </h3>
              </div>
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <DetailCard
                    icon={Barcode}
                    label="Asset Number"
                    value={asset.id}
                    bgColor="bg-indigo-50"
                    borderColor="border-indigo-200"
                    iconColor="text-indigo-600"
                    editable={false}
                  />
                  <DetailCard
                    icon={FileText}
                    label="Product Name"
                    value={isEditing ? editedAsset.name : asset.name}
                    bgColor="bg-green-50"
                    borderColor="border-green-200"
                    iconColor="text-green-600"
                    editable={isEditing}
                    onChange={(val) => setEditedAsset({ ...editedAsset, name: val })}
                  />
                </div>

                {asset.description && (
                  <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <div className="flex items-center gap-2 mb-2">
                      <Info className="w-4 h-4 text-gray-600" />
                      <p className="text-sm font-semibold text-gray-700">Description</p>
                    </div>
                    <p className="text-sm text-gray-700">{asset.description}</p>
                  </div>
                )}
              </div>
            </div>

            {/* User Information */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
              <div className="bg-gradient-to-r from-purple-600 to-pink-600 px-4 py-3">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  User Assignment
                </h3>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <DetailCard
                    icon={User}
                    label="Assigned User"
                    value={isEditing ? editedAsset.user : asset.user || "Unassigned"}
                    placeholder="Unassigned"
                    bgColor="bg-purple-50"
                    borderColor="border-purple-200"
                    iconColor="text-purple-600"
                    editable={isEditing}
                    onChange={(val) => setEditedAsset({ ...editedAsset, user: val })}
                  />
                  <DetailCard
                    icon={Users}
                    label="Actual User"
                    value={isEditing ? editedAsset.actual_user : asset.actual_user || "N/A"}
                    placeholder="N/A"
                    bgColor="bg-purple-50"
                    borderColor="border-purple-200"
                    iconColor="text-purple-600"
                    editable={isEditing}
                    onChange={(val) => setEditedAsset({ ...editedAsset, actual_user: val })}
                  />
                </div>
              </div>
            </div>

            {/* Status & Condition */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
              <div className="bg-gradient-to-r from-blue-600 to-cyan-600 px-4 py-3">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  Status & Condition
                </h3>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                    <p className="text-xs font-semibold text-blue-700 mb-2">Status</p>
                    <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                      asset.status?.toLowerCase() === 'operational' 
                        ? 'bg-green-100 text-green-700'
                        : asset.status?.toLowerCase() === 'maintenance'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-yellow-100 text-yellow-700'
                    }`}>
                      {asset.status || 'Unknown'}
                    </span>
                  </div>
                  <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                    <p className="text-xs font-semibold text-blue-700 mb-2">Condition</p>
                    <p className="text-sm font-medium text-gray-800">{asset.condition || 'N/A'}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Notes */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
              <div className="bg-gradient-to-r from-gray-600 to-gray-700 px-4 py-3">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  Notes & Additional Information
                </h3>
              </div>
              <div className="p-6">
                {isEditing ? (
                  <textarea
                    value={editedAsset.notes || ""}
                    onChange={(e) => setEditedAsset({ ...editedAsset, notes: e.target.value })}
                    placeholder="Add notes about this asset..."
                    rows={4}
                    className="w-full text-sm text-gray-700 border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none"
                  />
                ) : (
                  <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 min-h-[100px]">
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">
                      {asset.notes || "No additional notes available"}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Metadata */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
              <div className="bg-gradient-to-r from-gray-500 to-gray-600 px-4 py-3">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  System Information
                </h3>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <p className="text-xs font-semibold text-gray-600 mb-1">Created</p>
                    <p className="text-sm text-gray-800">
                      {new Date(asset.created_at).toLocaleString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <p className="text-xs font-semibold text-gray-600 mb-1">Last Updated</p>
                    <p className="text-sm text-gray-800">
                      {new Date(asset.last_updated).toLocaleString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

// Reusable Components
function InfoField({ icon: Icon, label, value, color }) {
  return (
    <div className="flex items-center gap-3">
      <div className={`p-2 rounded-lg bg-${color}-100`}>
        <Icon className={`w-4 h-4 text-${color}-600`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-gray-600">{label}</p>
        <p className="text-sm font-semibold text-gray-900 truncate">{value}</p>
      </div>
    </div>
  );
}

function DetailCard({ icon: Icon, label, value, placeholder, bgColor, borderColor, iconColor, editable, onChange }) {
  return (
    <div className={`${bgColor} rounded-lg p-4 border ${borderColor}`}>
      <div className="flex items-center gap-2 mb-2">
        <Icon className={`w-4 h-4 ${iconColor}`} />
        <p className="text-xs font-semibold text-gray-700 uppercase">{label}</p>
      </div>
      {editable ? (
        <input
          type="text"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full text-sm font-semibold text-gray-900 border border-gray-300 rounded px-3 py-2 focus:ring-2 focus:ring-indigo-500"
        />
      ) : (
        <p className="text-sm font-semibold text-gray-900">{value}</p>
      )}
    </div>
  );
}