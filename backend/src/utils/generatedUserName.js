const { uniqueNamesGenerator, adjectives, nouns, NumberDictionary } = require('unique-names-generator');

function generatedUserName() {
  const numberSuffix = NumberDictionary.generate({ min: 100, max: 999 });

  return uniqueNamesGenerator({
    dictionaries: [adjectives, nouns, numberSuffix],
    separator: '_',
    style: 'lowerCase'
  });
}

module.exports = { generatedUserName };