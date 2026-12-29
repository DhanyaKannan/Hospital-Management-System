const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const auth = require('../middleware/auth');
const M = require('../models');
const { RES, FLOWS, ROLES, CLEARANCE } = require('./rules');

const wrap = (fn) => (req, res) => fn(req, res).catch((e) => res.status(400).json({ message: e.code === 11000 ? 'Already exists' : e.message }));
const check = (ok, msg) => { if (!ok) throw new Error(msg); };
const done = async (req, res, text) => {
  await M.Log.create({ user: req.user.name, role: req.user.role, action: text });
  req.app.get('io').emit('changed');
  res.json({ ok: true });
};

router.post('/auth/login', wrap(async (req, res) => {
  const user = await M.User.findOne({ email: String(req.body.email).toLowerCase().trim() }).select('+password');
  check(user?.active && await bcrypt.compare(String(req.body.password), user.password), 'Wrong email or password');
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1d' });
  res.json({ token, user: { id: user._id, name: user.name, role: user.role } });
}));
router.use(auth);

router.get('/dashboard', wrap(async (req, res) => {
  const role = req.user.role, late = new Date(Date.now() - 30 * 60000), soon = new Date(Date.now() + 30 * 86400000);
  const mine = ['SuperAdmin', 'Admin', 'Nurse'].includes(role) ? {} : { assignedTo: req.user._id };
  const open = { ...mine, status: { $nin: ['Completed', 'Inspected'] } };
  res.json({
    beds: await M.Bed.find().populate('ward', 'name').sort('number'),
    counts: {
      'Open tasks (shift handover)': await M.Task.countDocuments(open),
      'Delayed over 30 min': await M.Task.countDocuments({ ...mine, status: { $in: ['Pending', 'Assigned'] }, updatedAt: { $lt: late } }),
      'Admitted patients': await M.Admission.countDocuments({ status: { $ne: 'Discharged' } }),
      'Low stock medicines': await M.Medicine.countDocuments({ stock: { $lt: 20 } }),
      'Expiring in 30 days': await M.Medicine.countDocuments({ expiry: { $lt: soon } }),
    },
  });
}));

router.get('/:res', wrap(async (req, res) => {
  const name = req.params.res, cfg = RES[name], { role, id } = req.user;
  check(cfg?.view.includes(role), 'Not allowed');
  const filter = name === 'tasks' && !['SuperAdmin', 'Admin', 'Nurse'].includes(role) ? { assignedTo: id } : {};
  const paths = ['patient', 'doctor', 'medicine', 'bed', 'ward', 'assignedTo'].filter((p) => cfg.model.schema.path(p));
  const rows = await cfg.model.find(filter).populate(paths, 'name number uhid').sort('-createdAt').limit(200).lean();
  res.json(rows.map((row) => {
    let actions = Object.entries(FLOWS[name]?.[row.status] || {}).filter(([, roles]) => roles.includes(role)).map(([to]) => to);
    if (name === 'tasks' && !['SuperAdmin', 'Admin'].includes(role))
      actions = actions.filter((a) => ['Assigned', 'Inspected'].includes(a) || String(row.assignedTo?._id) === id);
    if (name === 'admissions' && row.status === 'Discharge Advised')
      actions = actions.concat(Object.keys(CLEARANCE).filter((k) => CLEARANCE[k] === role && !row[k]));
    return { ...row, actions };
  }));
}));

const pick = (cfg, body) => Object.fromEntries(cfg.fields.filter((f) => body[f] !== undefined && body[f] !== '').map((f) => [f, body[f]]));

