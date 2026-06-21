const sequelize = require('./src/config/database').default;
const User = require('./src/models/User');
const OTP = require('./src/models/OTP');
const Service = require('./src/models/Service');
const Order = require('./src/models/Order');
const Appointment = require('./src/models/Appointment');
const ChatMessage = require('./src/models/ChatMessage');
const OrderTracking = require('./src/models/OrderTracking');
const Newsletter = require('./src/models/Newsletter');

async function migrate() {
  try {
    await sequelize.authenticate();
    console.log('Database connected.');
    
    // Sync all models (force: false to keep existing data)
    await sequelize.sync({ force: false });
    console.log('All tables created/updated successfully.');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrate();