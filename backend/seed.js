require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const M = require('./models');

const staffList = [
  { name: 'Senthil Kumar', email: process.env.ADMIN_EMAIL.toLowerCase(), password: process.env.ADMIN_PASSWORD, role: 'SuperAdmin' },
  { name: 'Karthikeyan Natarajan', email: 'admin@hms.com', password: 'Staff@123', role: 'Admin' },
  { name: 'Anitha Rajendran', email: 'reception@hms.com', password: 'Staff@123', role: 'Receptionist' },
  { name: 'Dr. Aravindh Subramanian', email: 'doctor1@hms.com', password: 'Staff@123', role: 'Doctor' },
  { name: 'Dr. Meenakshi Sundaram', email: 'doctor2@hms.com', password: 'Staff@123', role: 'Doctor' },
  { name: 'Kavitha Murugesan', email: 'nurse@hms.com', password: 'Staff@123', role: 'Nurse' },
  { name: 'Suresh Babu', email: 'pharmacy@hms.com', password: 'Staff@123', role: 'Pharmacist' },
  { name: 'Praveen Kumar', email: 'lab@hms.com', password: 'Staff@123', role: 'LabTech' },
  { name: 'Divya Selvam', email: 'billing@hms.com', password: 'Staff@123', role: 'Billing' },
  { name: 'Murugan Palani', email: 'housekeeping@hms.com', password: 'Staff@123', role: 'Housekeeping' },
];

const daysFromNow = (n) => new Date(Date.now() + n * 86400000);
const todayStr = () => new Date().toISOString().slice(0, 10);

async function ensureUsers() {
  const map = {};
  for (const s of staffList) {
    let user = await M.User.findOne({ email: s.email });
    if (!user) {
      user = await M.User.create({
        name: s.name,
        email: s.email,
        role: s.role,
        password: await bcrypt.hash(s.password, 10),
        active: true,
      });
    } else if (user.name === 'Super Admin' && s.role === 'SuperAdmin') {
      user.name = s.name;
      await user.save();
    }
    map[s.email] = user;
  }
  return map;
}

