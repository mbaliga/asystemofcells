// Between the page and Orrery's own code: a view can be asked for, and on a phone only two sample notes hang under the ring so that it has room.
window.onset=function(o){if(o.view&&window.T&&T.setView)T.setView(o.view)};
if(innerWidth<760){var seed;Object.defineProperty(window,'TRACKER_SEED',{configurable:true,get:function(){return seed},set:function(v){if(v&&v.notes)v.notes=v.notes.slice(0,2);seed=v}});}
