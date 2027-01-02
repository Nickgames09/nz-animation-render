// Readback opt-in for the actual main 2D compositing canvas; WebGL unchanged.
(function(){
 const native=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(type,opts){const g=native.call(this,type,type==='2d'?{...(opts||{}),willReadFrequently:true,colorSpace:'srgb'}:opts);if(type==='2d'&&!g)throw Error('2D context absent');return g};
})();
