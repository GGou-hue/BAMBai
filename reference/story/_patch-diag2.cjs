// Reorder the addGround diagnostic matrix: create -> remove-new -> remove-placeholder -> step (last).
const fs = require('fs');
let s = fs.readFileSync('vendor/vehicle.js', 'utf8');
const orig = `addGround(e){
 try{console.info('[diag] heap '+JSON.stringify(performance.memory?{used:performance.memory.usedJSHeapSize,limit:performance.memory.jsHeapSizeLimit}:{}))}catch(_){}
 try{this.world.step(this.events);console.info('[diag] step OK')}catch(err){console.info('[diag] step FAIL '+err.message)}
 let tc=null;try{tc=this.world.createCollider(E.ColliderDesc.ball(.5));console.info('[diag] create OK handle='+tc.handle)}catch(err){console.info('[diag] create FAIL '+err.message)}
 if(tc){try{this.world.removeCollider(tc,!1);console.info('[diag] remove-new OK')}catch(err){console.info('[diag] remove-new FAIL '+err.message)}}
 if(this.groundCol){try{this.world.removeCollider(this.groundCol,!0);console.info('[diag] remove-ground wake1 OK');this.groundCol=null}catch(err){console.info('[diag] remove-ground wake1 FAIL '+err.message)}}
 if(this.groundCol){try{this.world.removeCollider(this.groundCol,!1)}catch(r){try{this.groundCol.setEnabled(!1)}catch(r){}}this.groundCol=null}`;
const diag = `addGround(e){
 try{console.info('[diag] heap '+JSON.stringify(performance.memory?{used:performance.memory.usedJSHeapSize,limit:performance.memory.jsHeapSizeLimit}:{}))}catch(_){}
 let tc=null;try{tc=this.world.createCollider(E.ColliderDesc.ball(.5));console.info('[diag] create OK handle='+tc.handle)}catch(err){console.info('[diag] create FAIL '+err.message)}
 if(tc){try{this.world.removeCollider(tc,!1);console.info('[diag] remove-new OK')}catch(err){console.info('[diag] remove-new FAIL '+err.message)}}
 if(this.groundCol){try{this.world.removeCollider(this.groundCol,!0);console.info('[diag] remove-ground wake1 OK');this.groundCol=null}catch(err){console.info('[diag] remove-ground wake1 FAIL '+err.message)}}
 if(this.groundCol){try{this.world.removeCollider(this.groundCol,!1);console.info('[diag] remove-ground wake0 OK');this.groundCol=null}catch(err){console.info('[diag] remove-ground wake0 FAIL '+err.message);try{this.groundCol.setEnabled(!1);console.info('[diag] fallback setEnabled OK');this.groundCol=null}catch(err2){console.info('[diag] fallback setEnabled FAIL '+err2.message)}}}
 try{this.world.step(this.events);console.info('[diag] step OK')}catch(err){console.info('[diag] step FAIL '+err.message)}`;
if (!s.includes(orig)) { console.error('current diag block not found'); process.exit(1); }
s = s.replace(orig, diag);
fs.writeFileSync('vendor/vehicle.js', s);
console.log('diag matrix reordered');
