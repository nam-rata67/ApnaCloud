import 'dotenv/config';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {configLimit,MB} from './helpers.js';
const here=path.dirname(fileURLToPath(import.meta.url));
export const config={
 root:path.resolve(here,'..',process.env.STORAGE_DIR||'storage'),
 mongo:process.env.MONGODB_URI||'mongodb://127.0.0.1:27017/apnacloud',
 port:configLimit(process.env.PORT,5000,1024,65535),
 host:process.env.HOST||'127.0.0.1',
 origins:(process.env.APP_ORIGINS||'').split(',').map(x=>x.trim()).filter(Boolean),
 secret:process.env.JWT_SECRET||'',
 invite:process.env.PILOT_INVITE_CODE||'',
 quotaBytes:configLimit(process.env.USER_QUOTA_MB,15360,1,102400)*MB,
 maxFileBytes:configLimit(process.env.MAX_FILE_MB,100,1,500)*MB,
 maxUsers:configLimit(process.env.MAX_USERS,10,1,1000),
 diskReserve:configLimit(process.env.MIN_FREE_DISK_MB,1024,100,1024000)*MB,
 production:process.env.NODE_ENV==='production'
};
export function checkConfig(){if(config.secret.length<32||config.invite.length<16||!config.origins.length)throw Error('Run npm run setup first; check server/.env');if(config.root===path.resolve(here,'../../client')||config.root.startsWith(path.resolve(here,'../../client')+path.sep))throw Error('Storage must be outside the client directory.');}
