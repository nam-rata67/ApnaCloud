import {Router} from 'express';
import {wrap} from '../lib/helpers.js';
import {publicInfo,publicDownload} from '../controllers/itemController.js';
const r=Router();r.get('/:code',wrap(publicInfo));r.get('/:code/download',wrap(publicDownload));export default r;
