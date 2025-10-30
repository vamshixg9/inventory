// client/src/components/FloorMapModal.js - INTEGRATED WITH LAYOUTMAP v4.0
import React, { useState, useMemo, useEffect } from "react";
import { X, ChevronDown, Layers, MapPin, Info, Package } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// Room definitions and category colors (from constants.ts)
const ROOMS = [
  // Offices & Labs (Blue)
  { id: "201-1", name: "研究室 201-1", coordinates: "10,190 80,190 80,290 10,290", category: "office" },
  { id: "203", name: "応接室", coordinates: "115,110 185,110 185,150 115,150", category: "office" },
  { id: "204", name: "研究室", coordinates: "115,155 185,155 185,215 115,215", category: "office" },
  { id: "205", name: "研究室", coordinates: "115,220 185,220 185,290 115,290", category: "office" },
  { id: "206", name: "構造データ保管室", coordinates: "10,110 75,110 75,185 10,185", category: "office" },
  { id: "207", name: "会議室", coordinates: "10,10 75,10 75,70 10,70", category: "office" },
  { id: "208", name: "研究室", coordinates: "380,10 490,10 490,70 380,70", category: "office" },
  { id: "209", name: "研究室", coordinates: "305,10 375,10 375,70 305,70", category: "office" },
  { id: "210", name: "研究室", coordinates: "230,10 300,10 300,70 230,70", category: "office" },
  { id: "211", name: "研究室", coordinates: "155,10 225,10 225,70 155,70", category: "office" },
  // Circulation (Purple)
  { id: "hallway-main", name: "廊下", coordinates: "80,75 490,75 490,105 80,105", category: "circulation" },
  { id: "hallway-side", name: "廊下", coordinates: "80,110 110,110 110,290 80,290", category: "circulation" },
  { id: "entrance", name: "玄関", coordinates: "80,75 110,75 110,105 80,105", category: "circulation" },
  // Common Areas (Green)
  { id: "refresh-corner", name: "リフレッシュコーナー", coordinates: "10,75 75,75 75,105 10,105", category: "common" },
  // Utility (Yellow)
  { id: "stairs-1", name: "階段(1)", coordinates: "115,10 150,10 150,45 115,45", category: "utility" },
  { id: "toilets", name: "便所", coordinates: "115,50 150,50 150,70 115,70", category: "utility" },
  { id: "stairs-2", name: "階段(2)", coordinates: "460,110 490,110 490,150 460,150", category: "utility" },
];

const CATEGORY_COLORS = {
  office: { fill: "#3b82f6", label: "Office" },
  utility: { fill: "#eab308", label: "Utility" },
  common: { fill: "#22c55e", label: "Common Area" },
  outdoor: { fill: "#10b981", label: "Outdoor" },
  circulation: { fill: "#a855f7", label: "Circulation" }
};


// Helper functions from LayoutMap
const parseCoords = (coordinates) => 
  coordinates.split(' ').map(p => {
    const [x, y] = p.split(',').map(Number);
    return { x, y };
  });

const getRoomBounds = (points) => {
  if (points.length === 0) return { minX: 0, maxX: 0, minY: 0, maxY: 0, width: 0, height: 0 };
  const minX = Math.min(...points.map(p => p.x));
  const maxX = Math.max(...points.map(p => p.x));
  const minY = Math.min(...points.map(p => p.y));
  const maxY = Math.max(...points.map(p => p.y));
  return { minX, maxX, minY, maxY, width: maxX - minX, height: maxY - minY };
};

const isPointInPolygon = (point, polygon) => {
  let x = point.x, y = point.y;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    let xi = polygon[i].x, yi = polygon[i].y;
    let xj = polygon[j].x, yj = polygon[j].y;
    let intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
};

