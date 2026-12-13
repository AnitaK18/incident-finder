export default function IncidentCard({ incident }) {
  return (
    <div className="card">
      <div className="card-header">
        <h3>{incident.title}</h3>
        {incident.similarity !== undefined && (
          <span className="badge">схожість {Math.round(incident.similarity * 100)}%</span>
        )}
      </div>
      <p className="meta">
        {incident.category}, {incident.date}
        {incident.resolutionTime && `, вирішено за ${incident.resolutionTime}`}
      </p>
      <p>{incident.description}</p>
      {incident.cause && <p><strong>Причина:</strong> {incident.cause}</p>}
      <p className="solution"><strong>Рішення:</strong> {incident.solution}</p>
    </div>
  );
}
