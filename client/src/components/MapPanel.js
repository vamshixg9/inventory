// client/src/components/MapPanel.js
import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { API_BASE_URL } from '../config';
import FloorMapModal from "./FloorMapModal";

export default function MapPanel({
  buildings = [],
  highlightBuildingId,
  focusBuildingId,
  onMarkerHover,
  onMarkerClick,
}) {
  const mapRef = useRef(null);
  const markersRef = useRef({});
  const [selectedBuilding, setSelectedBuilding] = useState(null);
  const [mapDisabled, setMapDisabled] = useState(false);

  const createIcon = (isHighlighted = false) =>
    L.divIcon({
      className: "custom-marker",
      html: `
        <div style="
          width: 32px;
          height: 32px;
          background: ${isHighlighted 
            ? 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)' 
            : 'linear-gradient(135deg, #64748b 0%, #475569 100%)'};
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          box-shadow: 0 4px 12px rgba(0,0,0,0.25);
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          border: 2px solid white;
        ">
          <div style="
            width: 12px;
            height: 12px;
            background-color: white;
            border-radius: 50%;
            transform: rotate(45deg);
            box-shadow: 0 0 8px rgba(255,255,255,0.5);
          "></div>
        </div>
      `,
      iconSize: [32, 32],
      iconAnchor: [16, 32],
      popupAnchor: [0, -28],
    });

  useEffect(() => {
    // Initialize map
    if (!mapRef.current) {
      mapRef.current = L.map("map", {
        center: [34.6937, 135.5023],
        zoom: 13,
        zoomControl: false,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://osm.org">OpenStreetMap</a>',
      }).addTo(mapRef.current);

      L.control.zoom({ position: "bottomright" }).addTo(mapRef.current);
    }

    const map = mapRef.current;

    // Disable map interaction when floor map is open
    if (mapDisabled) {
      map.dragging.disable();
      map.touchZoom.disable();
      map.doubleClickZoom.disable();
      map.scrollWheelZoom.disable();
      map.boxZoom.disable();
      map.keyboard.disable();
    } else {
      map.dragging.enable();
      map.touchZoom.enable();
      map.doubleClickZoom.enable();
      map.scrollWheelZoom.enable();
      map.boxZoom.enable();
      map.keyboard.enable();
    }

    // Remove old markers
    Object.values(markersRef.current).forEach((m) => m.remove());
    markersRef.current = {};

    // Add new markers
    buildings.forEach((b) => {
      const marker = L.marker([b.lat, b.lon], { icon: createIcon(false) }).addTo(map);

      // Create modern popup content
      const popupContent = document.createElement("div");
      popupContent.className = "building-popup";
      popupContent.innerHTML = `
        <div class="relative overflow-hidden rounded-xl shadow-2xl bg-white border border-gray-200" style="width: 280px;">
          <div class="relative h-32 overflow-hidden">
            <img 
              src="${b.image}" 
              alt="${b.name}" 
              class="w-full h-full object-cover transform hover:scale-110 transition-transform duration-500"
              onerror="this.src='https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=400&h=300&fit=crop'"
            />
            <div class="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
          </div>
          
          <div class="p-4">
            <h3 class="font-bold text-gray-900 text-base mb-2 leading-tight">${b.name}</h3>
            
            <div class="flex items-center justify-between mb-3">
              <div class="flex items-center gap-2 text-sm text-gray-600">
                <svg class="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"></path>
                </svg>
                <span class="font-semibold">${b.total}</span> assets
              </div>
              <span class="px-2 py-1 rounded-full text-xs font-medium ${
                b.status === 'Active' 
                  ? 'bg-green-100 text-green-700' 
                  : 'bg-yellow-100 text-yellow-700'
              }">
                ${b.status}
              </span>
            </div>
            
            <button class="view-floor-map-btn w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-medium py-2.5 px-4 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5">
              <div class="flex items-center justify-center gap-2">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"></path>
                </svg>
                <span>View Floor Map</span>
              </div>
            </button>
          </div>
        </div>
      `;

      // Make button clickable to open floor map
      const viewBtn = popupContent.querySelector('.view-floor-map-btn');
      viewBtn.onclick = (e) => {
        e.stopPropagation();
        setSelectedBuilding(b.name);
        setMapDisabled(true);
        marker.closePopup();
      };

      marker.bindPopup(popupContent, {
        closeButton: true,
        offset: [0, -12],
        className: 'custom-popup',
        maxWidth: 300,
      });

      // Enhanced hover effects
      marker.on("mouseover", () => {
        if (!mapDisabled) {
          marker.setIcon(createIcon(true));
          marker.openPopup();
          onMarkerHover?.(b.id);
        }
      });

      marker.on("mouseout", () => {
        if (!mapDisabled) {
          const isHighlighted = highlightBuildingId === b.id;
          marker.setIcon(createIcon(isHighlighted));
          if (!isHighlighted) {
            marker.closePopup();
          }
          onMarkerHover?.(null);
        }
      });

      // Marker click centers map & opens popup
      marker.on("click", () => {
        if (!mapDisabled) {
          onMarkerClick?.(b.id);
          map.flyTo([b.lat, b.lon], 15, { duration: 0.8, easeLinearity: 0.25 });
          marker.openPopup();
        }
      });

      markersRef.current[b.id] = marker;
    });

    return () => {
      Object.values(markersRef.current).forEach((m) => m.remove());
      markersRef.current = {};
    };
  }, [buildings, onMarkerHover, onMarkerClick, mapDisabled]);

  // Highlight from sidebar hover
  useEffect(() => {
    if (!mapDisabled) {
      Object.entries(markersRef.current).forEach(([id, marker]) => {
        marker.setIcon(createIcon(id === highlightBuildingId));
      });
    }
  }, [highlightBuildingId, mapDisabled]);

  // Focus on building from sidebar click
  useEffect(() => {
    if (focusBuildingId && markersRef.current[focusBuildingId] && !mapDisabled) {
      const building = buildings.find((b) => b.id === focusBuildingId);
      if (building) {
        mapRef.current.flyTo([building.lat, building.lon], 15, { 
          duration: 1, 
          easeLinearity: 0.25 
        });
        markersRef.current[focusBuildingId].openPopup();
      }
    }
  }, [focusBuildingId, buildings, mapDisabled]);

  const handleCloseFloorMap = () => {
    setSelectedBuilding(null);
    setMapDisabled(false);
  };

  return (
    <>
      <div
        id="map"
        className={`w-full h-full rounded-lg relative ${mapDisabled ? 'pointer-events-none opacity-30' : ''}`}
        style={{ overflow: "hidden", borderRadius: "0.75rem", transition: 'opacity 0.3s ease' }}
      >
        {mapDisabled && (
          <div className="absolute inset-0 bg-black bg-opacity-10 z-10 flex items-center justify-center">
            <div className="bg-white px-6 py-3 rounded-lg shadow-lg">
              <p className="text-gray-700 font-medium">Floor map is open</p>
            </div>
          </div>
        )}
        
        {/* Custom CSS for popup styling */}
        <style jsx global>{`
          .custom-popup .leaflet-popup-content-wrapper {
            padding: 0;
            border-radius: 12px;
            box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
            border: 1px solid rgba(0, 0, 0, 0.05);
          }
          .custom-popup .leaflet-popup-content {
            margin: 0;
            width: auto !important;
          }
          .custom-popup .leaflet-popup-tip {
            background: white;
            box-shadow: 0 3px 14px rgba(0, 0, 0, 0.1);
          }
          .custom-marker {
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          }
          .custom-marker:hover {
            transform: scale(1.15) translateY(-4px);
            filter: drop-shadow(0 8px 16px rgba(0, 0, 0, 0.3));
          }
        `}</style>
      </div>

      {/* Floor Map Modal */}
      {selectedBuilding && (
        <FloorMapModal
          buildingName={selectedBuilding}
          onClose={handleCloseFloorMap}
        />
      )}
    </>
  );
}