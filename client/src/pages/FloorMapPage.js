import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import FloorMapModal from "../components/FloorMapModal";

export default function FloorMapPage() {
  const navigate = useNavigate();
  const { buildingName } = useParams();

  return (
    <FloorMapModal
      buildingName={decodeURIComponent(buildingName || "")}
      onClose={() => navigate(-1)}
      variant="page"
    />
  );
}
