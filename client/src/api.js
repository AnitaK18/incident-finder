async function request(path, options) {
  const res = await fetch(`/api${path}`, options);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? "Помилка запиту");
  return body;
}

function post(path, data) {
  return request(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export const searchIncidents = (text) => post("/search", { text });
export const sendAlert = (alert) => post("/alerts", alert);
export const fetchIncidents = () => request("/incidents");
export const createIncident = (data) => post("/incidents", data);
export const fetchCategories = () => request("/categories");
