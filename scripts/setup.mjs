import {existsSync,writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
const path=new URL('../server/.env',import.meta.url);
if(existsSync(path)){console.log('server/.env already exists. Nothing overwritten.');process.exit()}
const secret=randomBytes(48).toString('hex');
const invite=randomBytes(12).toString('hex');
writeFileSync(path,`MONGODB_URI=mongodb://127.0.0.1:27017/apnacloud
PORT=5000
HOST=127.0.0.1
APP_ORIGINS=http://127.0.0.1:5000,http://localhost:5000,http://127.0.0.1:5173,http://localhost:5173
JWT_SECRET=${secret}
PILOT_INVITE_CODE=${invite}
USER_QUOTA_MB=15360
MAX_FILE_MB=100
MAX_USERS=10
MIN_FREE_DISK_MB=1024
STORAGE_DIR=./storage
NODE_ENV=development
`,{flag:'wx',mode:0o600});
console.log('Created server/.env with a random secret and pilot invite.');
console.log('Invite code for your first test accounts: '+invite);
