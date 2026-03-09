const { EntitySchema } = require("typeorm");

const Category = new EntitySchema({
  name: "Category",
  tableName: "categories",
  columns: {
    id:     { type: "int", primary: true, generated: true },
    name:   { type: "varchar" },
    userId: { type: "varchar" },
  },
  relations: {
    tasks: {
      type: "one-to-many",
      target: "Task",
      inverseSide: "category",
    },
  },
});

module.exports = Category;
