import { Router } from 'express';
import { submitController } from '../controllers/submit.controller';

const router = Router();

router.post('/submit', submitController);

export default router;
