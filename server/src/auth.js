import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from './models.js';

const sign = (user) => jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '1d' });

export function requireAuth(...roles) {
  return async (req, res, next) => {
    let payload;
    try {
      payload = jwt.verify(req.headers.authorization?.split(' ')[1], process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ error: 'Please log in' });
    }
    req.user = await User.findById(payload.id);
    if (!req.user) return res.status(401).json({ error: 'Please log in' });
    if (roles.length && !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Not allowed for your role' });
    }
    next();
  };
}

export const authRouter = Router();

authRouter.post('/register', async (req, res) => {
  const { name, email, password, phone, city, role, bloodGroup } = req.body;
  if (!['donor', 'patient', 'hospital', 'bloodbank'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role' });
  }
  if (typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ error: 'Password needs at least 8 characters' });
  }
  if (role === 'donor' && !bloodGroup) {
    return res.status(400).json({ error: 'Donors must select a blood group' });
  }
  const user = await User.create({
    name, email, phone, city, role,
    bloodGroup: bloodGroup || undefined,
    password: await bcrypt.hash(password, 10),
  });
  const { password: _, ...safe } = user.toObject();
  res.status(201).json({ token: sign(user), user: safe });
});

authRouter.post('/login', async (req, res) => {
  const email = String(req.body.email ?? '').toLowerCase().trim();
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await bcrypt.compare(String(req.body.password ?? ''), user.password))) {
    return res.status(401).json({ error: 'Wrong email or password' });
  }
  const { password: _, ...safe } = user.toObject();
  res.json({ token: sign(user), user: safe });
});
