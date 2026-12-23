import { Router } from 'express';
import * as loanController from '../controllers/loanController';
import { requireAdminApi, requireLoginApi } from '../middleware/auth';

const router = Router();

router.get('/', requireLoginApi, loanController.listLoans);
router.post('/', requireLoginApi, loanController.createLoan);
router.post('/:id/approve', requireAdminApi, loanController.approveLoan);
router.post('/:id/reject', requireAdminApi, loanController.rejectLoan);
router.post('/:id/return', requireAdminApi, loanController.returnLoan);

export default router;
