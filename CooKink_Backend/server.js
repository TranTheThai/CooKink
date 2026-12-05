const dotenv = require('dotenv');
dotenv.config();
const http = require('http');
const app = require('./src/app');
const { connectDB } = require('./src/config/db');
const { startExpirePremiumJob } = require('./src/jobs/expirePremiumJob');
const { setupSockets } = require('./src/sockets');

const PORT = process.env.PORT || 5001;

connectDB().then(() => {
  startExpirePremiumJob();
  const server = http.createServer(app);
  setupSockets(server, {
    allowedCorsOrigins: app.get('allowedCorsOrigins'),
  });
  server.listen(PORT);
});
