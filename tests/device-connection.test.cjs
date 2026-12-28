const test=require('node:test');
const assert=require('node:assert/strict');
const {canSync,browserConnection}=require('../device-connection.js');
test('offline and cellular signals block work sync',()=>{
  assert.equal(canSync({online:false,transport:'wifi'}),false);
  assert.equal(canSync({online:true,transport:'cellular',wifiOnly:true}),false);
  assert.equal(canSync({online:true,transport:'none'}),false);
});
test('Wi-Fi, ethernet and unknown browser online can attempt sync',()=>{
  assert.equal(canSync({online:true,transport:'cellular',wifiOnly:false}),true);
  for(const transport of ['wifi','ethernet','unknown'])assert.equal(canSync({online:true,transport}),true);
});
test('iPad Safari does not claim it can inspect Wi-Fi',()=>{
  assert.deepEqual(browserConnection({onLine:true}),{online:true,wifiOnly:false,transport:'unknown'});
  assert.deepEqual(browserConnection({onLine:false}),{online:false,wifiOnly:false,transport:'unknown'});
});
