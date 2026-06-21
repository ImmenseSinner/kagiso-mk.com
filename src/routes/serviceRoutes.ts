import { Router } from 'express';
import { listServices, getService, listCategories } from '../controllers/serviceController';

const router = Router();

router.get('/', listServices);
router.get('/categories', listCategories);
router.get('/:idOrSlug', getService);

export default router;