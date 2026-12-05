// Install express separately. Run from repository root with Node 20+.
import express from "express";
import {middleware} from "../src/express.js";
const app=express();
app.use(middleware({rules:[{id:"welcome",domain:"example.com",action:"redirect",destination:"/welcome",path:"/"}]},{publicOrigin:"http://localhost:3000"}));
app.get("/",(req,res)=>res.send("Homepage"));
app.get("/welcome",(req,res)=>res.send("Welcome!"));
app.listen(3000,"127.0.0.1");
