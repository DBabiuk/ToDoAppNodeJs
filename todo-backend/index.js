require("reflect-metadata");
require("dotenv").config();

const express = require("express");
const cors    = require("cors");
const path    = require("path");
const { auth, requiresAuth } = require("express-openid-connect");
const { AppDataSource } = require("./data-source");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const authConfig = {
  authRequired: false,
  auth0Logout: true,
  secret:         process.env.AUTH0_SECRET,
  baseURL:        process.env.AUTH0_BASE_URL,
  clientID:       process.env.AUTH0_CLIENT_ID,
  issuerBaseURL:  process.env.AUTH0_ISSUER_BASE_URL,
};

app.use(auth(authConfig));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Returns current auth state — used by the React app on load
app.get("/auth/status", (req, res) => {
  if (req.oidc.isAuthenticated()) {
    res.json({ logged_in: true, user: req.oidc.user });
  } else {
    res.json({ logged_in: false });
  }
});

// ── Tasks ────────────────────────────────────────────────────────────────────

app.get("/api/tasks", requiresAuth(), async (req, res) => {
  try {
    const userId = req.oidc.user.sub;
    const { status, priority, categoryId, sortBy, order } = req.query;

    const dir = order?.toUpperCase() === "ASC" ? "ASC" : "DESC";

    const qb = AppDataSource.getRepository("Task")
      .createQueryBuilder("task")
      .leftJoinAndSelect("task.category", "category")
      .where("task.userId = :userId", { userId });

    if (status === "active")    qb.andWhere("task.completed = false");
    if (status === "completed") qb.andWhere("task.completed = true");
    if (priority)   qb.andWhere("task.priority = :priority", { priority });
    if (categoryId) qb.andWhere("category.id = :categoryId", { categoryId: parseInt(categoryId) });

    // Priority is a varchar, so alphabetical sort gives wrong order (high < low < medium).
    // Map to numeric weights so high=1, medium=2, low=3 and sort ASC.
    if (sortBy === "priority") {
      qb.orderBy("CASE task.priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 WHEN 'low' THEN 3 ELSE 2 END", "ASC");
    } else if (sortBy === "dueDate") {
      qb.orderBy("task.dueDate", dir);
    } else {
      qb.orderBy("task.createdAt", dir);
    }

    const tasks = await qb.getMany();
    res.json(tasks);
  } catch (err) {
    console.error("Failed to fetch tasks:", err);
    res.status(500).json({ error: "Failed to fetch tasks" });
  }
});

app.post("/api/tasks", requiresAuth(), async (req, res) => {
  try {
    const { title, priority = "medium", dueDate, categoryId } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ error: "Title is required" });
    }

    const userId   = req.oidc.user.sub;
    const taskRepo = AppDataSource.getRepository("Task");
    const task = taskRepo.create({
      title: title.trim(),
      userId,
      priority,
      dueDate:  dueDate  || null,
      category: categoryId ? { id: parseInt(categoryId) } : null,
    });
    await taskRepo.save(task);

    const saved = await taskRepo.findOne({ where: { id: task.id }, relations: ["category"] });
    res.status(201).json(saved);
  } catch (err) {
    console.error("Failed to create task:", err);
    res.status(500).json({ error: "Failed to create task" });
  }
});

app.put("/api/tasks/:id", requiresAuth(), async (req, res) => {
  try {
    const userId = req.oidc.user.sub;
    const { id } = req.params;
    const { title, completed, priority, dueDate, categoryId } = req.body;

    const taskRepo = AppDataSource.getRepository("Task");
    const task = await taskRepo.findOne({ where: { id: parseInt(id), userId }, relations: ["category"] });
    if (!task) return res.status(404).json({ error: "Task not found" });

    if (title     !== undefined) task.title     = title;
    if (completed !== undefined) task.completed = completed;
    if (priority  !== undefined) task.priority  = priority;
    if (dueDate   !== undefined) task.dueDate   = dueDate || null;
    if (categoryId !== undefined) {
      task.category = categoryId ? { id: parseInt(categoryId) } : null;
    }

    await taskRepo.save(task);
    const updated = await taskRepo.findOne({ where: { id: parseInt(id) }, relations: ["category"] });
    res.json(updated);
  } catch (err) {
    console.error("Failed to update task:", err);
    res.status(500).json({ error: "Failed to update task" });
  }
});

app.delete("/api/tasks/:id", requiresAuth(), async (req, res) => {
  try {
    const userId   = req.oidc.user.sub;
    const { id }   = req.params;
    const taskRepo = AppDataSource.getRepository("Task");

    const task = await taskRepo.findOneBy({ id: parseInt(id), userId });
    if (!task) return res.status(404).json({ error: "Task not found" });

    await taskRepo.delete({ id: parseInt(id), userId });
    res.status(204).send();
  } catch (err) {
    console.error("Failed to delete task:", err);
    res.status(500).json({ error: "Failed to delete task" });
  }
});

// ── Categories ────────────────────────────────────────────────────────────────

app.get("/api/categories", requiresAuth(), async (req, res) => {
  try {
    const categories = await AppDataSource.getRepository("Category").find({
      where:  { userId: req.oidc.user.sub },
      order:  { name: "ASC" },
    });
    res.json(categories);
  } catch (err) {
    console.error("Failed to fetch categories:", err);
    res.status(500).json({ error: "Failed to fetch categories" });
  }
});

app.post("/api/categories", requiresAuth(), async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: "Name is required" });
    }

    const categoryRepo = AppDataSource.getRepository("Category");
    const category = categoryRepo.create({ name: name.trim(), userId: req.oidc.user.sub });
    await categoryRepo.save(category);
    res.status(201).json(category);
  } catch (err) {
    console.error("Failed to create category:", err);
    res.status(500).json({ error: "Failed to create category" });
  }
});

app.delete("/api/categories/:id", requiresAuth(), async (req, res) => {
  try {
    const userId       = req.oidc.user.sub;
    const { id }       = req.params;
    const categoryRepo = AppDataSource.getRepository("Category");

    const category = await categoryRepo.findOneBy({ id: parseInt(id), userId });
    if (!category) return res.status(404).json({ error: "Category not found" });

    // Detach tasks from this category before deleting (application-level safety)
    await AppDataSource.query(
      `UPDATE tasks SET "categoryId" = NULL WHERE "categoryId" = $1 AND "userId" = $2`,
      [parseInt(id), userId]
    );

    await categoryRepo.delete({ id: parseInt(id), userId });
    res.status(204).send();
  } catch (err) {
    console.error("Failed to delete category:", err);
    res.status(500).json({ error: "Failed to delete category" });
  }
});

// SPA fallback — serve React for all unmatched routes
app.use((req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

AppDataSource.initialize()
  .then(() => {
    const port = process.env.PORT || 5000;
    app.listen(port, () => console.log(`Server: http://localhost:${port}`));
  })
  .catch((err) => {
    console.error("Database connection failed:", err);
    process.exit(1);
  });
