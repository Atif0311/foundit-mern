const jwt = require('jsonwebtoken');

// Signs a JWT containing only the user id. 7 days keeps the demo simple;
// a production app would add refresh tokens.
const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });

module.exports = generateToken;
