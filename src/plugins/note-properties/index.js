const {
  visibleProperties,
  visiblePropertyGroups,
} = require("../../helpers/noteProperties");

module.exports = {
  visibleProperties,
  visiblePropertyGroups,
  setupEleventy(eleventyConfig) {
    eleventyConfig.addFilter("visibleNoteProperties", function (noteProps, fields) {
      return visibleProperties(noteProps, fields);
    });
    eleventyConfig.addFilter(
      "visibleNotePropertyGroups",
      function (noteProps, fields) {
        return visiblePropertyGroups(noteProps, fields);
      }
    );
  },
};
