const { EntitySchema } = require("typeorm");

const Task = new EntitySchema({
  name: "Task",
  tableName: "tasks",
  columns: {
    id: {
      type: "int",
      primary: true,
      generated: true,
    },
    title: {
      type: "varchar",
    },
    completed: {
      type: "boolean",
      default: false,
    },
    userId: {
      type: "varchar",
    },
    priority: {
      type: "varchar",
      nullable: true,
    },
    dueDate: {
      type: "date",
      nullable: true,
    },
    createdAt: {
      type: "timestamp",
      createDate: true,
    },
  },
  relations: {
    category: {
      type: "many-to-one",
      target: "Category",
      joinColumn: { name: "categoryId" },
      nullable: true,
      onDelete: "SET NULL", // DB-level safety net if category is deleted directly
      eager: false,
    },
  },
});

module.exports = Task;
