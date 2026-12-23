import { Router } from 'express';
import { requireAuth } from './auth.js';
import { User, BloodRequest, Donation, Stock, Notification } from './models.js';
import { compatibleDonors, isEligible, BLOOD_GROUPS } from './compatibility.js';

export const api = Router();

// ---- Profile ----
api.get('/me', requireAuth(), (req, res) => res.json(req.user));

api.patch('/me/availability', requireAuth('donor'), async (req, res) => {
  req.user.available = Boolean(req.body.available);
  await req.user.save();
  res.json(req.user);
});

// ---- Blood requests ----
async function notifyDonors(request) {
  const donors = await User.find({
    role: 'donor',
    available: true,
    city: request.city,
    bloodGroup: { $in: compatibleDonors(request.bloodGroup) },
    _id: { $ne: request.requester },
  });
  const matches = donors.filter((d) => isEligible(d.lastDonation));
  await Notification.insertMany(matches.map((d) => ({
    user: d._id,
    request: request._id,
    message: `${request.emergency ? 'EMERGENCY: ' : ''}${request.bloodGroup} blood needed at ${request.hospital}, ${request.city}`,
  })));
  return matches.length;
}

api.post('/requests', requireAuth('patient', 'hospital', 'admin'), async (req, res) => {
  const { patientName, bloodGroup, units, hospital, city, emergency } = req.body;
  const request = await BloodRequest.create({
    requester: req.user._id, patientName, bloodGroup, units, hospital, city, emergency,
  });
  const notified = await notifyDonors(request);
  res.status(201).json({ request, notified });
});

// Own requests, with contacts of donors who accepted
api.get('/requests/mine', requireAuth(), async (req, res) => {
  res.json(await BloodRequest.find({ requester: req.user._id })
    .populate('donors', 'name phone bloodGroup')
    .sort('-createdAt'));
});

// Requests this donor can help with
api.get('/requests/matching', requireAuth('donor'), async (req, res) => {
  const groups = BLOOD_GROUPS.filter((g) => compatibleDonors(g).includes(req.user.bloodGroup));
  res.json(await BloodRequest.find({
    city: req.user.city,
    bloodGroup: { $in: groups },
    status: { $in: ['open', 'accepted'] },
  }).select('-donors').sort('-emergency -createdAt'));
});

api.post('/requests/:id/accept', requireAuth('donor'), async (req, res) => {
  if (!req.user.available || !isEligible(req.user.lastDonation)) {
    return res.status(400).json({ error: 'You are not currently eligible or available' });
  }
  const groups = BLOOD_GROUPS.filter((g) => compatibleDonors(g).includes(req.user.bloodGroup));
  const request = await BloodRequest.findOneAndUpdate(
    { _id: req.params.id, city: req.user.city, bloodGroup: { $in: groups }, status: { $in: ['open', 'accepted'] } },
    { $addToSet: { donors: req.user._id }, status: 'accepted' },
    { new: true },
  );
  if (!request) return res.status(404).json({ error: 'Request not available' });
  res.json({ status: request.status });
});

api.patch('/requests/:id/status', requireAuth(), async (req, res) => {
  const { status } = req.body;
  if (!['fulfilled', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  const filter = { _id: req.params.id, status: { $in: ['open', 'accepted'] } };
  if (req.user.role !== 'admin') filter.requester = req.user._id;
  const request = await BloodRequest.findOneAndUpdate(filter, { status }, { new: true });
  if (!request) return res.status(404).json({ error: 'Request not found or already closed' });
  res.json(request);
});

// ---- Notifications ----
api.get('/notifications', requireAuth(), async (req, res) => {
  res.json(await Notification.find({ user: req.user._id }).sort('-createdAt').limit(20));
});

api.patch('/notifications/:id/read', requireAuth(), async (req, res) => {
  await Notification.updateOne({ _id: req.params.id, user: req.user._id }, { read: true });
  res.sendStatus(204);
});

// ---- Donations and stock ----
api.post('/donations', requireAuth('bloodbank', 'admin'), async (req, res) => {
  const email = String(req.body.donorEmail ?? '').toLowerCase().trim();
  const donor = await User.findOne({ email, role: 'donor' });
  if (!donor) return res.status(404).json({ error: 'Donor not found' });
  if (!isEligible(donor.lastDonation)) {
    return res.status(400).json({ error: 'Donor donated less than 90 days ago' });
  }
  const donation = await Donation.create({
    donor: donor._id, recordedBy: req.user._id,
    bloodGroup: donor.bloodGroup, units: req.body.units || 1,
  });
  donor.lastDonation = new Date();
  await donor.save();
  if (req.user.role === 'bloodbank') {
    await Stock.updateOne(
      { bank: req.user._id, bloodGroup: donor.bloodGroup },
      { $inc: { units: donation.units } },
      { upsert: true },
    );
  }
  res.status(201).json(donation);
});

api.get('/donations/mine', requireAuth('donor'), async (req, res) => {
  res.json(await Donation.find({ donor: req.user._id }).sort('-createdAt'));
});

api.put('/stock', requireAuth('bloodbank'), async (req, res) => {
  const { bloodGroup, units } = req.body;
  if (!BLOOD_GROUPS.includes(bloodGroup) || !Number.isInteger(units) || units < 0) {
    return res.status(400).json({ error: 'Invalid blood group or units' });
  }
  res.json(await Stock.findOneAndUpdate(
    { bank: req.user._id, bloodGroup }, { units }, { upsert: true, new: true },
  ));
});

api.get('/stock', requireAuth(), async (req, res) => {
  res.json(await Stock.find().populate('bank', 'name city phone').sort('bloodGroup'));
});

// ---- Admin ----
api.get('/admin/overview', requireAuth('admin'), async (req, res) => {
  const [users, requests, donations] = await Promise.all([
    User.find().sort('-createdAt'),
    BloodRequest.find().sort('-createdAt'),
    Donation.find().populate('donor', 'name').sort('-createdAt'),
  ]);
  res.json({ users, requests, donations });
});

api.delete('/admin/users/:id', requireAuth('admin'), async (req, res) => {
  if (req.params.id === req.user.id) {
    return res.status(400).json({ error: 'You cannot delete yourself' });
  }
  await User.findByIdAndDelete(req.params.id);
  res.sendStatus(204);
});
