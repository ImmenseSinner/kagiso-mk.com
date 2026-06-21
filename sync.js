const sequelize = require('./src/config/database').default;
require('./src/models/User');
require('./src/models/OTP');
require('./src/models/Service');
require('./src/models/Order');
require('./src/models/Appointment');
require('./src/models/ChatMessage');
require('./src/models/OrderTracking');

sequelize.sync({ force: false })
  .then(() => { console.log('Tables synced'); process.exit(0); })
  .catch(err => { console.error(err); process.exit(1); });