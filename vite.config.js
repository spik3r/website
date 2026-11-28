const { resolve } = require("node:path");

module.exports = {
  base: "/",
  build: {
    rollupOptions: {
      input: {
        home: resolve(__dirname, "index.html"),
        legacy: resolve(__dirname, "legacy/index.html"),
      },
    },
  },
};
