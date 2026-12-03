require('dotenv').config();
const { connectDatabase, disconnectDatabase } = require('../config/database');
const { seedDatabaseData } = require('./seedData');

const runSeed = async () => {
  try {
    await connectDatabase();
    const result = await seedDatabaseData({ reset: true });
    console.log(
      `[Seed] Database reset & seeded successfully: ${result.usersCount} users, ${result.conferencesCount} conferences, ${result.submissionsCount} submissions.`
    );
  } catch (err) {
    console.error('[Seed] Failed:', err);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
};

runSeed();
