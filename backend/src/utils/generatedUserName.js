const { uniqueNamesGenerator, adjectives, names, NumberDictionary } = require('unique-names-generator');

function generatedUserName() {
  const numberSuffix = NumberDictionary.generate({ min: 100, max: 999 });
  return uniqueNamesGenerator({
    dictionaries: [adjectives, names, numberSuffix],
    separator: '_',
    style: 'lowerCase'
  });
}

module.exports = { generatedUserName };