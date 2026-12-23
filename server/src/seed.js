import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { User } from './models.js';

const { MONGO_URI, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
await mongoose.connect(MONGO_URI);

await User.updateOne(
  { email: ADMIN_EMAIL.toLowerCase() },
  { $setOnInsert: {
    name: 'Admin', phone: '0000000000', city: 'chennai', role: 'admin',
    password: await bcrypt.hash(ADMIN_PASSWORD, 10),
  } },
  { upsert: true },
);

console.log(`Admin ready: ${ADMIN_EMAIL}`);
await mongoose.disconnect();
