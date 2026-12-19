import {Router} from 'express';
import rateLimit from 'express-rate-limit';
import {register,login,me,logout} from '../controllers/authController.js';
import {auth} from '../middleware/auth.js';
import {wrap} from '../lib/helpers.js';
const r=Router(),limit=rateLimit({windowMs:15*60*1000,limit:25,standardHeaders:true,legacyHeaders:false});
r.post('/register',limit,wrap(register));r.post('/login',limit,wrap(login));r.get('/me',auth,me);r.post('/logout',logout);export default r;