// LayoutMap Component (integrated from LayoutMap.tsx)
function LayoutMap({ rooms, selectedRoomId, hoveredRoomId, onRoomClick, onRoomHover, assets, onAssetClick }) {
  const svgRef = React.useRef(null);
  const zoomedRoom = rooms.find(r => r.id === selectedRoomId);
  
  let transform = "translate(0, 0) scale(1)";
  let currentScale = 1;
  
  if (zoomedRoom) {
    const viewBoxWidth = 500;
    const viewBoxHeight = 300;
    const roomPoints = parseCoords(zoomedRoom.coordinates);
    const roomBounds = getRoomBounds(roomPoints);

    if (roomBounds.width > 0 && roomBounds.height > 0) {
      const scale = Math.min(viewBoxWidth / roomBounds.width, viewBoxHeight / roomBounds.height) * 0.9;
      const centerX = roomBounds.minX + roomBounds.width / 2;
      const centerY = roomBounds.minY + roomBounds.height / 2;
      const translateX = viewBoxWidth / 2 - centerX * scale;
      const translateY = viewBoxHeight / 2 - centerY * scale;
      transform = `translate(${translateX}, ${translateY}) scale(${scale})`;
      currentScale = scale;
    }
  }

  const assetPositions = useMemo(() => {
    const positions = {};
    const isZoomed = !!zoomedRoom;

    for (const room of rooms) {
      const roomAssets = assets.filter(a => a.room === room.id);
      if (roomAssets.length === 0) continue;

      const polygonPoints = parseCoords(room.coordinates);
      if (polygonPoints.length < 3) continue;

      const bounds = getRoomBounds(polygonPoints);
      const availablePositions = [];
      
      const isCurrentZoomedRoom = isZoomed && room.id === selectedRoomId;
      const spacing = isCurrentZoomedRoom ? 12 : 15;
      const startOffset = 15;

      for (let y = bounds.minY + startOffset; y < bounds.maxY - startOffset && availablePositions.length < roomAssets.length; y += spacing) {
        for (let x = bounds.minX + startOffset; x < bounds.maxX - startOffset && availablePositions.length < roomAssets.length; x += spacing) {
          if (isPointInPolygon({ x, y }, polygonPoints)) {
            availablePositions.push({ x, y });
          }
        }
      }
      positions[room.id] = availablePositions;
    }
    return positions;
  }, [rooms, assets, selectedRoomId, zoomedRoom]);

  return (
    <div className="w-full h-full relative group">
      {zoomedRoom && (
        <button 
          onClick={() => onRoomClick(null)} 
          className="absolute top-2 left-2 z-10 bg-white/20 backdrop-blur-sm text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 hover:bg-white/30 transition-all"
        >
          <X className="w-3 h-3" /> Zoom Out
        </button>
      )}
      <svg ref={svgRef} viewBox="0 0 500 300" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
        <rect width="500" height="300" fill="#2d3748" onClick={() => zoomedRoom && onRoomClick(null)} className={zoomedRoom ? 'cursor-pointer' : ''} />
        <g style={{ transition: 'transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)' }} transform={transform}>
          <g onMouseLeave={() => onRoomHover(null)}>
            {rooms.map(room => {
              const isSelected = room.id === selectedRoomId;
              const isHovered = room.id === hoveredRoomId;
              const roomPoints = parseCoords(room.coordinates);
              const bounds = getRoomBounds(roomPoints);
              const roomAssets = assets.filter(a => a.room === room.id);
              const color = CATEGORY_COLORS[room.category]?.fill || '#6b7280';
              const isZoomedIn = !!zoomedRoom;
              const isCurrentZoomedRoom = isZoomedIn && isSelected;

              return (
                <g key={room.id} opacity={isZoomedIn && !isSelected ? 0.1 : 1} style={{ transition: 'opacity 0.5s ease'}}>
                  <polygon 
                    points={room.coordinates} 
                    className="cursor-pointer transition-all"
                    fill={color} 
                    fillOpacity={isSelected ? 0.5 : isHovered ? 0.3 : 0.15}
                    stroke={color} 
                    strokeWidth={1 / currentScale}
                    onClick={() => onRoomClick(room.id)} 
                    onMouseEnter={() => onRoomHover(room.id)}
                  />
                  {(isHovered || isSelected || !isZoomedIn) && 
                    <text 
                      x={bounds.minX + bounds.width / 2} 
                      y={bounds.maxY - 8} 
                      textAnchor="middle" 
                      className="font-bold pointer-events-none fill-white"
                      style={{ fontSize: isCurrentZoomedRoom ? 6 / currentScale : '6px', transition: 'font-size 0.5s ease' }}
                    >
                      {room.name}
                    </text>}
                  
                  {(assetPositions[room.id] || []).map((pos, idx) => {
                    const asset = roomAssets[idx];
                    if (!asset) return null;
                    
                    const assetRadius = isCurrentZoomedRoom ? 8 : 4;
                    const statusColor = asset.status === 'Operational' ? "#10b981" : asset.status === 'Maintenance' ? "#f59e0b" : "#6b7280";
                    
                    return (
                      <g key={asset.id} onClick={(e) => { e.stopPropagation(); onAssetClick(asset); }} className="cursor-pointer group/asset">
                        <circle cx={pos.x} cy={pos.y} r={assetRadius / currentScale} fill={statusColor} stroke="white" strokeWidth={0.5 / currentScale} className="group-hover/asset:stroke-cyan-300 transition-all"/>
                        {isCurrentZoomedRoom && <text x={pos.x} y={pos.y + (15 / currentScale)} textAnchor="middle" className="fill-gray-300 pointer-events-none" style={{fontSize: 6 / currentScale}}>{asset.name.substring(0, 10)}</text>}
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </g>
        </g>
      </svg>
    </div>
  );
}

// RoomInfoPanel Component (integrated from RoomInfoPanel.tsx)
function RoomInfoPanel({ room, assets }) {
  if (!room) {
    return (
      <div className="bg-gray-800 rounded-xl p-4 sm:p-6 h-full flex flex-col justify-center items-center text-center border border-gray-700">
        <h3 className="text-lg sm:text-xl font-bold text-white">No Room Selected</h3>
        <p className="text-gray-400 mt-2 text-xs sm:text-sm">Click a room on the map to see its details.</p>
      </div>
    );
  }

  const categoryInfo = CATEGORY_COLORS[room.category] || { fill: '#6b7280', label: 'Unknown' };
  
  return (
    <div className="bg-gray-800 rounded-xl p-4 sm:p-6 border border-gray-700 h-full flex flex-col text-white">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold">{room.name}</h2>
        <p className="text-xs sm:text-sm text-gray-400 mt-1">
          Category: <span style={{backgroundColor: `${categoryInfo.fill}33`, color: categoryInfo.fill }} className="px-2 py-1 rounded-md text-xs">{categoryInfo.label}</span>
        </p>
      </div>
      <div className="mt-4 sm:mt-6 pt-4 sm:pt-6 border-t border-gray-700 flex-grow flex flex-col min-h-0">
        <h4 className="text-base sm:text-lg font-semibold mb-3 flex items-center gap-2">
          <Package className="w-4 h-4 sm:w-5 sm:h-5" /> Assets ({assets.length})
        </h4>
        {assets.length > 0 ? (
          <ul className="space-y-2 overflow-y-auto pr-2 flex-1">
            {assets.map(asset => {
              const statusColor = asset.status === 'Operational' ? 'bg-green-500' : 'bg-yellow-500';
              return (
                <li key={asset.id} className="text-gray-400 text-xs sm:text-sm p-2 sm:p-3 bg-gray-900/50 rounded-lg border border-gray-700 flex items-start gap-2 sm:gap-3">
                  <div className={`w-2 h-2 rounded-full ${statusColor} mt-1.5 flex-shrink-0`}></div>
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-200 leading-tight truncate">{asset.name}</p>
                    <p className="text-xs font-mono text-gray-500 truncate">{asset.id}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-gray-400 text-xs sm:text-sm flex-1 flex items-center justify-center">No assets in this room.</p>
        )}
      </div>
    </div>
  );
}

// Main FloorMapModal Component
export default function FloorMapModal({ buildingName, onClose }) {
  const [assets, setAssets] = useState([]);
  const [selectedFloor, setSelectedFloor] = useState("");
  const [selectedRoomId, setSelectedRoomId] = useState(null);
  const [hoveredRoomId, setHoveredRoomId] = useState(null);
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [loading, setLoading] = useState(true);
  const [floorDropdownOpen, setFloorDropdownOpen] = useState(false);


  const hasLayout =
    buildingName === "High Throughput Building" && selectedFloor === "2F";

  useEffect(() => {
    if (!buildingName) return;
    
    fetch(`http://localhost:5000/api/assets?building=${encodeURIComponent(buildingName)}`)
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

  const selectedRoom = useMemo(() => {
    return ROOMS.find(r => r.id === selectedRoomId);
  }, [selectedRoomId]);

  const roomAssets = useMemo(() => {
    if (!selectedRoom) return [];
    return floorAssets.filter(a => a.room === selectedRoom.id);
  }, [selectedRoom, floorAssets]);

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
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-xl sm:rounded-2xl shadow-2xl w-full max-w-7xl h-[95vh] sm:h-[90vh] flex flex-col overflow-hidden border border-gray-700"
      >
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
          
          <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
            <div className="relative">
              <button
                onClick={() => setFloorDropdownOpen(!floorDropdownOpen)}
                className="bg-white bg-opacity-20 hover:bg-opacity-30 text-white px-3 sm:px-4 py-2 rounded-lg flex items-center gap-2 transition-all text-sm sm:text-base"
              >
                <span className="font-medium truncate max-w-[80px] sm:max-w-none">{selectedFloor}</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${floorDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              
              <AnimatePresence>
                {floorDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute top-full mt-2 right-0 bg-white rounded-lg shadow-xl border border-gray-200 py-2 min-w-[150px] z-10"
                  >
                    {floors.map(floor => (
                      <button
                        key={floor}
                        onClick={() => {
                          setSelectedFloor(floor);
                          setFloorDropdownOpen(false);
                          setSelectedRoomId(null);
                          setSelectedAsset(null);
                        }}
                        className={`w-full text-left px-4 py-2 hover:bg-blue-50 transition-colors text-sm sm:text-base ${
                          selectedFloor === floor ? 'bg-blue-100 text-blue-700 font-medium' : 'text-gray-700'
                        }`}
                      >
                        {floor}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            
            <button
              onClick={onClose}
              className="bg-white bg-opacity-20 hover:bg-opacity-30 text-white p-2 rounded-lg transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content - Responsive Layout */}
        <div className="flex flex-col lg:flex-row flex-1 overflow-hidden">
          {/* Floor Plan */}
          <div className="flex-1 bg-gray-900 p-2 sm:p-4 lg:p-6 overflow-auto">
            <div className="bg-gray-800 rounded-lg sm:rounded-xl shadow-lg p-2 sm:p-4 min-h-full border border-gray-700">
              {hasLayout ? (
              <LayoutMap
                rooms={ROOMS}
                selectedRoomId={selectedRoomId}
                hoveredRoomId={hoveredRoomId}
                onRoomClick={setSelectedRoomId}
                onRoomHover={setHoveredRoomId}
                assets={floorAssets}
                onAssetClick={setSelectedAsset}
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-gray-400">
                <Layers className="w-12 h-12 mb-3 opacity-50" />
                <p className="text-sm sm:text-base text-center">
                  No layout available for {buildingName} {selectedFloor}
                </p>
              </div>
            )}

            </div>
          </div>

          {/* Room Info Panel */}
          <div className="w-full lg:w-96 bg-gray-900 border-t lg:border-t-0 lg:border-l border-gray-700 overflow-y-auto max-h-[40vh] lg:max-h-none p-2 sm:p-4">
            <RoomInfoPanel room={selectedRoom} assets={roomAssets} />
          </div>
        </div>

        {/* Footer Legend */}
        <div className="bg-gray-800 px-4 sm:px-6 py-2 sm:py-3 border-t border-gray-700 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-0 flex-shrink-0">
          <div className="flex items-center gap-3 sm:gap-6 text-xs sm:text-sm flex-wrap justify-center sm:justify-start">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
              <span className="text-gray-300">Operational</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
              <span className="text-gray-300">Maintenance</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-gray-500"></div>
              <span className="text-gray-300">Other</span>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-gray-400">
            Total: <span className="font-semibold text-gray-200">{floorAssets.length}</span> assets on {selectedFloor}
          </p>
        </div>
      </motion.div>

      {/* Asset Detail Modal */}
      <AnimatePresence>
        {selectedAsset && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[60] p-4"
            onClick={() => setSelectedAsset(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between">
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="bg-white/20 p-2 rounded-lg">
                    <Info className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg sm:text-xl font-bold text-white">Asset Details</h3>
                    <p className="text-blue-100 text-xs sm:text-sm">ID: {selectedAsset.id}</p>
                  </div>
                </div>
                <button onClick={() => setSelectedAsset(null)} className="text-white/80 hover:text-white hover:bg-white/20 p-2 rounded-lg transition-all">
                  <X className="w-5 h-5 sm:w-6 sm:h-6" />
                </button>
              </div>

              <div className="overflow-y-auto max-h-[calc(90vh-80px)] p-4 sm:p-6">
                <div className="relative rounded-xl overflow-hidden shadow-lg border border-gray-200 bg-gray-100 mb-4">
                  <img
                    src={selectedAsset.imageUrl || `https://source.unsplash.com/800x600/?equipment,${selectedAsset.type}`}
                    alt={selectedAsset.name}
                    className="w-full h-48 sm:h-64 object-cover"
                    onError={(e) => {
                      e.target.src = 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=800&h=600&fit=crop';
                    }}
                  />
                  <div className={`absolute top-3 right-3 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full text-xs font-bold text-white shadow-lg ${
                    selectedAsset.status?.toLowerCase() === "operational" ? "bg-green-500" : 
                    selectedAsset.status?.toLowerCase() === "maintenance" ? "bg-yellow-500" : "bg-gray-500"
                  }`}>
                    {selectedAsset.status}
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <h4 className="text-xl font-bold text-gray-900">{selectedAsset.name}</h4>
                    <p className="text-sm text-gray-500 font-mono mt-1">ID: {selectedAsset.id}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <InfoCard icon={<Layers />} label="Floor" value={selectedAsset.floor} />
                    <InfoCard icon={<MapPin />} label="Room" value={selectedAsset.room} />
                    <InfoCard icon={<Package />} label="Type" value={selectedAsset.type} />
                    <InfoCard icon={<Info />} label="Condition" value={selectedAsset.condition || "N/A"} />
                  </div>

                  {selectedAsset.description && (
                    <div className="bg-gray-50 rounded-lg p-3 sm:p-4">
                      <h5 className="text-xs sm:text-sm font-semibold text-gray-700 mb-2">Description</h5>
                      <p className="text-xs sm:text-sm text-gray-600">{selectedAsset.description}</p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function InfoCard({ icon, label, value }) {
  return (
    <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-3 border border-gray-200">
      <div className="flex items-center gap-2 mb-1">
        <div className="text-blue-600">{React.cloneElement(icon, { className: "w-4 h-4" })}</div>
        <span className="text-xs font-medium text-gray-500">{label}</span>
      </div>
      <p className="text-sm font-semibold text-gray-800 truncate">{value}</p>
    </div>
  );
}