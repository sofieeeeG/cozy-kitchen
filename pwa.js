"use strict";
// Browsers expose the install prompt only when installation is available.
let deferredInstallPrompt=null;
const installButton=document.getElementById("pwa-install");
function isStandaloneApp(){
  return window.matchMedia("(display-mode: standalone)").matches||window.navigator.standalone===true;
}
window.addEventListener("beforeinstallprompt",event=>{
  event.preventDefault();
  deferredInstallPrompt=event;
  if(installButton&&!isStandaloneApp())installButton.hidden=false;
});
installButton?.addEventListener("click",async()=>{
  if(!deferredInstallPrompt)return;
  const prompt=deferredInstallPrompt;
  deferredInstallPrompt=null;
  installButton.hidden=true;
  try{await prompt.prompt();await prompt.userChoice;}catch{/* Manual browser instructions remain visible. */}
});
window.addEventListener("appinstalled",()=>{
  deferredInstallPrompt=null;
  if(installButton)installButton.hidden=true;
});
