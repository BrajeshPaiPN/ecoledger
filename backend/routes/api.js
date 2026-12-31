const express = require('express');
const router = express.Router();

const { authenticateToken, authorizeRoles } = require('../middleware/auth');

// Controllers
const authController = require('../controllers/authController');
const userController = require('../controllers/userController');
const departmentController = require('../controllers/departmentController');
const deviceController = require('../controllers/deviceController');
const inspectionController = require('../controllers/inspectionController');
const recommendationController = require('../controllers/recommendationController');
const repairController = require('../controllers/repairController');
const transferController = require('../controllers/transferController');
const donationController = require('../controllers/donationController');
const recyclerController = require('../controllers/recyclerController');
const disposalController = require('../controllers/disposalController');
const certificateController = require('../controllers/certificateController');
const reportController = require('../controllers/reportController');
const dbmsController = require('../controllers/dbmsController');

// -----------------------------------------------------------------------------
// Public / Auth Routes
// -----------------------------------------------------------------------------
router.post('/auth/login', authController.login);
router.get('/auth/me', authenticateToken, authController.getCurrentUser);
router.post('/auth/logout', authenticateToken, authController.logout);

// Public verification, blockchain status & PDF download
router.get('/blockchain/status', certificateController.getBlockchainStatus);
router.get('/certificates/public/:query', certificateController.getPublicCertificateAudit);
router.post('/certificates/verify', certificateController.verifyCertificate);
router.get('/certificates/:id/pdf', certificateController.downloadPdfCertificate);

// -----------------------------------------------------------------------------
// Protected Routes
// -----------------------------------------------------------------------------
router.use(authenticateToken);

// User Management (Admin Only)
router.get('/users', authorizeRoles('ADMIN'), userController.listUsers);
router.post('/users', authorizeRoles('ADMIN'), userController.createUser);
router.put('/users/:id', authorizeRoles('ADMIN'), userController.updateUser);
router.delete('/users/:id', authorizeRoles('ADMIN'), userController.deleteUser);

// Department Management
router.get('/departments', departmentController.listDepartments);
router.post('/departments', authorizeRoles('ADMIN'), departmentController.createDepartment);
router.put('/departments/:id', authorizeRoles('ADMIN'), departmentController.updateDepartment);
router.delete('/departments/:id', authorizeRoles('ADMIN'), departmentController.deleteDepartment);

// Devices
router.get('/devices/types', deviceController.getDeviceTypes);
router.get('/devices', deviceController.listDevices);
router.get('/devices/:id', deviceController.getDeviceById);
router.post('/devices', authorizeRoles('ADMIN', 'TECHNICIAN'), deviceController.registerDevice);

// Inspections
router.post('/inspections', authorizeRoles('ADMIN', 'TECHNICIAN'), inspectionController.submitInspection);
router.get('/inspections/device/:deviceId', inspectionController.getInspectionByDevice);

// Recommendations
router.get('/recommendations', recommendationController.listAllRecommendations);
router.get('/recommendations/device/:deviceId', recommendationController.getRecommendationByDevice);
router.post('/recommendations/simulate', recommendationController.simulateRecommendation);

// Repairs
router.get('/repairs', repairController.listRepairJobs);
router.get('/repairs/:id', repairController.getRepairJobById);
router.post('/repairs', authorizeRoles('ADMIN', 'TECHNICIAN'), repairController.createRepairJob);
router.put('/repairs/:id/status', authorizeRoles('ADMIN', 'TECHNICIAN'), repairController.updateRepairStatus);

// Transfers
router.get('/transfers', transferController.listTransfers);
router.post('/transfers', authorizeRoles('ADMIN', 'TECHNICIAN'), transferController.createTransfer);

// Donations
router.get('/donations', donationController.listDonations);
router.post('/donations', authorizeRoles('ADMIN'), donationController.createDonation);

// Recyclers
router.get('/recyclers', recyclerController.listRecyclers);
router.post('/recyclers', authorizeRoles('ADMIN'), recyclerController.createRecycler);
router.put('/recyclers/:id', authorizeRoles('ADMIN'), recyclerController.updateRecycler);

// Disposals
router.get('/disposals', disposalController.listDisposals);
router.get('/disposals/:id', disposalController.getDisposalById);
router.post('/disposals/prepare', authorizeRoles('ADMIN'), disposalController.prepareDisposal);
router.post('/disposals', authorizeRoles('ADMIN'), disposalController.createDisposalAndAnchor);

// Certificates
router.get('/certificates', certificateController.listCertificates);
router.post('/certificates/:deviceId/revoke', authorizeRoles('ADMIN'), certificateController.revokeCertificate);

// Reports & Analytics
router.get('/reports/summary', reportController.getDashboardSummary);
router.get('/reports/esg', reportController.getEsgComplianceReport);
router.get('/reports/lifecycle', reportController.getFilteredLifecycleReport);

// DBMS Schema & SQL Explorer
router.get('/dbms/overview', dbmsController.getDbmsOverview);
router.post('/dbms/query', dbmsController.runReadOnlyQuery);

module.exports = router;
