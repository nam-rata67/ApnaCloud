import fs from 'node:fs/promises';
import path from 'node:path';
import {config} from './config.js';
import {apiError} from './helpers.js';
export const blobPath=key=>{if(typeof key!=='string'||!(/^[a-f0-9]{64}$/.test(key)))throw apiError(500,'Invalid file record.');return path.join(config.root,key)};
export async function prepareStorage(){await fs.mkdir(config.root,{recursive:true});}
export async function freeBytes(){const s=await fs.statfs(config.root);return Number(s.bavail)*Number(s.bsize)}
export async function ensureDisk(){if(await freeBytes()<config.diskReserve+config.maxFileBytes)throw apiError(507,'Host storage is too low. Contact the administrator.')}
export async function removeBlob(key){try{await fs.unlink(blobPath(key))}catch(e){if(e.code!=='ENOENT')throw e}}
