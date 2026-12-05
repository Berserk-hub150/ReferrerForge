import {createHandler} from "../src/cloudflare.js";
const handle=createHandler({rules:[{id:"community",domain:"example.com",action:"redirect",destination:"/welcome",path:"/"}]});
export default {fetch(request){return handle(request);}};
