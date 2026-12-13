import { useEffect, useState } from "react";
import { createIncident, fetchCategories } from "../api.js";

function emptyForm(description = "") {
  const date = new Date().toLocaleDateString("sv-SE");
  return { title: "", category: "", description, cause: "", solution: "", resolutionTime: "", date };
}

export default function AddIncidentForm({ initialDescription = "", onAdded }) {
  const [form, setForm] = useState(() => emptyForm(initialDescription));
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetchCategories().then(setCategories).catch((err) => setError(err.message));
  }, []);

  function handleChange(event) {
    setForm({ ...form, [event.target.id]: event.target.value });
    setMessage("");
  }

  const ready = form.title.trim() && form.category && form.description.trim() && form.solution.trim();

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const incident = await createIncident(form);
      setForm(emptyForm());
      setMessage("Інцидент додано");
      onAdded(incident);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <div>
        <label htmlFor="title">Заголовок*</label>
        <input id="title" value={form.title} onChange={handleChange} />
      </div>

      <div>
        <label htmlFor="category">Категорія*</label>
        <select id="category" value={form.category} onChange={handleChange}>
          <option value="">Оберіть категорію</option>
          {categories.map((category) => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="description">Опис*</label>
        <textarea id="description" rows={3} value={form.description} onChange={handleChange} />
      </div>

      <div>
        <label htmlFor="cause">Причина</label>
        <input id="cause" value={form.cause} onChange={handleChange} />
      </div>

      <div>
        <label htmlFor="solution">Рішення*</label>
        <textarea id="solution" rows={3} value={form.solution} onChange={handleChange} />
      </div>

      <div className="form-row">
        <div>
          <label htmlFor="resolutionTime">Час вирішення</label>
          <input
            id="resolutionTime"
            value={form.resolutionTime}
            onChange={handleChange}
            placeholder="наприклад, 5 годин"
          />
        </div>
        <div>
          <label htmlFor="date">Дата</label>
          <input id="date" type="date" value={form.date} onChange={handleChange} />
        </div>
      </div>

      <div className="actions">
        <button type="submit" disabled={!ready || saving}>Зберегти</button>
      </div>

      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}
    </form>
  );
}
