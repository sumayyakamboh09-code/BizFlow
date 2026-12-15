// BizFlow - Part 1
function getDB(){ try{ return JSON.parse(localStorage.getItem("bizflow_db")||"{}"); }catch(e){ return {}; } }
function saveDB(db){ localStorage.setItem("bizflow_db", JSON.stringify(db)); }
function dbInit(){ let db=getDB(); if(!db.users) db={users:[],businesses:[],products:[],customers:[],suppliers:[],sales:[],purchases:[],moves:[],expenses:[],settings:{}}; saveDB(db); return db; }
function nextId(list){ return list.length?Math.max(...list.map(x=>x.id||0))+1:1; }
function bizId(){ return Number(localStorage.getItem("bizflow_business")||0)||0; }
function currentUser(){ const t=localStorage.getItem("bizflow_token"); if(!t) return null; const db=dbInit(); return db.users.find(u=>"local-"+u.id===t)||null; }
function err(m){ throw new Error(m); }

export async function request(path, options={}){
  const db=dbInit();
  const method=(options.method||"GET").toUpperCase();
  let body={}; try{ body=options.body?JSON.parse(options.body):{}; }catch(e){ body={}; }
  const [rawPath, qs]=path.split("?");
  const q=new URLSearchParams(qs||"");
  const parts=rawPath.split("/").filter(Boolean);
  const me=currentUser();
  const bid=bizId();
  const myProducts=()=>db.products.filter(p=>p.business_id===bid);
  const mySales=()=>db.sales.filter(s=>s.business_id===bid);
  const myPurchases=()=>db.purchases.filter(s=>s.business_id===bid);

  if(rawPath==="/auth/register"){
    if(!body.email||!body.password) err("Email and password are required");
    if(db.users.find(u=>u.email===body.email)) err("This email is already registered");
    const user={id:nextId(db.users),name:body.name||"",email:body.email,password:body.password};
    db.users.push(user); saveDB(db);
    return {token:"local-"+user.id, user:{id:user.id,name:user.name,email:user.email}};
  }
  if(rawPath==="/auth/login"){
    const user=db.users.find(u=>u.email===body.email);
    if(!user||user.password!==body.password) err("Invalid email or password");
    return {token:"local-"+user.id, user:{id:user.id,name:user.name,email:user.email}};
  }
  if(rawPath==="/me"){ if(!me) err("Please login again"); return {id:me.id,name:me.name,email:me.email}; }

  if(rawPath==="/businesses" && method==="GET") return db.businesses.filter(b=>b.user_id===(me?me.id:0));
  if(rawPath==="/businesses" && method==="POST"){
    if(!me) err("Please login again");
    const b={id:nextId(db.businesses),user_id:me.id,name:body.name||"My Business",category:body.category||"general",address:body.address||"",phone:body.phone||"",email:body.email||"",currency:body.currency||"PKR",tax_rate:Number(body.tax_rate||8)};
    db.businesses.push(b); saveDB(db); return b;
  }
  if(parts[0]==="businesses" && parts.length===2 && method==="PUT"){ const b=db.businesses.find(x=>x.id===Number(parts[1])); if(!b) err("Business not found"); Object.assign(b,body); saveDB(db); return b; }
  if(parts[0]==="businesses" && parts.length===2 && method==="DELETE"){
    const id=Number(parts[1]); db.businesses=db.businesses.filter(x=>x.id!==id); db.products=db.products.filter(x=>x.business_id!==id); db.customers=db.customers.filter(x=>x.business_id!==id); db.suppliers=db.suppliers.filter(x=>x.business_id!==id); db.sales=db.sales.filter(x=>x.business_id!==id); db.purchases=db.purchases.filter(x=>x.business_id!==id); db.moves=db.moves.filter(x=>x.business_id!==id); db.expenses=db.expenses.filter(x=>x.business_id!==id); saveDB(db); return {ok:true};
  }

  if(rawPath==="/dashboard"){
    const prods=myProducts(); const sales=mySales();
    const revenue=sales.reduce((a,s)=>a+Number(s.total||0),0);
    const expenses=db.expenses.filter(e=>e.business_id===bid).reduce((a,e)=>a+Number(e.amount||0),0);
    return {revenue,netProfit:revenue-expenses,totalProducts:prods.length,orders:sales.length,totalCustomers:db.customers.filter(c=>c.business_id===bid).length,totalExpenses:expenses,lowStock:prods.filter(p=>Number(p.quantity||0)<=Number(p.low_stock||5)),recentSales:sales.slice(-5).reverse(),sales};
  }

  if(rawPath==="/reports"){
    const sales=mySales(); const exps=db.expenses.filter(e=>e.business_id===bid);
    const revenue=sales.reduce((a,s)=>a+Number(s.total||0),0);
    const totalExpenses=exps.reduce((a,e)=>a+Number(e.amount||0),0);
    const byMonth={}; const byDay={};
    for(const s of sales){ const d=(s.created_at||"").slice(0,7); const day=(s.created_at||"").slice(0,10); byMonth[d]=(byMonth[d]||0)+Number(s.total||0); byDay[day]=(byDay[day]||0)+Number(s.total||0); }
    const monthly=Object.entries(byMonth).map(([date,total])=>({date,total,revenue:total}));
    const daily=Object.entries(byDay).map(([date,total])=>({date,total,revenue:total}));
    return {currency:"PKR",summary:{revenue,totalRevenue:revenue,totalSales:sales.length,totalExpenses,netProfit:revenue-totalExpenses,monthly,daily,byMonth,byDay,periods:monthly},revenue,totalExpenses,netProfit:revenue-totalExpenses,monthly,daily};
  }
  // BizFlow - Part 1
function getDB(){ try{ return JSON.parse(localStorage.getItem("bizflow_db")||"{}"); }catch(e){ return {}; } }
function saveDB(db){ localStorage.setItem("bizflow_db", JSON.stringify(db)); }
function dbInit(){ let db=getDB(); if(!db.users) db={users:[],businesses:[],products:[],customers:[],suppliers:[],sales:[],purchases:[],moves:[],expenses:[],settings:{}}; saveDB(db); return db; }
function nextId(list){ return list.length?Math.max(...list.map(x=>x.id||0))+1:1; }
function bizId(){ return Number(localStorage.getItem("bizflow_business")||0)||0; }
function currentUser(){ const t=localStorage.getItem("bizflow_token"); if(!t) return null; const db=dbInit(); return db.users.find(u=>"local-"+u.id===t)||null; }
function err(m){ throw new Error(m); }

export async function request(path, options={}){
  const db=dbInit();
  const method=(options.method||"GET").toUpperCase();
  let body={}; try{ body=options.body?JSON.parse(options.body):{}; }catch(e){ body={}; }
  const [rawPath, qs]=path.split("?");
  const q=new URLSearchParams(qs||"");
  const parts=rawPath.split("/").filter(Boolean);
  const me=currentUser();
  const bid=bizId();
  const myProducts=()=>db.products.filter(p=>p.business_id===bid);
  const mySales=()=>db.sales.filter(s=>s.business_id===bid);
  const myPurchases=()=>db.purchases.filter(s=>s.business_id===bid);

  if(rawPath==="/auth/register"){
    if(!body.email||!body.password) err("Email and password are required");
    if(db.users.find(u=>u.email===body.email)) err("This email is already registered");
    const user={id:nextId(db.users),name:body.name||"",email:body.email,password:body.password};
    db.users.push(user); saveDB(db);
    return {token:"local-"+user.id, user:{id:user.id,name:user.name,email:user.email}};
  }
  if(rawPath==="/auth/login"){
    const user=db.users.find(u=>u.email===body.email);
    if(!user||user.password!==body.password) err("Invalid email or password");
    return {token:"local-"+user.id, user:{id:user.id,name:user.name,email:user.email}};
  }
  if(rawPath==="/me"){ if(!me) err("Please login again"); return {id:me.id,name:me.name,email:me.email}; }

  if(rawPath==="/businesses" && method==="GET") return db.businesses.filter(b=>b.user_id===(me?me.id:0));
  if(rawPath==="/businesses" && method==="POST"){
    if(!me) err("Please login again");
    const b={id:nextId(db.businesses),user_id:me.id,name:body.name||"My Business",category:body.category||"general",address:body.address||"",phone:body.phone||"",email:body.email||"",currency:body.currency||"PKR",tax_rate:Number(body.tax_rate||8)};
    db.businesses.push(b); saveDB(db); return b;
  }
  if(parts[0]==="businesses" && parts.length===2 && method==="PUT"){ const b=db.businesses.find(x=>x.id===Number(parts[1])); if(!b) err("Business not found"); Object.assign(b,body); saveDB(db); return b; }
  if(parts[0]==="businesses" && parts.length===2 && method==="DELETE"){
    const id=Number(parts[1]); db.businesses=db.businesses.filter(x=>x.id!==id); db.products=db.products.filter(x=>x.business_id!==id); db.customers=db.customers.filter(x=>x.business_id!==id); db.suppliers=db.suppliers.filter(x=>x.business_id!==id); db.sales=db.sales.filter(x=>x.business_id!==id); db.purchases=db.purchases.filter(x=>x.business_id!==id); db.moves=db.moves.filter(x=>x.business_id!==id); db.expenses=db.expenses.filter(x=>x.business_id!==id); saveDB(db); return {ok:true};
  }

  if(rawPath==="/dashboard"){
    const prods=myProducts(); const sales=mySales();
    const revenue=sales.reduce((a,s)=>a+Number(s.total||0),0);
    const expenses=db.expenses.filter(e=>e.business_id===bid).reduce((a,e)=>a+Number(e.amount||0),0);
    return {revenue,netProfit:revenue-expenses,totalProducts:prods.length,orders:sales.length,totalCustomers:db.customers.filter(c=>c.business_id===bid).length,totalExpenses:expenses,lowStock:prods.filter(p=>Number(p.quantity||0)<=Number(p.low_stock||5)),recentSales:sales.slice(-5).reverse(),sales};
  }

  if(rawPath==="/reports"){
    const sales=mySales(); const exps=db.expenses.filter(e=>e.business_id===bid);
    const revenue=sales.reduce((a,s)=>a+Number(s.total||0),0);
    const totalExpenses=exps.reduce((a,e)=>a+Number(e.amount||0),0);
    const byMonth={}; const byDay={};
    for(const s of sales){ const d=(s.created_at||"").slice(0,7); const day=(s.created_at||"").slice(0,10); byMonth[d]=(byMonth[d]||0)+Number(s.total||0); byDay[day]=(byDay[day]||0)+Number(s.total||0); }
    const monthly=Object.entries(byMonth).map(([date,total])=>({date,total,revenue:total}));
    const daily=Object.entries(byDay).map(([date,total])=>({date,total,revenue:total}));
    return {currency:"PKR",summary:{revenue,totalRevenue:revenue,totalSales:sales.length,totalExpenses,netProfit:revenue-totalExpenses,monthly,daily,byMonth,byDay,periods:monthly},revenue,totalExpenses,netProfit:revenue-totalExpenses,monthly,daily};
  }
