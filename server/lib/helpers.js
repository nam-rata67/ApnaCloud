import crypto from 'node:crypto';
export const MB=1024*1024;
export const token=()=>crypto.randomBytes(32).toString('hex');
export const hashToken=t=>crypto.createHash('sha256').update(t).digest('hex');
export function cleanName(input){
 if(typeof input!=='string'||/[\u0000-\u001f\u007f]/.test(input))return null;
 const n=input.normalize('NFC').trim();
 if(!n||n.length>180||n==='.'||n==='..'||/[\\/\u0000-\u001f\u007f]/.test(n))return null;
 return n;
}
export const objectId=v=>typeof v==='string'&&/^[a-f0-9]{24}$/i.test(v);
export const asFolder=v=>v===null||v===''||typeof v==='undefined'?null:objectId(v)?v:undefined;
export function safeNumber(v,min,max,fallback){const n=Number(v);return Number.isInteger(n)&&n>=min&&n<=max?n:fallback}
export function configLimit(value, fallback, low, high){if(value===undefined||value==='')return fallback;const n=Number(value);if(!Number.isSafeInteger(n)||n<low||n>high)throw Error('Invalid numeric configuration');return n}
export function apiError(code,message){const e=Error(message);e.status=code;return e}
export const wrap=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
