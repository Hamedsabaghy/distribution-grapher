const os = require('os');

const lan = Object.values(os.networkInterfaces())
  .flat()
  .filter((i) => i.family === 'IPv4' && !i.internal)
  .map((i) => i.address);

module.exports = {
  allowedDevOrigins: ['127.0.0.1', ...lan],
};