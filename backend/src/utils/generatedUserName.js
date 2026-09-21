const { uniqueNamesGenerator, adjectives, names, NumberDictionary } = require('unique-names-generator');

function generatedUserName() {
  const numberSuffix = NumberDictionary.generate({ min: 100, max: 999 });
  return uniqueNamesGenerator({
    dictionaries: [adjectives, names, numberSuffix],
    separator: '_',
    style: 'lowerCase'
  });
}

function generatedNumbers() {
  const numberSuffix = NumberDictionary.generate({ length: 8 });
  return uniqueNamesGenerator({
    dictionaries: [numberSuffix],
    length: 1
  });
}

module.exports = { generatedUserName, generatedNumbers };