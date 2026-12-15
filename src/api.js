// ---- PATCH 2: Reports / Cancel / Business update ----
  if(rawPath==="/reports" && method==="GET"){
    const sales=mySales(); const exps=db.expenses.filter(e=>e.business_id===bid);
    const revenue=sales.reduce((a,s)=>a+Number(s.total||0),0);
    const totalExpenses=exps.reduce((a,e)=>a+Number(e.amount||0),0);
    const byMonth={}; const byDay={};
    for(const s of sales){ const d=(s.created_at||"").slice(0,7); const day=(s.created_at||"").slice(0,10); byMonth[d]=(byMonth[d]||0)+Number(s.total||0); byDay[day]=(byDay[day]||0)+Number(s.total||0); }
    const monthly=Object.entries(byMonth).map(([date,total])=>({date,total,revenue:total}));
    const daily=Object.entries(byDay).map(([date,total])=>({date,total,revenue:total}));
    return {currency:"PKR",summary:{revenue,totalRevenue:revenue,total_revenue:revenue,totalSales:sales.length,total_sales:sales.length,salesCount:sales.length,totalExpenses,total_expenses:totalExpenses,netProfit:revenue-totalExpenses,net_profit:revenue-totalExpenses,profit:revenue-totalExpenses,monthly,daily,byMonth,byDay,by_month:monthly,by_day:daily,periods:monthly},revenue,totalRevenue:revenue,totalExpenses,netProfit:revenue-totalExpenses,monthly,daily};
  }
  if(parts[0]==="sales" && parts[2]==="cancel" && method==="POST"){
    const sale=db.sales.find(x=>x.id===Number(parts[1])); if(!sale) err("Sale not found");
    if(sale.status!=="cancelled"){
      for(const it of (sale.items||[])){ const p=db.products.find(x=>x.id===Number(it.product_id)); if(p){ const prev=Number(p.quantity||0); p.quantity=prev+Number(it.quantity||0); } }
      sale.status="cancelled";
    }
    saveDB(db); return sale;
  }
  if(parts[0]==="businesses" && parts.length===2 && method==="PUT"){
    const b=db.businesses.find(x=>x.id===Number(parts[1])); if(!b) err("Business not found");
    Object.assign(b,body); saveDB(db); return b;
  }
  if(parts[0]==="businesses" && parts.length===2 && method==="DELETE"){
    const id=Number(parts[1]);
    db.businesses=db.businesses.filter(x=>x.id!==id);
    db.products=db.products.filter(x=>x.business_id!==id);
    db.customers=db.customers.filter(x=>x.business_id!==id);
    db.suppliers=db.suppliers.filter(x=>x.business_id!==id);
    db.sales=db.sales.filter(x=>x.business_id!==id);
    db.purchases=db.purchases.filter(x=>x.business_id!==id);
    db.moves=db.moves.filter(x=>x.business_id!==id);
    db.expenses=db.expenses.filter(x=>x.business_id!==id);
    saveDB(db); return {ok:true};
  }
  // ---- PATCH 2 END ----
