// Routing only; provider identity, wallet, account, ticket and PKCE authority are unchanged.
const FONSO_PLATFORM='android-fonso';
const FONSO_SCHEME='antarcticgaming.co.fonso';
function authPlatform(value){return ['android',FONSO_PLATFORM,'website'].includes(value)?value:'web';}
function androidAuthReturn(platform,ticket){
 if(platform==='android')return 'arcticplay://auth?ticket='+ticket;
 if(platform===FONSO_PLATFORM)return FONSO_SCHEME+'://auth?ticket='+ticket;
 return null;
}
module.exports={FONSO_PLATFORM,authPlatform,androidAuthReturn};
