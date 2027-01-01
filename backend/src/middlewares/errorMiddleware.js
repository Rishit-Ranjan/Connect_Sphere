const errorMiddleware = (err, req, res, next) => {
  if (process.env.NODE_ENV !== 'production') {
    console.error(err.stack);
  }
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    message: err.message || 'Server error'
  });
};

export default errorMiddleware;