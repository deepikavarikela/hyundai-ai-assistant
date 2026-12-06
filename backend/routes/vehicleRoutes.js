const express = require('express');
const vehicleController = require('../controllers/vehicleController');
const authenticate = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.post('/compare', vehicleController.compareVehicles);
router.post('/recommend', vehicleController.recommendVehicle);

module.exports = router;
