// Timeout middleware for slow requests
module.exports = (timeout = 60000) => {
  return (req, res, next) => {
    req.setTimeout(timeout);
    res.setTimeout(timeout);
    next();
  };
};
