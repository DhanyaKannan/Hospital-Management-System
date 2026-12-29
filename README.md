# Hospital Management System (MERN)

## Run (Node.js 20+ required)
1. MongoDB Atlas: free cluster, database user, Network Access-ல் உங்கள் IP add செய்யவும்.
2. Terminal 1: `cd backend` > `npm install` > `.env.example`-ஐ `.env` என copy செய்து Atlas URI போடவும் > `npm run seed` > `npm start`
3. Terminal 2: `cd frontend` > `npm install` > `npm run dev` > http://localhost:3000
4. Login: super@hms.com / Super@123

## Demo order (role மாற்ற Log out அல்லது புதிய tab)
1. SuperAdmin: ஒவ்வொரு role-க்கும் Staff, பிறகு Ward, Bed, Medicine
2. Receptionist: Patient, Appointment
3. Nurse: Vitals
4. Doctor: In Consultation, Prescription, Lab order
5. Receptionist: Admission (bed red ஆகும்)
6. Pharmacist: Issued; Nurse: Given; LabTech: steps, Enter result
7. Doctor: Discharge Advised
8. Nurse, Pharmacist: Give clearance
9. Billing: Bill, Paid, Give clearance
10. Receptionist: Discharged (Cleaning task தானாக உருவாகும்)
11. Admin: task-ஐ Housekeeping-க்கு Assign
12. Housekeeping: In-Progress, Completed
13. Admin: Inspected (bed green ஆகும்)

## Code எங்கே
- backend/models: database collections
- backend/routes/rules.js: role permissions, status flow (இதை முதலில் படிக்கவும்)
- backend/routes/api.js: login, add/edit, status change, allergy, stock, bill, discharge
- backend/middleware/auth.js: JWT check
- frontend/src/pages.js: ஒவ்வொரு page-ன் fields, columns
- frontend/src/Resource.jsx: எல்லா pages-க்கும் பொதுவான form + table

## சார் கேட்கலாம்
- **ஏன் JWT?** Login ஆன user யார் என்று ஒவ்வொரு request-லும் தெரிய.
- **ஏன் bcrypt?** Password-ஐ அப்படியே database-ல் வைக்காமல் hash செய்ய.
- **ஏன் Socket.IO?** ஒருவர் status மாற்றினால் மற்றவர்களுக்கு refresh இல்லாமல் தெரிய.
- **ஏன் role check backend-ல்?** Button-ஐ மறைப்பது மட்டும் security இல்லை.
- **Double bed booking எப்படி தடுக்கிறீர்கள்?** findOneAndUpdate free bed-ஐ மட்டும் ஒரே step-ல் Occupied ஆக்கும்.
- **ஏன் Admin, SuperAdmin தனி?** SuperAdmin setup மற்றும் accounts; Admin தினசரி operations.

## Simplified
Departments, rooms: ward, bed-ல் text fields. Profile page, தனி Reports page இல்லை (Dashboard counts, Activity log உள்ளது). Lab test charge: ₹300 fixed.
