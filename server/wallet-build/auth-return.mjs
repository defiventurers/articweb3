// Keep login tickets on the approved application surfaces.
export function isAllowedWalletReturn(value,origin){
 try{
  const u=new URL(value,origin);
  if(u.username||u.password||u.hash)return false;
  if(['arcticplay:','antarcticgaming.co.fonso:'].includes(u.protocol)&&u.hostname==='auth'&&!u.port&&['','/'].includes(u.pathname))return true;
  if(u.origin===origin&&['/arctic-play/app/','/arctic-play/passport-check/'].includes(u.pathname))return true;
  if(u.pathname==='/fonso/')return ['https://antarcticgaming.co','https://www.antarcticgaming.co'].includes(u.origin);
  return ['https://antarcticgaming.co','https://www.antarcticgaming.co','https://arcticdominion.xyz','https://www.arcticdominion.xyz'].includes(u.origin)&&['/','/play/','/early/'].includes(u.pathname);
 }catch{return false;}
}
