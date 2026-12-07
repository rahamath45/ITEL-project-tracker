function forbidDelete(req, res) {
  return res.status(403).json({
    error: 'Permanent retention mode: records and activity logs cannot be deleted.',
  });
}

module.exports = { forbidDelete };
