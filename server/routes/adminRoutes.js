import {Router} from 'express';
import {wrap} from '../lib/helpers.js';
import {auth,admin} from '../middleware/auth.js';
import {dashboard,change} from '../controllers/adminController.js';
const r=Router();r.use(auth,admin);r.get('/',wrap(dashboard));r.patch('/:id',wrap(change));export default r;
