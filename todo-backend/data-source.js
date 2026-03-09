const { DataSource } = require("typeorm");
const Task     = require("./entities/Task");
const Category = require("./entities/Category");

const AppDataSource = new DataSource({
  type: "postgres",
  host:     process.env.DB_HOST     || "localhost",
  port:     parseInt(process.env.DB_PORT) || 5432,
  username: process.env.DB_USER     || "postgres",
  password: process.env.DB_PASSWORD || "postgres",
  database: process.env.DB_NAME     || "todo_db",
  synchronize: true, // auto-creates/alters tables — disable in production
  logging: false,
  entities: [Task, Category],
});

module.exports = { AppDataSource };
