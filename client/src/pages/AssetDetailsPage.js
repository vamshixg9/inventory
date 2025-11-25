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
      invoiceNumber: asset.invoice_number || "To be configured",
      managementLocation: asset.management_location || "To be configured",
      productName: asset.name,
      companyName: asset.company_name || "To be configured",
      purchaseAmount: asset.purchase_amount || "To be configured",
      qrCode: asset.qr_code || "To be generated",
      userName: asset.user || "To be configured",
      actualUserName: asset.actual_user || "To be configured",
      installationLocation: asset.installation_location || `${asset.building} ${asset.floor} Room ${asset.room}`,
      parentAssetId: asset.parent_asset_id || "None",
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

  // Add multiple placeholder images for testing
  const placeholderImages = [
    'https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=1200&h=800&fit=crop',
    'https://images.unsplash.com/photo-1484788984921-03950022c9ef?w=1200&h=800&fit=crop',
    'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=1200&h=800&fit=crop',
  ];
  const assetImages = asset.image_url ? [asset.image_url] : [];
  const displayImages = assetImages.length > 0 ? assetImages : placeholderImages;
  const placeholderImage = placeholderImages[0]; // For error fallback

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
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="grid grid-cols-1 gap-3">
          {/* MAIN CONTENT - Single Column */}
          <div className="space-y-3">
            {/* Compact Grid Layout - Everything in one view */}
            <div className="grid grid-cols-12 gap-3">
              {/* LEFT: Image + Location (col-span-4) */}
              <div className="col-span-12 lg:col-span-4 space-y-2">
                {/* Amazon-Style Image Gallery */}
                <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden p-2">
                  <div className="flex gap-2">
                    {/* LEFT: Thumbnails (Amazon style) */}
                    {displayImages.length >= 1 && (
                      <div className="flex flex-col gap-2 w-16">
                        {displayImages.map((img, idx) => (
                          <button
                            key={idx}
                            onClick={() => setSelectedImageIndex(idx)}
                            className={`w-14 h-14 rounded border-2 transition-all overflow-hidden flex-shrink-0 ${
                              selectedImageIndex === idx 
                                ? "border-indigo-600 ring-2 ring-indigo-200" 
                                : "border-gray-200 hover:border-gray-400"
                            }`}
                          >
                            <img 
                              src={img} 
                              alt="" 
                              className="w-full h-full object-cover" 
                              onError={(e) => e.target.src = placeholderImage} 
                            />
                          </button>
                        ))}
                      </div>
                    )}
                    
                    {/* RIGHT: Main Image */}
                    <div className="flex-1 relative aspect-video rounded overflow-hidden bg-gray-100">
                      <img
                        src={displayImages[selectedImageIndex]}
                        alt={asset.name}
                        className="w-full h-full object-cover"
                        onError={(e) => e.target.src = placeholderImage}
                      />
                    </div>
                  </div>
                </div>

                {/* Compact Location */}
                <div className="bg-white rounded-lg shadow border border-gray-200 p-2">
                  <div className="flex items-center gap-1 mb-2">
                    <MapPin className="w-3 h-3 text-indigo-600" />
                    <p className="text-xs font-bold text-gray-700">Location</p>
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Building:</span>
                      <span className="font-semibold text-gray-900">{asset.building}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Floor:</span>
                      <span className="font-semibold text-gray-900">{asset.floor}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Room:</span>
                      <span className="font-semibold text-gray-900">{asset.room}</span>
                    </div>
                  </div>
                </div>

                {/* Recent Activity - Last 3 Changes (変更履歴を最大3件) */}
                <div className="bg-yellow-50 rounded-lg border border-yellow-200 p-2">
                  <div className="flex items-center gap-1 mb-2">
                    <Clock className="w-3 h-3 text-yellow-600" />
                    <p className="text-xs font-bold text-yellow-800">資産 36・Recent Changes (変更履歴 最大3件)</p>
                  </div>
                  <div className="space-y-1.5 max-h-32 overflow-y-auto">
                    {/* Change 1 - Most Recent */}
                    <div className="bg-white rounded p-1.5 border border-yellow-100">
                      <div className="flex items-center justify-between mb-0.5">
                        <p className="text-[9px] text-gray-500">
                          {new Date(asset.last_updated || asset.created_at).toLocaleDateString('ja-JP', { 
                            year: 'numeric',
                            month: '2-digit', 
                            day: '2-digit'
                          })}
                        </p>
                        <span className="text-[8px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full font-semibold">Latest</span>
                      </div>
                      <p className="text-[10px] text-gray-700 line-clamp-2">{asset.notes || "No recent changes recorded"}</p>
                    </div>
                    
                    {/* Change 2 - Placeholder */}
                    <div className="bg-white rounded p-1.5 border border-yellow-100 opacity-60">
                      <p className="text-[9px] text-gray-400 mb-0.5">No previous change #2</p>
                      <p className="text-[10px] text-gray-500 italic">History will appear here</p>
                    </div>
                    
                    {/* Change 3 - Placeholder */}
                    <div className="bg-white rounded p-1.5 border border-yellow-100 opacity-40">
                      <p className="text-[9px] text-gray-400 mb-0.5">No previous change #3</p>
                      <p className="text-[10px] text-gray-500 italic">History will appear here</p>
                    </div>
                  </div>
                </div>

                
              </div>

              {/* RIGHT: All Information (col-span-8) */}
              <div className="col-span-12 lg:col-span-8">
                {/* Grid: Main info on left, compact boxes on right */}
                <div className="grid grid-cols-12 gap-2">
                  {/* LEFT: Main Information (col-span-8) */}
                  <div className="col-span-12 lg:col-span-8 space-y-2">
            {/* Compact Primary Information */}
                <div className="bg-white rounded-lg shadow border border-gray-200 p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <Package className="w-4 h-4 text-indigo-600" />
                    <h3 className="text-sm font-bold text-gray-900">Primary Information</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-indigo-50 rounded p-2 border border-indigo-200">
                      <p className="text-[10px] font-bold text-indigo-700 mb-0.5">資産 2・Asset Number (資産番号)</p>
                      <p className="text-xs font-semibold text-gray-900">{asset.id}</p>
                    </div>
                    <div className="bg-orange-50 rounded p-2 border border-orange-200">
                      <p className="text-[10px] font-bold text-orange-700 mb-0.5">資産 7・Management Location (管理箇所)</p>
                      {isEditing ? (
                        <input
                          type="text"
                          value={editedAsset.management_location || ""}
                          onChange={(e) => setEditedAsset({ ...editedAsset, management_location: e.target.value })}
                          placeholder="To be configured"
                          className="w-full text-xs font-semibold border border-gray-300 rounded px-1 py-0.5"
                        />
                      ) : (
                        <p className="text-xs font-semibold text-gray-900">{asset.management_location || "To be configured"}</p>
                      )}
                    </div>
                    <div className="bg-green-50 rounded p-2 border border-green-200">
                      <p className="text-[10px] font-bold text-green-700 mb-0.5">資産 4・Product Name (品名)</p>
                      {isEditing ? (
                        <input
                          type="text"
                          value={editedAsset.name}
                          onChange={(e) => setEditedAsset({ ...editedAsset, name: e.target.value })}
                          className="w-full text-xs font-semibold border border-gray-300 rounded px-1 py-0.5"
                        />
                      ) : (
                        <p className="text-xs font-semibold text-gray-900">{asset.name}</p>
                      )}
                    </div>
                    <div className="bg-cyan-50 rounded p-2 border border-cyan-200">
                      <p className="text-[10px] font-bold text-cyan-700 mb-0.5">資産 5・Company Name (業者名)</p>
                      {isEditing ? (
                        <input
                          type="text"
                          value={editedAsset.company_name || ""}
                          onChange={(e) => setEditedAsset({ ...editedAsset, company_name: e.target.value })}
                          placeholder="To be configured"
                          className="w-full text-xs font-semibold border border-gray-300 rounded px-1 py-0.5"
                        />
                      ) : (
                        <p className="text-xs font-semibold text-gray-900">{asset.company_name || "To be configured"}</p>
                      )}
                    </div>
                  </div>
                  
                  {/* Invoice Number and Purchase Amount Row */}
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <div className="bg-teal-50 rounded p-2 border border-teal-200">
                      <p className="text-[10px] font-bold text-teal-700 mb-0.5">資産 3・Invoice Number (伝票番号)</p>
                      {isEditing ? (
                        <input
                          type="text"
                          value={editedAsset.invoice_number || ""}
                          onChange={(e) => setEditedAsset({ ...editedAsset, invoice_number: e.target.value })}
                          placeholder="2017-5-02-50-0005563"
                          className="w-full text-xs font-semibold border border-gray-300 rounded px-1 py-0.5"
                        />
                      ) : (
                        <p className="text-xs font-semibold text-gray-900 font-mono">{asset.invoice_number || "To be configured"}</p>
                      )}
                    </div>
                    <div className="bg-emerald-50 rounded p-2 border border-emerald-200">
                      <p className="text-[10px] font-bold text-emerald-700 mb-0.5">資産 10・Purchase Amount (購入金額)</p>
                      {isEditing ? (
                        <input
                          type="text"
                          value={editedAsset.purchase_amount || ""}
                          onChange={(e) => setEditedAsset({ ...editedAsset, purchase_amount: e.target.value })}
                          placeholder="999,000"
                          className="w-full text-xs font-semibold border border-gray-300 rounded px-1 py-0.5"
                        />
                      ) : (
                        <p className="text-xs font-semibold text-gray-900">
                          {asset.purchase_amount ? `¥${parseInt(asset.purchase_amount).toLocaleString()}` : "To be configured"}
                        </p>
                      )}
                    </div>
                  </div>
                  {asset.description && (
                    <div className="mt-2 bg-gray-50 rounded p-2 border border-gray-200">
                      <p className="text-[10px] font-bold text-gray-600 mb-0.5">Description</p>
                      <p className="text-xs text-gray-700 line-clamp-2">{asset.description}</p>
                    </div>
                  )}
                  
                  {/* Installation Location */}
                  <div className="mt-2 bg-violet-50 rounded p-2 border border-violet-200">
                    <p className="text-[10px] font-bold text-violet-700 mb-0.5">資産 15・Installation Location (設置場所)</p>
                    {isEditing ? (
                      <input
                        type="text"
                        value={editedAsset.installation_location || ""}
                        onChange={(e) => setEditedAsset({ ...editedAsset, installation_location: e.target.value })}
                        placeholder="ハイスループット棟 2F"
                        className="w-full text-xs font-semibold border border-gray-300 rounded px-1 py-0.5"
                      />
                    ) : (
                      <p className="text-xs font-semibold text-gray-900">
                        {asset.installation_location || `${asset.building} ${asset.floor} Room ${asset.room}`}
                      </p>
                    )}
                  </div>
                  
                  {/* QR Code Display */}
                  <div className="mt-2 bg-indigo-50 rounded p-2 border border-indigo-200">
                    <p className="text-[10px] font-bold text-indigo-700 mb-1">資産 43・QR Code (QRコード)</p>
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-16 bg-white rounded border border-indigo-300 flex items-center justify-center flex-shrink-0">
                        {asset.qr_code_url ? (
                          <img src={asset.qr_code_url} alt="QR Code" className="w-full h-full object-contain p-1" />
                        ) : (
                          <Barcode className="w-10 h-10 text-gray-400" />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="text-[10px] text-gray-600 mb-0.5">Scan to view asset</p>
                        <p className="text-[9px] text-gray-500 font-mono">{asset.qr_code || "09xxxxxxxxxx"}</p>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Parent-Child Relationships */}
                <div className="bg-white rounded-lg shadow border border-gray-200 p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <Layers className="w-4 h-4 text-blue-600" />
                    <h3 className="text-sm font-bold text-gray-900">Asset Relationships (親子関係)</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {/* Parent Asset */}
                    <div className="bg-blue-50 rounded p-2 border border-blue-200">
                      <p className="text-[10px] font-bold text-blue-700 mb-0.5">Parent Asset (親資産)</p>
                      {isEditing ? (
                        <input
                          type="text"
                          value={editedAsset.parent_asset_id || ""}
                          onChange={(e) => setEditedAsset({ ...editedAsset, parent_asset_id: e.target.value })}
                          placeholder="Asset ID"
                          className="w-full text-xs font-semibold border border-gray-300 rounded px-1 py-0.5"
                        />
                      ) : asset.parent_asset_id ? (
                        <div>
                          <p className="text-xs font-semibold text-gray-900 truncate">{asset.parent_asset_name || "Unknown"}</p>
                          <p className="text-[10px] text-gray-500 font-mono truncate">{asset.parent_asset_id}</p>
                        </div>
                      ) : (
                        <p className="text-xs text-gray-500 italic">None</p>
                      )}
                    </div>
                    {/* Child Assets */}
                    <div className="bg-blue-50 rounded p-2 border border-blue-200">
                      <p className="text-[10px] font-bold text-blue-700 mb-0.5">Child Assets (子資産)</p>
                      <p className="text-xs text-gray-500 italic">None assigned</p>
                    </div>
                  </div>
                  <div className="mt-2 bg-blue-100 rounded p-1.5">
                    <p className="text-[9px] text-blue-800 text-center">⚙️ Backend integration in progress</p>
                  </div>
                </div>

                
                  </div>

                  {/* RIGHT: Compact Side Boxes (col-span-4) */}
                  <div className="col-span-12 lg:col-span-4 space-y-2">
                    {/* Storage Location Map */}
                    <div className="bg-green-50 rounded-lg border border-green-200 p-2">
                      <div className="flex items-center gap-1 mb-1">
                        <MapPin className="w-3 h-3 text-green-600" />
                        <p className="text-[10px] font-bold text-green-700">保管場所の地図 (SP-8全景、光都プラザ、相生info)</p>
                      </div>
                      <div className="bg-white rounded border border-green-300 h-24 flex items-center justify-center">
                        {asset.lat && asset.lon ? (
                          <div className="text-center">
                            <MapPin className="w-6 h-6 text-green-500 mx-auto mb-1" />
                            <p className="text-[9px] text-gray-600">
                              {asset.lat.toFixed(4)}, {asset.lon.toFixed(4)}
                            </p>
                            <p className="text-[8px] text-gray-500 mt-0.5">Map view coming soon</p>
                          </div>
                        ) : (
                          <p className="text-[9px] text-gray-400">No location data</p>
                        )}
                      </div>
                    </div>

                    {/* System Info */}
                    <div className="bg-gray-50 rounded-lg border border-gray-200 p-2">
                      <p className="text-[10px] font-bold text-gray-600 mb-1">System Info</p>
                      <div className="space-y-0.5 text-[10px]">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Created:</span>
                          <span className="font-medium text-gray-900">{new Date(asset.created_at).toLocaleDateString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Updated:</span>
                          <span className="font-medium text-gray-900">{new Date(asset.last_updated).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>

                    {/* User Assignment - Compact */}
                    <div className="bg-white rounded-lg shadow border border-gray-200 p-2">
                      <div className="flex items-center gap-1 mb-2">
                        <Users className="w-3 h-3 text-purple-600" />
                        <p className="text-[10px] font-bold text-gray-700">User Assignment</p>
                      </div>
                      <div className="space-y-1.5">
                        <div className="bg-purple-50 rounded p-1.5 border border-purple-200">
                          <p className="text-[9px] font-bold text-purple-700 mb-0.5">資産 13・Assigned User</p>
                          {isEditing ? (
                            <input
                              type="text"
                              value={editedAsset.user || ""}
                              onChange={(e) => setEditedAsset({ ...editedAsset, user: e.target.value })}
                              placeholder="Unassigned"
                              className="w-full text-[10px] font-semibold border border-gray-300 rounded px-1 py-0.5"
                            />
                          ) : (
                            <p className="text-[10px] font-semibold text-gray-900">{asset.user || "Unassigned"}</p>
                          )}
                        </div>
                        <div className="bg-purple-50 rounded p-1.5 border border-purple-200">
                          <p className="text-[9px] font-bold text-purple-700 mb-0.5">資産 29・Actual User</p>
                          {isEditing ? (
                            <input
                              type="text"
                              value={editedAsset.actual_user || ""}
                              onChange={(e) => setEditedAsset({ ...editedAsset, actual_user: e.target.value })}
                              placeholder="N/A"
                              className="w-full text-[10px] font-semibold border border-gray-300 rounded px-1 py-0.5"
                            />
                          ) : (
                            <p className="text-[10px] font-semibold text-gray-900">{asset.actual_user || "N/A"}</p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Notes - Compact */}
                    <div className="bg-white rounded-lg shadow border border-gray-200 p-2">
                      <div className="flex items-center gap-1 mb-2">
                        <FileText className="w-3 h-3 text-gray-600" />
                        <p className="text-[10px] font-bold text-gray-700">Notes</p>
                      </div>
                      {isEditing ? (
                        <textarea
                          value={editedAsset.notes || ""}
                          onChange={(e) => setEditedAsset({ ...editedAsset, notes: e.target.value })}
                          placeholder="Add notes..."
                          rows={4}
                          className="w-full text-[10px] text-gray-700 border border-gray-300 rounded px-2 py-1 focus:ring-2 focus:ring-indigo-500 resize-none"
                        />
                      ) : (
                        <div className="bg-gray-50 rounded p-1.5 border border-gray-200 max-h-24 overflow-y-auto">
                          <p className="text-[10px] text-gray-700">{asset.notes || "No additional notes"}</p>
                        </div>
                      )}
                    </div>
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
    <div className={`${bgColor} rounded-lg p-2 border ${borderColor}`}>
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