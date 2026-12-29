const ROLES = ['SuperAdmin', 'Admin', 'Receptionist', 'Doctor', 'Nurse', 'Pharmacist', 'LabTech', 'Billing', 'Housekeeping'];
const CARE = ROLES.slice(0, 8);
const f = (n, type = 'text', extra) => ({ n, type, ...extra });
const patient = f('patient', 'ref', { from: 'patients' });
const doctor = f('doctor', 'ref', { from: 'users', role: 'Doctor' });
const p = (title, view, add, fields, cols, edit = []) => ({ title, view, add, fields, cols: cols.split(' '), edit });

export const PAGES = {
  users: p('Staff', ['SuperAdmin', 'Admin'], ['SuperAdmin'], [f('name'), f('email', 'email'), f('password', 'password'), f('role', 'select', { options: ROLES })], 'name email role active', ['SuperAdmin']),
  wards: p('Wards', ['SuperAdmin', 'Admin'], ['SuperAdmin'], [f('name'), f('department')], 'name department'),
  beds: p('Beds', ['SuperAdmin', 'Admin', 'Receptionist'], ['SuperAdmin'], [f('number'), f('room'), f('ward', 'ref', { from: 'wards' })], 'number room ward status'),
  patients: p('Patients', CARE, ['Receptionist'], [f('name'), f('age', 'number'), f('gender', 'select', { options: ['Male', 'Female', 'Other'] }), f('phone'), f('allergies'), f('priority', 'select', { options: ['Normal', 'Red', 'Yellow', 'Green'] })], 'uhid name age phone allergies priority'),
  appointments: p('Appointments', ['SuperAdmin', 'Admin', 'Receptionist', 'Doctor', 'Nurse'], ['Receptionist'], [patient, doctor, f('date', 'date')], 'date token patient doctor status'),
  vitals: p('Vitals', ['SuperAdmin', 'Admin', 'Doctor', 'Nurse'], ['Nurse'], [patient, f('bp'), f('temperature', 'number'), f('pulse', 'number')], 'patient bp temperature pulse createdAt'),
  prescriptions: p('Prescriptions', ['SuperAdmin', 'Admin', 'Doctor', 'Nurse', 'Pharmacist'], ['Doctor'], [patient, f('medicine', 'ref', { from: 'medicines' }), f('quantity', 'number'), f('dosage')], 'patient medicine quantity dosage status givenAt'),
  medicines: p('Medicine stock', ['SuperAdmin', 'Admin', 'Pharmacist'], ['SuperAdmin', 'Pharmacist'], [f('name'), f('stock', 'number'), f('price', 'number'), f('expiry', 'date')], 'name stock price expiry', ['SuperAdmin', 'Pharmacist']),
  labs: p('Lab', ['SuperAdmin', 'Admin', 'Doctor', 'Nurse', 'LabTech'], ['Doctor'], [patient, f('test')], 'patient test status result', ['LabTech']),
  admissions: p('Admissions and discharge', CARE, ['Receptionist'], [patient, f('bed', 'ref', { from: 'beds' }), doctor, f('reason')], 'patient bed doctor status nurseOk pharmacyOk billingOk'),
  tasks: p('Tasks', ROLES, ['SuperAdmin', 'Admin', 'Nurse'], [f('title'), f('type', 'select', { options: ['Patient care', 'Cleaning', 'Transport', 'Other'] }), f('bed', 'ref', { from: 'beds', optional: true }), f('assignedTo', 'ref', { from: 'users', optional: true })], 'title type bed assignedTo status'),
  bills: p('Billing', ['SuperAdmin', 'Admin', 'Billing', 'Receptionist'], ['Billing'], [patient, f('consultation', 'number'), f('roomCharge', 'number')], 'patient consultation roomCharge medicineCharge labCharge total status'),
  logs: p('Activity log', ['SuperAdmin', 'Admin'], [], [], 'createdAt user role action'),
};
