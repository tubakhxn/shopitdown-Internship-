const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./shopitdown-backend/models/User');
const db = 'mongodb://localhost:27017/shopitdown';

mongoose.connect(db, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(async () => {
    const password = await bcrypt.hash('tuba123', 10);
    const user = new User({
      username: 'Tuba',
      email: 'tubakhan.work@gmail.com',
      password,
      isVerified: true
    });
    await user.save();
    console.log('User seeded!');
    mongoose.disconnect();
  })
  .catch(err => {
    console.error('DB error:', err);
  });
