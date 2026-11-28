import express from 'express';
import {
  getVehicles,
  createVehicle,
  getVehicleShipments
} from '../controllers/vehicleController.js';

const router = express.Router();

router.route('/')
  .get(getVehicles)
  .post(createVehicle);

// 2 TA BOG'LANGAN MODEL: Transport vositasiga biriktirilgan barcha yuklar
router.get('/:id/shipments', getVehicleShipments);

export default router;
