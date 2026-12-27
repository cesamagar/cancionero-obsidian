const { visibleProperties } = require("../../helpers/noteProperties");

module.exports = {
  visibleProperties,
  setupEleventy(eleventyConfig) {
    eleventyConfig.addFilter("visibleNoteProperties", function (noteProps, fields) {
      return visibleProperties(noteProps, fields);
    });
  },
};
