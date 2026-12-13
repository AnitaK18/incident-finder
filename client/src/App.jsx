import { useEffect, useState } from "react";
import { fetchIncidents } from "./api.js";
import AddIncidentForm from "./components/AddIncidentForm.jsx";
import IncidentList from "./components/IncidentList.jsx";
import SearchPanel from "./components/SearchPanel.jsx";

export default function App() {
  const [tab, setTab] = useState("search");
  const [count, setCount] = useState(null);
  const [draftDescription, setDraftDescription] = useState("");

  function refreshCount() {
    fetchIncidents()
      .then((list) => setCount(list.length))
      .catch(() => setCount(null));
  }

  useEffect(() => {
    refreshCount();
  }, []);

  function openTab(id) {
    setTab(id);
    refreshCount();
  }

  function recordSolution(description) {
    setDraftDescription(description);
    setTab("add");
  }

  function handleAdded() {
    setDraftDescription("");
    refreshCount();
  }

  return (
    <main className="app">
      <h1>Довідник логістичних інцидентів</h1>
      <nav className="tabs">
        <button className={tab === "search" ? "tab active" : "tab"} onClick={() => openTab("search")}>
          Пошук схожих
        </button>
        <button className={tab === "add" ? "tab active" : "tab"} onClick={() => openTab("add")}>
          Додати інцидент
        </button>
        <button className={tab === "list" ? "tab active" : "tab"} onClick={() => openTab("list")}>
          Усі інциденти {count !== null && `(${count})`}
        </button>
      </nav>

      <div hidden={tab !== "search"}>
        <SearchPanel onRecordSolution={recordSolution} />
      </div>
      {tab === "add" && <AddIncidentForm initialDescription={draftDescription} onAdded={handleAdded} />}
      {tab === "list" && <IncidentList />}
    </main>
  );
}
