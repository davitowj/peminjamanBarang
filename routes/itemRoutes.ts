import { Router } from 'express';
import * as itemController from '../controllers/itemController';
import { requireAdminApi } from '../middleware/auth';

const router = Router();

router.get('/', itemController.listItems);
router.post('/', requireAdminApi, itemController.createItem);
router.put('/:id', requireAdminApi, itemController.updateItem);
router.delete('/:id', requireAdminApi, itemController.deleteItem);

export default router;
