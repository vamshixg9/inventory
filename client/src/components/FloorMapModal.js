// client/src/components/FloorMapModal.js - FULLY RESPONSIVE v3.0
import React, { useState, useMemo } from "react";
import { X, ChevronDown, Layers, MapPin, Info, Package } from "lucide-react";
import { API_BASE_URL } from '../config';

export default function FloorMapModal({ buildingName, onClose }) {
  const [assets, setAssets] = useState([]);
  const [selectedFloor, setSelectedFloor] = useState("");
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [loading, setLoading] = useState(true);
  const [floorDropdownOpen, setFloorDropdownOpen] = useState(false);

  React.useEffect(() => {
    if (!buildingName) return;
    
    fetch(`${API_BASE_URL}/assets?building=${encodeURIComponent(buildingName)}`)
      .then(res => res.json())
      .then(data => {
        setAssets(data || []);
        const floors = [...new Set(data.map(a => a.floor))].sort();
        if (floors.length > 0) setSelectedFloor(floors[0]);
        setLoading(false);
      })
      .catch(err => {
        console.error("Error fetching assets:", err);
        setLoading(false);
      });
  }, [buildingName]);

  const floors = useMemo(() => {
    return [...new Set(assets.map(a => a.floor || "Unknown"))].sort();
  }, [assets]);

  const floorAssets = useMemo(() => {
    return assets.filter(a => a.floor === selectedFloor);
  }, [assets, selectedFloor]);

  const rooms = useMemo(() => {
    return [...new Set(floorAssets.map(a => a.room || "Unknown"))].sort();
  }, [floorAssets]);

  const assetsByRoom = useMemo(() => {
    const grouped = {};
    floorAssets.forEach(asset => {
      const room = asset.room || "Unknown";
      if (!grouped[room]) grouped[room] = [];
      grouped[room].push(asset);
    });
    return grouped;
  }, [floorAssets]);

  const roomPositions = useMemo(() => {
    const positions = {};
    rooms.forEach((room, index) => {
      const cols = Math.ceil(Math.sqrt(rooms.length));
      const row = Math.floor(index / cols);
      const col = index % cols;
      
      positions[room] = {
        x: 100 + (col * 250),
        y: 100 + (row * 200),
        width: 220,
        height: 160
      };
    });
    return positions;
  }, [rooms]);

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-2xl">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 text-sm sm:text-base">Loading floor map...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm z-50 flex items-center justify-center p-2 sm:p-4">
      {/* Main Modal Container */}
      <div className="bg-white rounded-xl sm:rounded-2xl shadow-2xl w-full max-w-7xl h-[95vh] sm:h-[90vh] flex flex-col overflow-hidden animate-slideUp">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between border-b border-blue-500 flex-shrink-0">
          <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
            <div className="bg-white bg-opacity-20 rounded-lg p-1.5 sm:p-2">
              <Layers className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-base sm:text-xl font-bold text-white truncate">{buildingName}</h2>
              <p className="text-blue-100 text-xs sm:text-sm hidden sm:block">Interactive Floor Map</p>
            </div>
          </div>
          
          {/* Floor Selector */}
          <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
            <div className="relative">
              <button
                onClick={() => setFloorDropdownOpen(!floorDropdownOpen)}
                className="bg-white bg-opacity-20 hover:bg-opacity-30 text-white px-3 sm:px-4 py-2 rounded-lg flex items-center gap-2 transition-all text-sm sm:text-base"
              >
                <span className="font-medium truncate max-w-[80px] sm:max-w-none">{selectedFloor}</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${floorDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              
              {floorDropdownOpen && (
                <div className="absolute top-full mt-2 right-0 bg-white rounded-lg shadow-xl border border-gray-200 py-2 min-w-[150px] z-10">
                  {floors.map(floor => (
                    <button
                      key={floor}
                      onClick={() => {
                        setSelectedFloor(floor);
                        setFloorDropdownOpen(false);
                        setSelectedAsset(null);
                      }}
                      className={`w-full text-left px-4 py-2 hover:bg-blue-50 transition-colors text-sm sm:text-base ${
                        selectedFloor === floor ? 'bg-blue-100 text-blue-700 font-medium' : 'text-gray-700'
                      }`}
                    >
                      {floor}
                    </button>
                  ))}
                </div>
              )}
            </div>
            
            <button
              onClick={onClose}
              className="bg-white bg-opacity-20 hover:bg-opacity-30 text-white p-2 rounded-lg transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Area - Responsive Layout */}
        <div className="flex flex-col lg:flex-row flex-1 overflow-hidden">
          
          {/* Floor Plan View */}
          <div className="flex-1 bg-gray-50 p-2 sm:p-4 lg:p-6 overflow-auto">
            <div className="bg-white rounded-lg sm:rounded-xl shadow-lg p-2 sm:p-4 min-h-full">
              <svg
                viewBox="0 0 1200 800"
                className="w-full h-full"
                style={{ minHeight: '400px', maxHeight: '600px' }}
                preserveAspectRatio="xMidYMid meet"
              >
                {/* Floor Plan Base */}
                <rect x="0" y="0" width="1200" height="800" fill="#f8fafc" />
                
                {/* Grid Pattern */}
                <defs>
                  <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
                    <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#e2e8f0" strokeWidth="0.5"/>
                  </pattern>
                </defs>
                <rect width="1200" height="800" fill="url(#grid)" />

                {/* Rooms */}
                {rooms.map(room => {
                  const pos = roomPositions[room];
                  const roomAssets = assetsByRoom[room] || [];
                  const hasSelectedAsset = selectedAsset && selectedAsset.room === room;
                  
                  return (
                    <g key={room}>
                      {/* Room Rectangle */}
                      <rect
                        x={pos.x}
                        y={pos.y}
                        width={pos.width}
                        height={pos.height}
                        fill="white"
                        stroke={hasSelectedAsset ? "#2563eb" : "#cbd5e1"}
                        strokeWidth={hasSelectedAsset ? "3" : "2"}
                        rx="8"
                        className="transition-all duration-300"
                        style={{
                          filter: hasSelectedAsset ? 'drop-shadow(0 4px 12px rgba(37, 99, 235, 0.3))' : 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))'
                        }}
                      />
                      
                      {/* Room Label */}
                      <text
                        x={pos.x + pos.width / 2}
                        y={pos.y + 25}
                        textAnchor="middle"
                        className="font-semibold fill-gray-700"
                        fontSize="14"
                      >
                        Room {room}
                      </text>
                      
                      {/* Asset Count Badge */}
                      <rect
                        x={pos.x + pos.width - 50}
                        y={pos.y + 8}
                        width="40"
                        height="20"
                        fill="#3b82f6"
                        rx="10"
                      />
                      <text
                        x={pos.x + pos.width - 30}
                        y={pos.y + 22}
                        textAnchor="middle"
                        className="fill-white font-medium"
                        fontSize="11"
                      >
                        {roomAssets.length}
                      </text>

                      {/* Asset Pins */}
                      {roomAssets.map((asset, index) => {
                        const assetsPerRow = 4;
                        const assetRow = Math.floor(index / assetsPerRow);
                        const assetCol = index % assetsPerRow;
                        const spacing = 45;
                        const startX = pos.x + 30;
                        const startY = pos.y + 50;
                        
                        const pinX = startX + (assetCol * spacing);
                        const pinY = startY + (assetRow * spacing);
                        
                        const isSelected = selectedAsset && selectedAsset.id === asset.id;
                        const statusColor = 
                          asset.status === "Operational" ? "#10b981" :
                          asset.status === "available" ? "#10b981" :
                          asset.status === "maintenance" ? "#f59e0b" :
                          "#6b7280";
                        
                        return (
                          <g
                            key={asset.id}
                            onClick={() => setSelectedAsset(asset)}
                            className="cursor-pointer"
                            style={{ transition: 'all 0.2s' }}
                          >
                            {/* Pin Shadow */}
                            <circle
                              cx={pinX}
                              cy={pinY + 2}
                              r={isSelected ? "16" : "12"}
                              fill="rgba(0,0,0,0.1)"
                            />
                            
                            {/* Pin Circle */}
                            <circle
                              cx={pinX}
                              cy={pinY}
                              r={isSelected ? "16" : "12"}
                              fill={statusColor}
                              stroke="white"
                              strokeWidth="2"
                              className="transition-all"
                            />
                            
                            {/* Pin Icon */}
                            <text
                              x={pinX}
                              y={pinY + 4}
                              textAnchor="middle"
                              className="fill-white font-bold pointer-events-none"
                              fontSize={isSelected ? "14" : "11"}
                            >
                              {index + 1}
                            </text>
                            
                            {/* Selection Ring */}
                            {isSelected && (
                              <circle
                                cx={pinX}
                                cy={pinY}
                                r="20"
                                fill="none"
                                stroke={statusColor}
                                strokeWidth="2"
                                opacity="0.5"
                                className="animate-ping"
                              />
                            )}
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Asset Details Sidebar - Responsive */}
          <div className="w-full lg:w-96 bg-white border-t lg:border-t-0 lg:border-l border-gray-200 overflow-y-auto max-h-[40vh] lg:max-h-none">
            {selectedAsset ? (
              <div className="p-4 sm:p-6 space-y-3 sm:space-y-4">
                {/* Asset Image */}
                <div className="relative rounded-xl overflow-hidden shadow-lg">
                  <img
                    src={selectedAsset.imageUrl || `https://source.unsplash.com/600x400/?equipment,${selectedAsset.type}`}
                    alt={selectedAsset.name}
                    className="w-full h-40 sm:h-48 object-cover"
                  />
                  <div className={`absolute top-3 right-3 px-2 sm:px-3 py-1 rounded-full text-xs font-medium text-white ${
                    selectedAsset.status === "Operational" || selectedAsset.status === "available" 
                      ? "bg-green-500" 
                      : selectedAsset.status === "maintenance" 
                      ? "bg-yellow-500" 
                      : "bg-gray-500"
                  }`}>
                    {selectedAsset.status}
                  </div>
                </div>

                {/* Asset Details */}
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-gray-800 mb-1">{selectedAsset.name}</h3>
                  <p className="text-xs sm:text-sm text-gray-500 font-mono">ID: {selectedAsset.id}</p>
                </div>

                {/* Info Grid */}
                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  <InfoCard icon={<Layers />} label="Floor" value={selectedAsset.floor} />
                  <InfoCard icon={<MapPin />} label="Room" value={selectedAsset.room} />
                  <InfoCard icon={<Package />} label="Type" value={selectedAsset.type} />
                  <InfoCard icon={<Info />} label="Condition" value={selectedAsset.condition || "N/A"} />
                </div>

                {/* Description */}
                {selectedAsset.description && (
                  <div className="bg-gray-50 rounded-lg p-3 sm:p-4">
                    <h4 className="text-xs sm:text-sm font-semibold text-gray-700 mb-2">Description</h4>
                    <p className="text-xs sm:text-sm text-gray-600">{selectedAsset.description}</p>
                  </div>
                )}

                {/* Notes */}
                {selectedAsset.notes && (
                  <div className="bg-blue-50 rounded-lg p-3 sm:p-4">
                    <h4 className="text-xs sm:text-sm font-semibold text-blue-700 mb-2">Notes</h4>
                    <p className="text-xs sm:text-sm text-blue-600">{selectedAsset.notes}</p>
                  </div>
                )}

                {/* Last Updated */}
                <div className="text-xs text-gray-500 pt-2 border-t">
                  Last updated: {new Date(selectedAsset.last_updated).toLocaleDateString()}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-gray-400 p-4 sm:p-6 text-center min-h-[200px]">
                <MapPin className="w-12 h-12 sm:w-16 sm:h-16 mb-4 opacity-50" />
                <p className="text-base sm:text-lg font-medium">Select an asset</p>
                <p className="text-xs sm:text-sm mt-2">Click on any pin to view details</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer Legend */}
        <div className="bg-gray-50 px-4 sm:px-6 py-2 sm:py-3 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-0 flex-shrink-0">
          <div className="flex items-center gap-3 sm:gap-6 text-xs sm:text-sm flex-wrap justify-center sm:justify-start">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
              <span className="text-gray-600">Operational</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
              <span className="text-gray-600">Maintenance</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-gray-500"></div>
              <span className="text-gray-600">Other</span>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-gray-500">
            Total: <span className="font-semibold text-gray-700">{floorAssets.length}</span> assets on {selectedFloor}
          </p>
        </div>
      </div>

      <style jsx>{`
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-slideUp {
          animation: slideUp 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}

// Info Card Component - Responsive
function InfoCard({ icon, label, value }) {
  return (
    <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-2 sm:p-3 border border-gray-200">
      <div className="flex items-center gap-1 sm:gap-2 mb-1">
        <div className="text-blue-600">{React.cloneElement(icon, { className: "w-3 h-3 sm:w-4 sm:h-4" })}</div>
        <span className="text-xs font-medium text-gray-500">{label}</span>
      </div>
      <p className="text-xs sm:text-sm font-semibold text-gray-800 truncate">{value}</p>
    </div>
  );
}