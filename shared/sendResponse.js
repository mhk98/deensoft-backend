const sendResponse = (res, payload) => {
  const {
    statusCode = 200,
    success = true,
    message = "Request successful",
    meta,
    data = null,
  } = payload;

  const response = {
    success,
    message,
    data,
  };

  if (meta !== undefined) {
    response.meta = meta;
  }

  return res.status(statusCode).json(response);
};

module.exports = sendResponse;
