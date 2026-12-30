// Load JSON as data. The TS test loader rewrites some labels into reserved JS names.
module.exports = {
  ...require("sentiment/languages/en/labels.json"),
  ...require("sentiment/build/emoji.json"),
};