async function seedAll() {
  await require('./config/db')();
  console.log('Connected to MongoDB');

  const users = await ensureUsers();
  const dr1 = users['doctor1@hms.com'];
  const dr2 = users['doctor2@hms.com'];
  const nurse = users['nurse@hms.com'];
  const hk = users['housekeeping@hms.com'];

  // 1. Wards (5)
  const wardDefs = [
    { name: 'General Ward A', department: 'General Medicine' },
    { name: 'Cardiology Ward', department: 'Cardiology' },
    { name: 'Pediatrics Ward', department: 'Pediatrics' },
    { name: 'Orthopedics Ward', department: 'Orthopedics' },
    { name: 'ICU Ward', department: 'Critical Care' },
  ];
  const wards = [];
  for (const w of wardDefs) {
    let doc = await M.Ward.findOne({ name: w.name });
    if (!doc) doc = await M.Ward.create(w);
    wards.push(doc);
  }

  // 2. Beds (5)
  const bedDefs = [
    { number: 'G-101', room: 'Room 101', ward: wards[0]._id, status: 'Occupied' },
    { number: 'C-201', room: 'Room 201', ward: wards[1]._id, status: 'Occupied' },
    { number: 'P-301', room: 'Room 301', ward: wards[2]._id, status: 'Discharge Pending' },
    { number: 'O-401', room: 'Room 401', ward: wards[3]._id, status: 'Cleaning' },
    { number: 'I-501', room: 'Room 501', ward: wards[4]._id, status: 'Available' },
  ];
  const beds = [];
  for (const b of bedDefs) {
    let doc = await M.Bed.findOne({ number: b.number });
    if (!doc) doc = await M.Bed.create(b);
    beds.push(doc);
  }

  // 3. Patients (5 - Tamil names)
  const patientDefs = [
    { uhid: 'HMS01', oldUhid: 'UHID20260001', name: 'Rajesh Kannan', age: 42, gender: 'Male', phone: '9840112233', allergies: 'Penicillin', priority: 'Red' },
    { uhid: 'HMS02', oldUhid: 'UHID20260002', name: 'Lakshmi Narayanan', age: 35, gender: 'Female', phone: '9840223344', allergies: 'Sulfa', priority: 'Yellow' },
    { uhid: 'HMS03', oldUhid: 'UHID20260003', name: 'Vigneshwaran Selvam', age: 28, gender: 'Male', phone: '9840334455', allergies: 'None', priority: 'Normal' },
    { uhid: 'HMS04', oldUhid: 'UHID20260004', name: 'Priya Dharshini', age: 51, gender: 'Female', phone: '9840445566', allergies: 'Aspirin', priority: 'Green' },
    { uhid: 'HMS05', oldUhid: 'UHID20260005', name: 'Tamilselvan Mani', age: 9, gender: 'Male', phone: '9840556677', allergies: 'None', priority: 'Yellow' },
  ];
  const patients = [];
  for (const { oldUhid, ...p } of patientDefs) {
    let doc = await M.Patient.findOne({ uhid: p.uhid });
    if (!doc && oldUhid) {
      doc = await M.Patient.findOneAndUpdate({ uhid: oldUhid }, { uhid: p.uhid }, { new: true });
    }
    if (!doc) doc = await M.Patient.create(p);
    patients.push(doc);
  }

  // 4. Medicines (5)
  const medDefs = [
    { name: 'Paracetamol 500mg', stock: 120, price: 5, expiry: daysFromNow(365) },
    { name: 'Amoxicillin 250mg', stock: 15, price: 18, expiry: daysFromNow(180) },
    { name: 'Azithromycin 500mg', stock: 80, price: 25, expiry: daysFromNow(17) },
    { name: 'Cetirizine 10mg', stock: 10, price: 6, expiry: daysFromNow(22) },
    { name: 'Pantoprazole 40mg', stock: 60, price: 14, expiry: daysFromNow(450) },
  ];
  const meds = [];
  for (const m of medDefs) {
    let doc = await M.Medicine.findOne({ name: m.name });
    if (!doc) doc = await M.Medicine.create(m);
    meds.push(doc);
  }

  // 5. Appointments (5)
  if ((await M.Appointment.countDocuments()) === 0) {
    const date = todayStr();
    await M.Appointment.insertMany([
      { patient: patients[0]._id, doctor: dr1._id, date, token: 1, status: 'Done' },
      { patient: patients[1]._id, doctor: dr2._id, date, token: 2, status: 'In Consultation' },
      { patient: patients[2]._id, doctor: dr1._id, date, token: 3, status: 'Waiting' },
      { patient: patients[3]._id, doctor: dr2._id, date, token: 4, status: 'Waiting' },
      { patient: patients[4]._id, doctor: dr1._id, date, token: 5, status: 'In Consultation' },
    ]);
  }

  // 6. Vitals (5)
  if ((await M.Vital.countDocuments()) === 0) {
    await M.Vital.insertMany([
      { patient: patients[0]._id, bp: '148/95', temperature: 101.2, pulse: 102 },
      { patient: patients[1]._id, bp: '120/80', temperature: 98.8, pulse: 78 },
      { patient: patients[2]._id, bp: '118/76', temperature: 98.4, pulse: 72 },
      { patient: patients[3]._id, bp: '132/86', temperature: 99.1, pulse: 84 },
      { patient: patients[4]._id, bp: '105/70', temperature: 100.4, pulse: 96 },
    ]);
  }

  // 7. Prescriptions (5)
  if ((await M.Prescription.countDocuments()) === 0) {
    await M.Prescription.insertMany([
      { patient: patients[0]._id, medicine: meds[0]._id, quantity: 10, dosage: '1-0-1 after food', status: 'Given', givenAt: new Date() },
      { patient: patients[1]._id, medicine: meds[4]._id, quantity: 5, dosage: '1-0-0 before food', status: 'Issued' },
      { patient: patients[2]._id, medicine: meds[3]._id, quantity: 6, dosage: '0-0-1 at night', status: 'Prescribed' },
      { patient: patients[3]._id, medicine: meds[2]._id, quantity: 3, dosage: '1-0-0 after food', status: 'Missed' },
      { patient: patients[4]._id, medicine: meds[1]._id, quantity: 6, dosage: '1-1-1 after food', status: 'Issued' },
    ]);
  }

  // 8. Labs (5)
  if ((await M.Lab.countDocuments()) === 0) {
    await M.Lab.insertMany([
      { patient: patients[0]._id, test: 'ECG & Troponin-I', result: 'Mild ST elevation; Troponin borderline', status: 'Report Ready' },
      { patient: patients[1]._id, test: 'Complete Blood Count (CBC)', result: 'Hb 12.1 g/dL, WBC 7400 /uL', status: 'Report Ready' },
      { patient: patients[2]._id, test: 'Blood Sugar (Fasting)', result: '', status: 'Processing' },
      { patient: patients[3]._id, test: 'X-Ray Right Knee', result: '', status: 'Sample Collected' },
      { patient: patients[4]._id, test: 'Dengue NS1 & IgM', result: '', status: 'Ordered' },
    ]);
  }

  // 9. Admissions (5)
  if ((await M.Admission.countDocuments()) === 0) {
    await M.Admission.insertMany([
      { patient: patients[0]._id, bed: beds[0]._id, doctor: dr1._id, reason: 'High fever & hypertension monitoring', status: 'Admitted', nurseOk: false, pharmacyOk: false, billingOk: false },
      { patient: patients[1]._id, bed: beds[1]._id, doctor: dr2._id, reason: 'Chest pain observation', status: 'Admitted', nurseOk: false, pharmacyOk: false, billingOk: false },
      { patient: patients[4]._id, bed: beds[2]._id, doctor: dr1._id, reason: 'Viral fever recovery', status: 'Discharge Advised', nurseOk: true, pharmacyOk: false, billingOk: false },
      { patient: patients[3]._id, bed: beds[3]._id, doctor: dr2._id, reason: 'Knee ligament sprain treatment', status: 'Discharged', nurseOk: true, pharmacyOk: true, billingOk: true },
      { patient: patients[2]._id, bed: beds[4]._id, doctor: dr1._id, reason: 'Allergic reaction observation', status: 'Discharged', nurseOk: true, pharmacyOk: true, billingOk: true },
    ]);
  }

  // 10. Tasks (5)
  if ((await M.Task.countDocuments()) === 0) {
    await M.Task.insertMany([
      { title: 'Clean bed O-401', type: 'Cleaning', bed: beds[3]._id, assignedTo: hk._id, status: 'In-Progress' },
      { title: 'Check vitals for Rajesh Kannan', type: 'Patient care', bed: beds[0]._id, assignedTo: nurse._id, status: 'Assigned' },
      { title: 'Shift Priya Dharshini wheelchair to gate', type: 'Transport', bed: beds[3]._id, assignedTo: hk._id, status: 'Completed' },
      { title: 'Sanitize bed P-301 after discharge', type: 'Cleaning', bed: beds[2]._id, status: 'Pending' },
      { title: 'Restock emergency tray in ICU', type: 'Other', bed: beds[4]._id, assignedTo: nurse._id, status: 'On Hold' },
    ]);
  }

  // 11. Bills (5)
  if ((await M.Bill.countDocuments()) === 0) {
    await M.Bill.insertMany([
      { patient: patients[0]._id, consultation: 500, roomCharge: 2000, medicineCharge: 50, labCharge: 300, total: 2850, status: 'Unpaid' },
      { patient: patients[1]._id, consultation: 600, roomCharge: 3500, medicineCharge: 70, labCharge: 300, total: 4470, status: 'Unpaid' },
      { patient: patients[2]._id, consultation: 400, roomCharge: 0, medicineCharge: 0, labCharge: 300, total: 700, status: 'Paid' },
      { patient: patients[3]._id, consultation: 500, roomCharge: 2500, medicineCharge: 75, labCharge: 300, total: 3375, status: 'Paid' },
      { patient: patients[4]._id, consultation: 450, roomCharge: 1500, medicineCharge: 108, labCharge: 300, total: 2358, status: 'Unpaid' },
    ]);
  }

  // 12. Activity Logs (5)
  if ((await M.Log.countDocuments()) === 0) {
    await M.Log.insertMany([
      { user: 'Senthil Kumar', role: 'SuperAdmin', action: 'Added wards' },
      { user: 'Senthil Kumar', role: 'SuperAdmin', action: 'Added beds' },
      { user: 'Anitha Rajendran', role: 'Receptionist', action: 'Added patients' },
      { user: 'Dr. Aravindh Subramanian', role: 'Doctor', action: 'Added prescriptions' },
      { user: 'Divya Selvam', role: 'Billing', action: 'bills: Paid' },
    ]);
  }

  const counts = {
    users: await M.User.countDocuments(),
    wards: await M.Ward.countDocuments(),
    beds: await M.Bed.countDocuments(),
    patients: await M.Patient.countDocuments(),
    medicines: await M.Medicine.countDocuments(),
    appointments: await M.Appointment.countDocuments(),
    vitals: await M.Vital.countDocuments(),
    prescriptions: await M.Prescription.countDocuments(),
    labs: await M.Lab.countDocuments(),
    admissions: await M.Admission.countDocuments(),
    tasks: await M.Task.countDocuments(),
    bills: await M.Bill.countDocuments(),
    logs: await M.Log.countDocuments(),
  };
  console.log('Seed completed! Collection counts:', counts);
  await mongoose.disconnect();
}

seedAll().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
