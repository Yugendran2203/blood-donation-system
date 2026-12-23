import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { authRouter } from './auth.js';
import { api } from './routes.js';

if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is missing. Copy .env.example to .env');

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN }));
app.use(express.json());
app.use('/api/auth', authRouter);
app.use('/api', api);

app.use((err, req, res, next) => {
  if (err.code === 11000) return res.status(409).json({ error: 'Already exists' });
  if (['ValidationError', 'CastError'].includes(err.name)) {
    return res.status(400).json({ error: err.message });
  }
  console.error(err);
  res.status(err.status || 500).json({ error: 'Something went wrong' });
});

await mongoose.connect(process.env.MONGO_URI);
const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`API running on http://localhost:${port}`));
