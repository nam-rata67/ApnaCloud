import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cleanName,objectId,asFolder,safeNumber,configLimit,token,hashToken} from '../server/lib/helpers.js';
test('filenames reject traversal, separators, control codes and empty values',()=>{
 for(const name of ['../hello','a/b','a\\b','..','.',' ','x\x00','a\n'])assert.equal(cleanName(name),null);
 assert.equal(cleanName('  College notes.pdf  '),'College notes.pdf');
 assert.equal(cleanName('मराठी.txt'),'मराठी.txt');
});
test('folder identifiers are constrained',()=>{assert.equal(asFolder(''),null);assert.equal(asFolder('bad'),undefined);assert(objectId('a'.repeat(24)));assert.equal(asFolder('a'.repeat(24)),'a'.repeat(24))});
test('share secrets are random and hashes deterministic',()=>{const a=token(),b=token();assert.match(a,/^[a-f0-9]{64}$/);assert.notEqual(a,b);assert.equal(hashToken(a),hashToken(a));assert.notEqual(a,hashToken(a))});
test('configuration validation bounds numbers',()=>{assert.equal(configLimit(undefined,10,1,30),10);assert.throws(()=>configLimit('100',10,1,30));assert.equal(safeNumber('24',1,168,12),24);assert.equal(safeNumber('-2',1,168,12),12)});
