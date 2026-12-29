const jwt = require('jsonwebtoken');
const { User } = require('../models');
module.exports = async (req, res, next) => {
  try {
    const { id } = jwt.verify((req.headers.authorization || '').slice(7), process.env.JWT_SECRET);
    req.user = await User.findById(id);
    if (!req.user?.active) throw new Error();
    next();
  } catch { res.status(401).json({ message: 'Please log in again' }); }
};
