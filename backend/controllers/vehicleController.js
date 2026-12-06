const aiService = require('../services/aiService');

exports.compareVehicles = async (req, res, next) => {
  try {
    const { vehicle1, vehicle2 } = req.body;
    if (!vehicle1 || !vehicle2 || !vehicle1.trim() || !vehicle2.trim()) {
      return res.status(400).json({ message: 'Please specify two Hyundai vehicles or variants to compare.' });
    }

    const result = await aiService.compareVehicles({
      vehicle1: vehicle1.trim(),
      vehicle2: vehicle2.trim(),
      owner_id: req.user._id.toString(),
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
};

exports.recommendVehicle = async (req, res, next) => {
  try {
    const {
      budget = '',
      dailyUsage = '',
      familySize = '',
      fuelPreference = '',
      comfortPriorities = '',
      safetyPriorities = '',
      performanceExpectations = '',
      additionalNotes = '',
    } = req.body;

    const result = await aiService.recommendVehicle({
      owner_id: req.user._id.toString(),
      budget,
      dailyUsage,
      familySize,
      fuelPreference,
      comfortPriorities,
      safetyPriorities,
      performanceExpectations,
      additionalNotes,
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
};
