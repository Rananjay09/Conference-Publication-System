require('dotenv').config();
const app = require('./app');
const { connectDatabase } = require('./config/database');
const { seedIfEmpty } = require('./seed/seedData');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDatabase();
    await seedIfEmpty();

    app.listen(PORT, () => {
      console.log(`[CPS API] Server listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[CPS API] Fatal startup error:', err.message);
    process.exit(1);
  }
};

startServer();
