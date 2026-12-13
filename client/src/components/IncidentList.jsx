import { useEffect, useState } from "react";
import { fetchIncidents } from "../api.js";
import IncidentCard from "./IncidentCard.jsx";

export default function IncidentList() {
  const [incidents, setIncidents] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchIncidents().then(setIncidents).catch((err) => setError(err.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!incidents) return <p className="empty">Завантаження...</p>;
  if (incidents.length === 0) return <p className="empty">База порожня. Запустіть npm run seed</p>;

  return (
    <div className="cards">
      {incidents.map((incident) => (
        <IncidentCard key={incident.id} incident={incident} />
      ))}
    </div>
  );
}
