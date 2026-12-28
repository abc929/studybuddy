/* Allows Home Screen installation and caches the public shell for a network
 * interruption. No alarm or background-sync promise is made by the web app. */
(function(){
  if(!('serviceWorker' in navigator)||!window.isSecureContext)return;
  window.addEventListener('load',()=>{
    navigator.serviceWorker.register('./service-worker.js',{scope:'./'})
      .catch(error=>console.warn('Cloudberry offline shell unavailable:',error));
  });
})();
