import express from 'express';
import {
  getVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle,
  getVehicleShipments
} from '../controllers/vehicleController.js';

const router = express.Router();

router.route('/')
  .get(getVehicles)
  .post(createVehicle);

router.route('/:id')
  .put(updateVehicle)
  .delete(deleteVehicle);

// 2 TA BOG'LANGAN MODEL: Transport vositasiga biriktirilgan barcha yuklar
router.get('/:id/shipments', getVehicleShipments);

export default router;
