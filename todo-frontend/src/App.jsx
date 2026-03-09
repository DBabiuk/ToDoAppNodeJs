import { useState, useEffect } from "react";
import "./App.css";

const PRIORITY_LABEL = { high: "High", medium: "Medium", low: "Low" };

function App() {
  const [tasks,      setTasks]      = useState([]);
  const [categories, setCategories] = useState([]);
  const [user,       setUser]       = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState(null);

  // New-task form
  const [title,      setTitle]      = useState("");
  const [priority,   setPriority]   = useState("medium");
  const [dueDate,    setDueDate]    = useState("");
  const [categoryId, setCategoryId] = useState("");

  // New-category panel
  const [newCategory,     setNewCategory]     = useState("");
  const [showCatPanel,    setShowCatPanel]    = useState(false);

  // Filters & sort — changes trigger a new fetch
  const [filterStatus,   setFilterStatus]   = useState("all");
  const [filterPriority, setFilterPriority] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [sortBy,         setSortBy]         = useState("createdAt");
  const [sortOrder,      setSortOrder]      = useState("DESC");

  // ── Data loading ──────────────────────────────────────────────────────────

  const loadTasks = async (params = {}) => {
    const qs = new URLSearchParams();
    const status   = params.status   ?? filterStatus;
    const prio     = params.priority ?? filterPriority;
    const catId    = params.category ?? filterCategory;
    const sort     = params.sortBy   ?? sortBy;
    const order    = params.order    ?? sortOrder;

    if (status !== "all") qs.set("status", status);
    if (prio)   qs.set("priority",   prio);
    if (catId)  qs.set("categoryId", catId);
    qs.set("sortBy", sort);
    qs.set("order",  order);

    const res = await fetch(`/api/tasks?${qs}`);
    if (!res.ok) throw new Error();
    setTasks(await res.json());
  };

  const loadCategories = async () => {
    const res = await fetch("/api/categories");
    if (!res.ok) throw new Error();
    setCategories(await res.json());
  };

  // Initial load — check auth then fetch data
  useEffect(() => {
    (async () => {
      try {
        const authRes = await fetch("/auth/status");
        if (!authRes.ok) throw new Error();
        const authData = await authRes.json();
        if (authData.logged_in) {
          setUser(authData.user);
          await Promise.all([loadTasks(), loadCategories()]);
        }
      } catch {
        setError("Failed to connect to server");
      } finally {
        setLoading(false);
      }
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Re-fetch whenever filters or sort change
  useEffect(() => {
    if (!user) return;
    loadTasks().catch(() => setError("Failed to load tasks"));
  }, [filterStatus, filterPriority, filterCategory, sortBy, sortOrder]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Task actions ──────────────────────────────────────────────────────────

  const addTask = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          priority,
          dueDate:    dueDate    || null,
          categoryId: categoryId || null,
        }),
      });
      if (!res.ok) throw new Error();
      setTitle(""); setDueDate(""); setCategoryId(""); setPriority("medium");
      await loadTasks();
    } catch {
      setError("Failed to add task");
    }
  };

  const toggleTask = async (task) => {
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: !task.completed }),
      });
      if (!res.ok) throw new Error();
      await loadTasks();
    } catch {
      setError("Failed to update task");
    }
  };

  const deleteTask = async (id) => {
    try {
      const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      await loadTasks();
    } catch {
      setError("Failed to delete task");
    }
  };

  // ── Category actions ──────────────────────────────────────────────────────

  const addCategory = async (e) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCategory.trim() }),
      });
      if (!res.ok) throw new Error();
      setNewCategory("");
      await Promise.all([loadCategories(), loadTasks()]);
    } catch {
      setError("Failed to add category");
    }
  };

  const deleteCategory = async (id) => {
    try {
      const res = await fetch(`/api/categories/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      if (filterCategory === String(id)) setFilterCategory("");
      await Promise.all([loadCategories(), loadTasks()]);
    } catch {
      setError("Failed to delete category");
    }
  };

  // ── Helpers ───────────────────────────────────────────────────────────────

  const isOverdue = (date) =>
    date && new Date(date) < new Date(new Date().toDateString());

  const formatDate = (date) =>
    new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

  // ── Render ────────────────────────────────────────────────────────────────

  if (loading) return <div className="app"><p className="empty-state">Loading...</p></div>;

  if (!user) {
    return (
      <div className="app login-screen">
        <h1>Todo List</h1>
        <p>Sign in to manage your tasks</p>
        <a href="/login"><button>Sign in</button></a>
      </div>
    );
  }

  return (
    <div className="app">

      <div className="app-header">
        <div className="user-info">
          <span>{user.email}</span>
          <a href="/logout"><button className="btn-secondary">Sign out</button></a>
        </div>
        <h1>Todo List</h1>
      </div>

      {error && (
        <div className="error-banner" onClick={() => setError(null)}>
          {error} <span className="error-dismiss">✕</span>
        </div>
      )}

      {/* Add task form */}
      <form className="task-form" onSubmit={addTask}>
        <div className="task-form-main">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="New task..."
          />
          <button type="submit">Add</button>
        </div>
        <div className="task-form-meta">
          <select value={priority} onChange={(e) => setPriority(e.target.value)}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
          {categories.length > 0 && (
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">No category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          )}
        </div>
      </form>

      {/* Filters */}
      <div className="filters">
        <div className="filter-tabs">
          {["all", "active", "completed"].map((s) => (
            <button
              key={s}
              className={`tab${filterStatus === s ? " active" : ""}`}
              onClick={() => setFilterStatus(s)}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
        <div className="filter-selects">
          <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)}>
            <option value="">All priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          {categories.length > 0 && (
            <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          )}
          <select
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [by, ord] = e.target.value.split(":");
              setSortBy(by); setSortOrder(ord);
            }}
          >
            <option value="createdAt:DESC">Newest first</option>
            <option value="createdAt:ASC">Oldest first</option>
            <option value="dueDate:ASC">Due date</option>
            <option value="priority:DESC">Priority</option>
          </select>
        </div>
      </div>

      {/* Task list */}
      {tasks.length === 0 ? (
        <p className="empty-state">
          {filterStatus !== "all" || filterPriority || filterCategory
            ? "No tasks match your filters."
            : "No tasks yet. Add one above!"}
        </p>
      ) : (
        <ul className="task-list">
          {tasks.map((task) => (
            <li key={task.id} className={`task-item${task.completed ? " completed" : ""}`}>
              <input
                type="checkbox"
                checked={task.completed}
                onChange={() => toggleTask(task)}
              />
              <div className="task-content">
                <span className="task-title">{task.title}</span>
                <div className="task-meta">
                  <span className="priority-badge" data-priority={task.priority ?? "medium"}>
                    {PRIORITY_LABEL[task.priority ?? "medium"]}
                  </span>
                  {task.dueDate && (
                    <span className={`due-date${isOverdue(task.dueDate) && !task.completed ? " overdue" : ""}`}>
                      {formatDate(task.dueDate)}
                    </span>
                  )}
                  {task.category && (
                    <span className="category-tag">{task.category.name}</span>
                  )}
                </div>
              </div>
              <button className="btn-delete" onClick={() => deleteTask(task.id)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Category management */}
      <div className="cat-section">
        <button
          className="btn-secondary cat-toggle"
          onClick={() => setShowCatPanel(!showCatPanel)}
        >
          {showCatPanel ? "Hide" : "Manage"} categories
        </button>
        {showCatPanel && (
          <div className="cat-panel">
            <form className="cat-form" onSubmit={addCategory}>
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="New category..."
              />
              <button type="submit">Add</button>
            </form>
            {categories.length === 0 ? (
              <p className="empty-state" style={{ padding: "0.5rem 0" }}>No categories yet.</p>
            ) : (
              <div className="cat-list">
                {categories.map((c) => (
                  <span key={c.id} className="cat-chip">
                    {c.name}
                    <button onClick={() => deleteCategory(c.id)}>×</button>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

    </div>
  );
}

export default App;
