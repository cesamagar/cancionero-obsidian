const {
  visibleProperties,
  visiblePropertyGroups,
  resolveNoteTypeFields,
  formatDateDDMMYYYY,
} = require("../../helpers/noteProperties");

module.exports = {
  visibleProperties,
  visiblePropertyGroups,
  resolveNoteTypeFields,
  formatDateDDMMYYYY,
  setupEleventy(eleventyConfig) {
    eleventyConfig.addFilter("visibleNoteProperties", function (noteProps, fields) {
      return visibleProperties(noteProps, fields);
    });
    eleventyConfig.addFilter(
      "visibleNotePropertyGroups",
      function (noteProps, fields, showEmpty, tipo) {
        return visiblePropertyGroups(noteProps, fields, showEmpty, undefined, tipo);
      }
    );
    eleventyConfig.addFilter("resolveFieldsForType", function (tipo, fields) {
      return resolveNoteTypeFields(tipo, fields);
    });
    eleventyConfig.addFilter("formatDateDDMMYYYY", function (fecha) {
      return formatDateDDMMYYYY(fecha);
    });
  },
};
