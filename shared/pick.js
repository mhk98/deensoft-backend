const pick = (obj, keys) => {
  const picked = {};

  keys.forEach((key) => {
    if (obj && Object.prototype.hasOwnProperty.call(obj, key)) {
      picked[key] = obj[key];
    }
  });

  return picked;
};

module.exports = pick;
