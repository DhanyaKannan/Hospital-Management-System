const { Schema, model } = require('mongoose');
const ref = (r) => ({ type: Schema.Types.ObjectId, ref: r });
const req = { type: String, required: true, trim: true };
const st = (d) => ({ type: String, default: d });
const make = (name, def) => model(name, new Schema(def, { timestamps: true }));

exports.User = make('User', { name: req, email: { ...req, unique: true, lowercase: true }, password: { ...req, select: false }, role: req, active: { type: Boolean, default: true } });
exports.Ward = make('Ward', { name: req, department: String });
exports.Bed = make('Bed', { number: { ...req, unique: true }, room: String, ward: { ...ref('Ward'), required: true }, status: st('Available') });
exports.Patient = make('Patient', { uhid: { type: String, unique: true }, name: req, age: Number, gender: String, phone: String, allergies: String, priority: st('Normal') });
exports.Appointment = make('Appointment', { patient: ref('Patient'), doctor: ref('User'), date: String, token: Number, status: st('Waiting') });
exports.Vital = make('Vital', { patient: ref('Patient'), bp: String, temperature: Number, pulse: Number });
exports.Medicine = make('Medicine', { name: req, stock: { type: Number, min: 0, default: 0 }, price: { type: Number, min: 0 }, expiry: Date });
exports.Prescription = make('Prescription', { patient: ref('Patient'), medicine: ref('Medicine'), quantity: { type: Number, min: 1, required: true }, dosage: String, status: st('Prescribed'), givenAt: Date });
exports.Lab = make('Lab', { patient: ref('Patient'), test: req, result: String, status: st('Ordered') });
exports.Admission = make('Admission', { patient: ref('Patient'), bed: ref('Bed'), doctor: ref('User'), reason: String, status: st('Admitted'), nurseOk: Boolean, pharmacyOk: Boolean, billingOk: Boolean });
exports.Task = make('Task', { title: req, type: String, bed: ref('Bed'), assignedTo: ref('User'), status: st('Pending') });
exports.Bill = make('Bill', { patient: ref('Patient'), consultation: { type: Number, min: 0, default: 0 }, roomCharge: { type: Number, min: 0, default: 0 }, medicineCharge: Number, labCharge: Number, total: Number, status: st('Unpaid') });
exports.Log = make('Log', { user: String, role: String, action: String });
