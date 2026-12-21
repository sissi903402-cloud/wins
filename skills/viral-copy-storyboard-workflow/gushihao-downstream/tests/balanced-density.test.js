const test = require('node:test');
const assert = require('node:assert/strict');
const {validateShots} = require('../scripts/validate-shots');
for (const [count, size, dense] of [[34,48,false],[40,54,false],[48,33,true],[66,33,true]]) {
  test('balanced '+count+' shots of '+size, () => {
    const shots = Array.from({length:count}, (_,i)=>({number:i+1,title:'场景'+i,narration:'甲'.repeat(size)}));
    const source = shots.map(x=>x.narration).join('');
    const r = validateShots(source,shots,{reviewDensity:true});
    assert.equal(r.valid,true);
    assert.equal(r.densityReview.reviewHighCount,dense);
    assert.equal(r.concatenated,source);
  });
}
test('review adjacent shots without merging',()=>{
  const shots = Array.from({length:10},(_,i)=>({number:i+1,title:'镜'+i,narration:'甲'.repeat(i<2?20:50)}));
  const r=validateShots(shots.map(x=>x.narration).join(''),shots,{reviewDensity:true,narrativeUnitDecisions:[{primarySubject:'衣服'},{primarySubject:'衣服'}]});
  assert.deepEqual(r.densityReview.adjacent,[{shots:[1,2],shortPair:true,sameSubject:true}]);
  assert.equal(r.shotCount,10);
});