router.post('/:res', wrap(async (req, res) => {
  const name = req.params.res, cfg = RES[name];
  check(cfg?.add.includes(req.user.role), 'Not allowed');
  const data = pick(cfg, req.body);
  delete data.result;
  if (name === 'users') {
    check(ROLES.includes(data.role) && data.password?.length >= 6, 'Choose a role and a password of 6+ characters');
    data.password = await bcrypt.hash(data.password, 10);
  }
  if (name === 'patients') {
    const existing = await M.Patient.find({ uhid: /^HMS\d+$/ }, 'uhid').lean();
    const max = existing.reduce((m, p) => Math.max(m, Number(p.uhid.slice(3))), 0);
    data.uhid = 'HMS' + String(max + 1).padStart(2, '0');
  }
  if (['appointments', 'vitals', 'prescriptions', 'labs', 'admissions', 'bills'].includes(name)) check(data.patient, 'Select a patient');
  if (name === 'appointments') data.token = 1 + await M.Appointment.countDocuments({ date: data.date });
  if (name === 'prescriptions') {
    const p = await M.Patient.findById(data.patient), med = await M.Medicine.findById(data.medicine);
    check(p && med, 'Select patient and medicine');
    const bad = (p.allergies || '').split(',').map((a) => a.trim().toLowerCase()).find((a) => a && med.name.toLowerCase().includes(a));
    check(!bad, `ALLERGY WARNING: patient is allergic to ${bad}`);
  }
  if (name === 'tasks' && data.assignedTo) data.status = 'Assigned';
  if (name === 'bills') {
    const last = await M.Bill.findOne({ patient: data.patient }).sort('-createdAt');
    const since = { patient: data.patient, createdAt: { $gt: last?.createdAt || new Date(0) } };
    const meds = await M.Prescription.find({ ...since, status: { $ne: 'Prescribed' } }).populate('medicine');
    data.medicineCharge = meds.reduce((s, x) => s + x.quantity * (x.medicine?.price || 0), 0);
    data.labCharge = 300 * await M.Lab.countDocuments(since);
    data.total = Number(data.consultation || 0) + Number(data.roomCharge || 0) + data.medicineCharge + data.labCharge;
  }
  if (name === 'admissions') {
    check(!await M.Admission.exists({ patient: data.patient, status: { $ne: 'Discharged' } }), 'Patient is already admitted');
    const bed = await M.Bed.findOneAndUpdate({ _id: data.bed, status: { $in: ['Available', 'Reserved'] } }, { status: 'Occupied' });
    check(bed, 'That bed is not free');
  }
  await cfg.model.create(data);
  await done(req, res, `Added ${name}`);
}));

router.put('/:res/:id', wrap(async (req, res) => {
  const name = req.params.res, cfg = RES[name];
  check(cfg?.edit.includes(req.user.role), 'Not allowed');
  const data = pick(cfg, req.body);
  if (data.password) data.password = await bcrypt.hash(data.password, 10);
  await cfg.model.findByIdAndUpdate(req.params.id, data, { runValidators: true });
  await done(req, res, `Edited ${name}`);
}));

router.post('/:res/:id/action', wrap(async (req, res) => {
  const { res: name, id } = req.params, { to, assignedTo } = req.body, role = req.user.role;
  check(RES[name]?.view.includes(role), 'Not allowed');
  const doc = await RES[name].model.findById(id);
  check(doc, 'Not found');

  if (name === 'admissions' && CLEARANCE[to]) {
    check(CLEARANCE[to] === role && doc.status === 'Discharge Advised', 'Not allowed');
    if (to === 'pharmacyOk') check(!await M.Prescription.exists({ patient: doc.patient, status: 'Prescribed' }), 'Medicines are still waiting to be issued');
    if (to === 'billingOk') {
      const bills = await M.Bill.find({ patient: doc.patient, createdAt: { $gte: doc.createdAt } });
      check(bills.length && bills.every((b) => b.status === 'Paid'), 'Create the bill and mark it Paid first');
    }
    doc[to] = true;
  } else {
    check(FLOWS[name]?.[doc.status]?.[to]?.includes(role), 'This step is not allowed');
    if (name === 'tasks') {
      if (to === 'Assigned') { check(assignedTo, 'Choose a staff member'); doc.assignedTo = assignedTo; }
      else if (to !== 'Inspected' && !['SuperAdmin', 'Admin'].includes(role)) check(String(doc.assignedTo) === req.user.id, 'This task is not yours');
    }
    if (to === 'Discharged') {
      check(doc.nurseOk && doc.pharmacyOk && doc.billingOk, 'Nurse, Pharmacy and Billing clearance pending');
      const bed = await M.Bed.findByIdAndUpdate(doc.bed, { status: 'Cleaning' });
      await M.Task.create({ title: `Clean bed ${bed.number}`, type: 'Cleaning', bed: bed._id });
    }
    if (name === 'prescriptions' && to === 'Issued') {
      const ok = await M.Medicine.findOneAndUpdate({ _id: doc.medicine, stock: { $gte: doc.quantity } }, { $inc: { stock: -doc.quantity } });
      check(ok, 'Not enough stock');
    }
    if (to === 'Given') doc.givenAt = new Date();
    doc.status = to;
    if (name === 'admissions' && to === 'Discharge Advised') await M.Bed.findByIdAndUpdate(doc.bed, { status: 'Discharge Pending' });
    if (name === 'tasks' && doc.type === 'Cleaning' && ['Completed', 'Inspected'].includes(to))
      await M.Bed.findByIdAndUpdate(doc.bed, { status: to === 'Completed' ? 'Awaiting Inspection' : 'Available' });
  }
  await doc.save();
  await done(req, res, `${name}: ${to}`);
}));
module.exports = router;
