import mongoose from 'mongoose';
import { BLOOD_GROUPS } from './compatibility.js';

const { Schema, model } = mongoose;
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true });

export const ROLES = ['donor', 'patient', 'hospital', 'bloodbank', 'admin'];

export const User = model('User', new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  phone: { type: String, required: true },
  city: { type: String, required: true, lowercase: true, trim: true },
  role: { type: String, enum: ROLES, required: true },
  bloodGroup: { type: String, enum: BLOOD_GROUPS },
  available: { type: Boolean, default: true },
  lastDonation: Date,
}, { timestamps: true }));

export const BloodRequest = model('BloodRequest', new Schema({
  requester: ref('User'),
  patientName: { type: String, required: true },
  bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },
  units: { type: Number, required: true, min: 1, max: 20 },
  hospital: { type: String, required: true },
  city: { type: String, required: true, lowercase: true, trim: true },
  emergency: { type: Boolean, default: false },
  status: { type: String, enum: ['open', 'accepted', 'fulfilled', 'cancelled'], default: 'open' },
  donors: [{ type: Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true }));

export const Donation = model('Donation', new Schema({
  donor: ref('User'),
  recordedBy: ref('User'),
  bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },
  units: { type: Number, default: 1, min: 1, max: 2 },
}, { timestamps: true }));

export const Stock = model('Stock', new Schema({
  bank: ref('User'),
  bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },
  units: { type: Number, default: 0, min: 0 },
}).index({ bank: 1, bloodGroup: 1 }, { unique: true }));

export const Notification = model('Notification', new Schema({
  user: ref('User'),
  request: ref('BloodRequest'),
  message: String,
  read: { type: Boolean, default: false },
}, { timestamps: true }));
