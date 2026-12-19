function errorHandler(err, req, res, next) {
  console.error(err);

  if (err.name === 'MulterError') {
    return res.status(400).json({ message: 'Image upload error: ' + err.message });
  }

  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: err.message });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid ID format.' });
  }

  let statusCode = 500;
  if (err.statusCode) {
    statusCode = err.statusCode;
  }

  let message = 'Internal server error.';
  if (err.message) {
    message = err.message;
  }

  res.status(statusCode).json({ message: message });
}

module.exports = errorHandler;
