import { useState } from "react";
import { searchIncidents, sendAlert } from "../api.js";
import { sampleAlerts } from "../sampleAlerts.js";
import AlertBanner from "./AlertBanner.jsx";
import IncidentCard from "./IncidentCard.jsx";

export default function SearchPanel({ onRecordSolution }) {
  const [text, setText] = useState("");
  const [results, setResults] = useState(null);
  const [alert, setAlert] = useState(null);
  const [alertIndex, setAlertIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSearch(event) {
    event.preventDefault();
    setAlert(null);
    setError("");
    setLoading(true);
    try {
      setResults(await searchIncidents(text));
    } catch (err) {
      setError(err.message);
      setResults(null);
    }
    setLoading(false);
  }

  async function handleAlert() {
    const sample = sampleAlerts[alertIndex];
    setAlertIndex((alertIndex + 1) % sampleAlerts.length);
    setText(sample.text);
    setAlert(null);
    setError("");
    setLoading(true);
    try {
      const data = await sendAlert(sample);
      setAlert(data.alert);
      setResults(data.similar);
    } catch (err) {
      setError(err.message);
      setResults(null);
    }
    setLoading(false);
  }

  return (
    <section>
      <form className="search" onSubmit={handleSearch}>
        <label htmlFor="situation">Опишіть ситуацію</label>
        <textarea
          id="situation"
          rows={3}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Наприклад: вантажівка стала на трасі, перегрівся двигун"
        />
        <div className="actions">
          <button type="submit" disabled={!text.trim() || loading}>
            {loading ? "Шукаю..." : "Знайти схожі"}
          </button>
          <button type="button" className="secondary" onClick={handleAlert} disabled={loading}>
            Отримати алерт
          </button>
        </div>
      </form>

      {alert && <AlertBanner alert={alert} />}
      {error && <p className="error">{error}</p>}

      {results && results.length === 0 && (
        <p className="empty">База порожня. Запустіть npm run seed</p>
      )}

      {results && results.length > 0 && (
        <>
          <h2>Схожі випадки</h2>
          <div className="cards">
            {results.map((incident) => (
              <IncidentCard key={incident.id} incident={incident} />
            ))}
          </div>
          <button type="button" className="secondary" onClick={() => onRecordSolution(text)}>
            Записати рішення
          </button>
        </>
      )}
    </section>
  );
}
