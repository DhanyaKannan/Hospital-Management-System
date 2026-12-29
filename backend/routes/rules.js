// Who can see / add / edit what, and which status can move to which.
const M = require('../models');
const SA = 'SuperAdmin', AD = 'Admin', RC = 'Receptionist', DR = 'Doctor', NU = 'Nurse', PH = 'Pharmacist', LB = 'LabTech', BL = 'Billing', HK = 'Housekeeping';
const ALL = [SA, AD, RC, DR, NU, PH, LB, BL, HK];
const CARE = [SA, AD, RC, DR, NU, PH, LB, BL];
const r = (model, view, add, fields, edit = []) => ({ model, view, add, fields: fields.split(' '), edit });

exports.ROLES = ALL;
exports.RES = {
  users: r(M.User, [SA, AD, NU, RC, DR], [SA], 'name email password role active', [SA]),
  wards: r(M.Ward, ALL, [SA], 'name department', [SA]),
  beds: r(M.Bed, ALL, [SA], 'number room ward', [SA]),
  patients: r(M.Patient, CARE, [RC], 'name age gender phone allergies priority', [RC]),
  appointments: r(M.Appointment, [SA, AD, RC, DR, NU], [RC], 'patient doctor date'),
  vitals: r(M.Vital, [SA, AD, DR, NU], [NU], 'patient bp temperature pulse'),
  prescriptions: r(M.Prescription, [SA, AD, DR, NU, PH], [DR], 'patient medicine quantity dosage'),
  medicines: r(M.Medicine, [SA, AD, DR, NU, PH], [PH, SA], 'name stock price expiry', [PH, SA]),
  labs: r(M.Lab, [SA, AD, DR, NU, LB], [DR], 'patient test', [LB]),
  admissions: r(M.Admission, CARE, [RC], 'patient bed doctor reason'),
  tasks: r(M.Task, ALL, [SA, AD, NU], 'title type bed assignedTo'),
  bills: r(M.Bill, [SA, AD, BL, RC], [BL], 'patient consultation roomCharge'),
  logs: r(M.Log, [SA, AD], [], ''),
};
exports.RES.labs.fields.push('result');

// resource: { currentStatus: { nextStatus: [roles] } }
exports.FLOWS = {
  appointments: { Waiting: { 'In Consultation': [DR] }, 'In Consultation': { Done: [DR] } },
  prescriptions: { Prescribed: { Issued: [PH] }, Issued: { Given: [NU], Missed: [NU] }, Missed: { Given: [NU] } },
  labs: { Ordered: { 'Sample Collected': [LB] }, 'Sample Collected': { Processing: [LB] }, Processing: { 'Report Ready': [LB] } },
  admissions: { Admitted: { 'Discharge Advised': [DR] }, 'Discharge Advised': { Discharged: [RC, AD] } },
  tasks: {
    Pending: { Assigned: [SA, AD, NU] },
    Assigned: { 'In-Progress': ALL, Assigned: [SA, AD] },
    'In-Progress': { 'On Hold': ALL, Completed: ALL },
    'On Hold': { 'In-Progress': ALL, Assigned: [SA, AD] },
    Completed: { Inspected: [SA, AD, NU] },
  },
  bills: { Unpaid: { Paid: [BL] } },
  beds: { Available: { Reserved: [RC] }, Reserved: { Available: [RC] } },
};
exports.CLEARANCE = { nurseOk: NU, pharmacyOk: PH, billingOk: BL };
