/**
 * Migration script — syncs all models to the database (createDatabase + sync).
 * Usage: npm run migrate
 */
import { connectDatabase, sequelize } from '../config/database';
import '../models/User';
import '../models/OTP';
import '../models/Service';
import '../models/Order';
import '../models/Appointment';
import '../models/ChatMessage';
import '../models/OrderTracking';
// Side-effect import: registers ALL models with the sequelize instance before sync.
import '../models';

async function run() {
  console.log('▶️  Running migrations (sequelize.sync)…');
  await connectDatabase();
  await sequelize.sync({ alter: true });
  console.log('   ✓ All tables synced.');
  console.log('✅ Migrations complete.\n');
  await sequelize.close();
  process.exit(0);
  try {
    await sequelize.authenticate();
    await sequelize.sync({ force: true });
    console.log('Migration successful.');
    process.exit(0);
  } catch (error) {
    console.error('Migration error:', error);
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('❌ Migration failed:', err.message);
  process.exit(1);
});




run();