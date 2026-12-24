const os = require('os');

const lan = Object.values(os.networkInterfaces())
  .flat()
  .filter((i) => i.family === 'IPv4' && !i.internal)
  .map((i) => i.address);

const pages = process.env.GITHUB_PAGES === 'true';

module.exports = {
  allowedDevOrigins: ['127.0.0.1', ...lan],
  ...(pages && { output: 'export', basePath: '/distribution-grapher' }),
};