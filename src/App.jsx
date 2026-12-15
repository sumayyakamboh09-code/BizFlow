import React, { useEffect, useRef, useState } from "react";
import { request } from "./api";

const categories = [
  { value:"computer", label:"Computer Store", icon:"PC" },
  { value:"clothing", label:"Clothing Store", icon:"C" },
  { value:"restaurant", label:"Restaurant", icon:"R" },
  { value:"grocery", label:"Grocery Store", icon:"G" },
  { value:"electronics", label:"Electronics Store", icon:"E" },
  { value:"cosmetics", label:"Cosmetics Store", icon:"B" },
  { value:"other", label:"Other Business", icon:"O" }
];

function Icon({name}) {
  const symbols={grid:"▦",bag:"▣",box:"◇",cart:"⊞",users:"♙",truck:"⇄",wallet:"◫",chart:"↗",settings:"⚙",store:"⌂",logout:"↪"};
  return <span className="icon" aria-hidden="true">{symbols[name]||"•"}</span>;
}

function PublicStore(){
  const slug=window.location.pathname.replace(/^\/store\/?/,"");
  const [store,setStore]=useState(null),[error,setError]=useState(""),[loading,setLoading]=useState(true),[category,setCategory]=useState("");
  useEffect(()=>{
    const controller=new AbortController();
    fetch(`/api/store/${encodeURIComponent(slug)}`,{signal:controller.signal})
      .then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||"Store not found.");setStore(d)})
      .catch(e=>{if(e.name!=="AbortError")setError(e.message)})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false)});
    return ()=>controller.abort();
  },[slug]);
  if(loading)return <main className="public-store"><div className="loading-inline">Loading store...</div></main>;
  if(error)return <main className="public-store"><div className="store-message"><div className="alert error">{error}</div><a href="/">Return to BizFlow</a></div></main>;
  const categories=[...new Set(store.products.map(p=>p.category).filter(Boolean))];
  const products=store.products.filter(p=>!category||p.category===category);
  return <main className="public-store"><header><div className="brand"><div className="brand-mark">{store.name[0]}</div><div><b>{store.name}</b><span>{store.category}</span></div></div></header><section className="store-banner"><span className="eyebrow">WELCOME TO</span><h1>{store.name}</h1><p>{store.description||"Discover our latest products."}</p></section><section className="store-catalog"><div className="store-catalog-heading"><div><h2>Our products</h2><p>{store.products.length} products available</p></div>{categories.length>0&&<label>Category<select value={category} onChange={e=>setCategory(e.target.value)}><option value="">All categories</option>{categories.map(c=><option key={c} value={c}>{c}</option>)}</select></label>}</div>{products.length?<div className="public-products">{products.map(p=><article key={p.id}>{p.image?<img className="public-product-image" src={p.image} alt={p.name} loading="lazy"/>:<div className="public-product-image" aria-label={`${p.name} image unavailable`}>{p.name[0]}</div>}<h3>{p.name}</h3><p>{p.category||"Product"}</p>{p.description&&<p>{p.description}</p>}<strong>{store.currency||"PKR"} {Number(p.selling_price).toLocaleString()}</strong><span className="stock-ok">In stock · {p.quantity}</span></article>)}</div>:<div className="empty">{category?"No available products in this category.":"No published products are currently available."}</div>}</section></main>;
}

function Auth({onAuth}) {
  const [mode,setMode]=useState("login");
  const [form,setForm]=useState({name:"",email:"",password:""});
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  async function submit(e){
    e.preventDefault();setBusy(true);setError("");
    try{
      const data=await request(`/auth/${mode}`,{method:"POST",body:JSON.stringify(form)});
      localStorage.setItem("bizflow_token",data.token);onAuth(data.user);
    }catch(err){setError(err.message)}finally{setBusy(false)}
  }

  return <main className="auth-page">
    <section className="auth-brand"><div className="brand-mark">B</div><div><b>BizFlow</b><span>Business OS</span></div></section>
    <section className="auth-card">
      <div className="auth-heading"><span className="eyebrow">WELCOME TO BIZFLOW</span><h1>{mode==="login"?"Welcome back":"Create your account"}</h1><p>{mode==="login"?"Sign in to manage your businesses.":"Start managing your business in minutes."}</p></div>
      <form onSubmit={submit}>
        {mode==="register"&&<label>Full name<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Enter your name" required /></label>}
        <label>Email address<input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="name@company.com" required /></label>
        <label>Password<input type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="Minimum 6 characters" required /></label>
        {error&&<div className="alert error">{error}</div>}
        <button className="primary wide" disabled={busy}>{busy?"Please wait...":mode==="login"?"Sign in":"Create account"}</button>
      </form>
      <button className="link" onClick={()=>setMode(mode==="login"?"register":"login")}>{mode==="login"?"New to BizFlow? Create an account":"Already have an account? Sign in"}</button>
    </section>
  </main>;
}

function Modal({title,children,onClose}){return <div className="modal-backdrop" onMouseDown={onClose}><section className="modal" onMouseDown={e=>e.stopPropagation()}><header><h2>{title}</h2><button className="icon-button" onClick={onClose}>×</button></header>{children}</section></div>}

function MainApp(){
  const [user,setUser]=useState(null);const [loading,setLoading]=useState(true);
  const [businesses,setBusinesses]=useState([]);const [business,setBusiness]=useState(null);
  const [page,setPage]=useState("Dashboard");const [theme,setTheme]=useState("light");
  useEffect(()=>{document.documentElement.dataset.theme=theme},[theme]);
  useEffect(()=>{
    if(!localStorage.getItem("bizflow_token")){setLoading(false);return}
    Promise.all([request("/me"),request("/businesses")]).then(([u,bs])=>{
      setUser(u);setBusinesses(bs);
      const saved=Number(localStorage.getItem("bizflow_business"));
      setBusiness(bs.find(b=>b.id===saved)||bs[0]||null);
      if(bs.length)localStorage.setItem("bizflow_business",String((bs.find(b=>b.id===saved)||bs[0]).id));
    }).catch(()=>{localStorage.removeItem("bizflow_token")}).finally(()=>setLoading(false));
  },[]);
  function selectBusiness(b){setBusiness(b);localStorage.setItem("bizflow_business",String(b.id));setPage("Dashboard")}
  function logout(){localStorage.clear();setUser(null);setBusiness(null)}
  async function refreshBusinesses(){const bs=await request("/businesses");setBusinesses(bs);return bs}
  if(loading)return <div className="loading-screen"><div className="brand-mark">B</div></div>;
  if(!user)return <Auth onAuth={async u=>{setUser(u);const bs=await request("/businesses");setBusinesses(bs)}} />;
  if(!business)return <Setup businesses={businesses} onCreated={async b=>{await refreshBusinesses();selectBusiness(b)}} onLogout={logout}/>;
  const nav=[
    ["Dashboard","grid"],["Point of Sale","cart"],["Products","box"],["Inventory","bag"],
    ["Customers","users"],["Suppliers","truck"],["Expenses","wallet"],["Reports","chart"],["Storefront","store"],["Settings","settings"]
  ];
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">B</div><div><b>BizFlow</b><span>Business OS</span></div></div>
      <nav>{nav.map(([label,icon])=><button key={label} className={page===label?"active":""} onClick={()=>setPage(label)}><Icon name={icon}/><span>{label}</span></button>)}</nav>
      <button className="sidebar-logout" onClick={logout}><Icon name="logout"/><span>Sign out</span></button>
    </aside>
    <section className="main">
      <header className="topbar">
        <button className="business-switcher" onClick={()=>setPage("Settings")}><span className="business-avatar">{business.name[0]}</span><span><small>Active business</small><b>{business.name}</b></span><span className="chevron">⌄</span></button>
        <div className="top-actions"><button className="theme-button" onClick={()=>setTheme(theme==="light"?"dark":"light")}>{theme==="light"?"☾":"☀"}</button><button className="profile-avatar" title={user.name}>{user.name[0]}</button></div>
      </header>
      <div className="content">
        {page==="Dashboard"&&<Dashboard business={business}/>}
        {page==="Point of Sale"&&<POS business={business}/>}
        {page==="Products"&&<Products business={business}/>}
        {page==="Inventory"&&<Inventory business={business}/>}
        {page==="Customers"&&<Entities business={business} kind="customers" title="Customers"/>}
        {page==="Suppliers"&&<Entities business={business} kind="suppliers" title="Suppliers"/>}
        {page==="Expenses"&&<Expenses/>}
        {page==="Reports"&&<Reports/>}
        {page==="Storefront"&&<Storefront business={business}/>}
        {page==="Settings"&&<Settings user={user} businesses={businesses} business={business} onSelect={selectBusiness} onRefresh={refreshBusinesses}/>}
      </div>
    </section>
  </div>;
}

function Setup({businesses,onCreated,onLogout}) {
  const [form,setForm]=useState({name:"",category:"computer",address:"",phone:"",email:"",currency:"PKR",tax_rate:0});
  async function create(e){e.preventDefault();try{const b=await request("/businesses",{method:"POST",body:JSON.stringify(form)});onCreated(b)}catch(err){alert(err.message)}}
  return <main className="setup-page"><header><div className="brand"><div className="brand-mark">B</div><div><b>BizFlow</b></div></div><button className="link" onClick={onLogout}>Sign out</button></header><section><span className="eyebrow">BUSINESS SETUP</span><h1>Let’s set up your workspace</h1><p>Create a business to unlock its dashboard and management tools.</p><form onSubmit={create} className="setup-grid">
    <label className="span2">Business name<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Example: MK Computers" required /></label>
    <label className="span2">Business category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{categories.map(c=><option value={c.value} key={c.value}>{c.label}</option>)}</select></label>
    <label>Phone<input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} /></label><label>Currency<input value={form.currency} onChange={e=>setForm({...form,currency:e.target.value})} /></label>
    <label className="span2">Address<input value={form.address} onChange={e=>setForm({...form,address:e.target.value})} /></label><button className="primary span2">Create business</button>
  </form></section></main>;
}

function PageHeader({title,subtitle,action}){return <div className="page-header"><div><h1>{title}</h1>{subtitle&&<p>{subtitle}</p>}</div>{action}</div>}
function Dashboard({business}){
  const [d,setD]=useState(null);const [error,setError]=useState("");
  useEffect(()=>{request("/dashboard").then(setD).catch(e=>setError(e.message))},[business.id]);
  if(error)return <div className="alert error">{error}</div>;
  if(!d)return <div className="skeleton-grid">{[1,2,3,4].map(i=><div className="skeleton" key={i}/>)}</div>;
  const cards=[
    ["Revenue",d.revenue,"chart"],["Net profit",d.netProfit,"bag"],["Orders",d.orders,"cart"],["Products",d.totalProducts,"box"],
    ["Customers",d.totalCustomers,"users"],["Expenses",d.totalExpenses,"wallet"],["Low stock",d.lowStock.length,"bag"]
  ];
  return <><PageHeader title="Dashboard" subtitle={`Here’s how ${business.name} is performing.`}/><div className="stats-grid">{cards.map(([label,value,icon])=><article className="stat-card" key={label}><div className="stat-icon"><Icon name={icon}/></div><span>{label}</span><strong>{typeof value==="number"?value.toLocaleString():value}</strong></article>)}</div>
  <div className="dashboard-grid"><section className="panel"><header><div><h2>Sales overview</h2><p>Revenue summary</p></div></header><div className="chart"><div className="chart-bars">{[38,52,46,64,58,76,88].map((h,i)=><div key={i}><span style={{height:`${h}%`}}/><small>{["M","T","W","T","F","S","S"][i]}</small></div>)}</div></div></section>
  <section className="panel"><header><div><h2>Low stock</h2><p>Products that need attention</p></div></header><div className="compact-list">{d.lowStock.length?d.lowStock.map(p=><div key={p.id}><span className="product-dot">{p.name[0]}</span><b>{p.name}</b><em>{p.quantity} left</em></div>):<div className="empty">Stock levels are healthy.</div>}</div></section></div></>;
}

function Products({business}){
  const [rows,setRows]=useState([]);const [open,setOpen]=useState(false);const [error,setError]=useState("");const [notice,setNotice]=useState("");const [busyId,setBusyId]=useState(null);const [showArchived,setShowArchived]=useState(false);const [search,setSearch]=useState("");const [categoryFilter,setCategoryFilter]=useState("");const [editingProduct,setEditingProduct]=useState(null);
  const loadSequence=useRef(0);
  const blank={name:"",sku:"",category:"",brand:"",model:"",purchase_price:"",selling_price:"",quantity:"",low_stock:"5",barcode:"",image:"",description:"",attributes:{},published:false};
  const [form,setForm]=useState(blank);
  async function load(includeArchived=showArchived){
    const requestId=++loadSequence.current;
    try{const result=await request(`/products${includeArchived?"?include_archived=true":""}`);if(requestId===loadSequence.current){setRows(result);setError("")}}
    catch(e){if(requestId===loadSequence.current)setError(e.message)}
  }
  useEffect(()=>{setRows([]);setSearch("");setCategoryFilter("");load()},[business.id,showArchived]);
  function addProduct(){setEditingProduct(null);setForm(blank);setOpen(true);setError("");setNotice("")}
  function editProduct(product){
    let attributes;
    try{attributes=JSON.parse(product.attributes||"{}")}
    catch{setError("Product details could not be opened because its saved attributes are invalid.");return}
    setEditingProduct(product);
    setForm({...blank,...product,purchase_price:String(product.purchase_price??""),selling_price:String(product.selling_price??""),quantity:String(product.quantity??""),low_stock:String(product.low_stock??5),attributes,published:Boolean(product.published)});
    setOpen(true);setError("");setNotice("");
  }
  function closeModal(){setOpen(false);setEditingProduct(null);setForm(blank)}
  async function submit(e){
    e.preventDefault();
    const isEditing=Boolean(editingProduct);
    try{
      await request(isEditing?`/products/${editingProduct.id}`:"/products",{method:isEditing?"PUT":"POST",body:JSON.stringify({...form,purchase_price:Number(form.purchase_price),selling_price:Number(form.selling_price),quantity:Number(form.quantity),low_stock:Number(form.low_stock)})});
      closeModal();setNotice(`Product ${isEditing?"updated":"added"} successfully.`);setError("");await load();
    }catch(e){setError(e.message);setNotice("")}
  }
  async function remove(product){
    if(!confirm(`Delete ${product.name}? Products with transaction history will be archived to preserve records.`))return;
    setBusyId(product.id);setError("");setNotice("");
    try{
      const result=await request(`/products/${product.id}`,{method:"DELETE"});
      setRows(current=>current.filter(row=>row.id!==product.id));
      setNotice(result.archived?`${product.name} was archived because it has transaction history. Use “Show archived” to view or restore it.`:`${product.name} was deleted.`);
      if(result.archived)setShowArchived(false);
      await load(result.archived?false:showArchived);
    }catch(e){setError(e.message)}finally{setBusyId(null)}
  }
  async function restore(product){
    setBusyId(product.id);setError("");setNotice("");
    try{await request(`/products/${product.id}/restore`,{method:"POST"});setNotice(`${product.name} restored successfully.`);await load()}
    catch(e){setError(e.message)}finally{setBusyId(null)}
  }
  const productCategories=[...new Set(rows.map(product=>product.category).filter(Boolean))].sort();
  const visibleRows=rows.filter(product=>(!categoryFilter||product.category===categoryFilter)&&`${product.name} ${product.sku} ${product.category} ${product.brand} ${product.model} ${product.barcode} ${product.purchase_price} ${product.selling_price} ${product.quantity} ${product.archived?"archived":""}`.toLowerCase().includes(search.toLowerCase()));
  return <><PageHeader title="Products" subtitle="Manage your catalog and pricing." action={<button className="primary" onClick={addProduct}>＋ Add product</button>}/>{error&&<div className="alert error" role="alert">{error}</div>}{notice&&<div className="alert success" role="status">{notice}</div>}
  <section className="panel table-panel"><div className="table-tools"><input className="search" placeholder="Search products..." value={search} onChange={e=>setSearch(e.target.value)}/><select aria-label="Filter by category" value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}><option value="">All categories</option>{productCategories.map(category=><option key={category} value={category}>{category}</option>)}</select><label className="checkbox"><input type="checkbox" checked={showArchived} onChange={e=>setShowArchived(e.target.checked)}/> Show archived</label><span>{visibleRows.length} products</span></div>
  <div className="table-wrap"><table><thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Cost</th><th>Price</th><th>Stock</th><th>Status</th><th></th></tr></thead><tbody>{visibleRows.map(p=><tr data-product-row key={p.id} className={p.archived?"archived-row":""}><td><b>{p.name}</b><small>{p.brand||p.model||"—"}</small></td><td>{p.sku||"—"}</td><td>{p.category||"General"}</td><td>{p.purchase_price}</td><td><b>{p.selling_price}</b></td><td><span className={p.quantity<=p.low_stock?"stock-low":"stock-ok"}>{p.quantity}</span></td><td><span className={p.archived?"badge":p.published?"badge green":"badge"}>{p.archived?"Archived":p.published?"Published":"Draft"}</span></td><td><button className="secondary product-action" onClick={()=>editProduct(p)}>Edit</button>{p.archived?<button className="secondary product-action" disabled={busyId===p.id} onClick={()=>restore(p)}>{busyId===p.id?"Working...":"Restore"}</button>:<button className="icon-button" aria-label={`Delete ${p.name}`} disabled={busyId===p.id} onClick={()=>remove(p)}>{busyId===p.id?"…":"×"}</button>}</td></tr>)}</tbody></table>{!visibleRows.length&&<div className="empty">{rows.length?"No products match your search.":"No products yet. Add your first product."}</div>}</div></section>
  {open&&<Modal title={editingProduct?"Edit product":"Add product"} onClose={closeModal}><form onSubmit={submit} className="form-grid">
    <label className="span2">Product name<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required /></label>
    <label>SKU<input value={form.sku} onChange={e=>setForm({...form,sku:e.target.value})}/></label><label>Category<input value={form.category} onChange={e=>setForm({...form,category:e.target.value})}/></label>
    <label>Brand<input value={form.brand} onChange={e=>setForm({...form,brand:e.target.value})}/></label><label>Model<input value={form.model} onChange={e=>setForm({...form,model:e.target.value})}/></label>
    <label>Barcode<input value={form.barcode} onChange={e=>setForm({...form,barcode:e.target.value})}/></label>
    <label>Purchase price<input type="number" min="0" step="any" value={form.purchase_price} onChange={e=>setForm({...form,purchase_price:e.target.value})}/></label><label>Selling price<input type="number" min="0" step="any" value={form.selling_price} onChange={e=>setForm({...form,selling_price:e.target.value})} required/></label>
    {!editingProduct&&<label>Opening stock<input type="number" min="0" value={form.quantity} onChange={e=>setForm({...form,quantity:e.target.value})}/></label>}<label>Low stock alert<input type="number" min="0" value={form.low_stock} onChange={e=>setForm({...form,low_stock:e.target.value})}/></label>
    <label className="span2">Description<textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
    <label className="checkbox span2"><input type="checkbox" checked={form.published} onChange={e=>setForm({...form,published:e.target.checked})}/> Publish to online store</label>
    <div className="form-actions span2"><button type="button" className="secondary" onClick={closeModal}>Cancel</button><button className="primary">{editingProduct?"Save changes":"Save product"}</button></div>
  </form></Modal>}</>;
}

function Inventory({business}){
  const [products,setProducts]=useState([]);const [allProducts,setAllProducts]=useState([]);const [suppliers,setSuppliers]=useState([]);const [purchases,setPurchases]=useState([]);const [moves,setMoves]=useState([]);
  const [filters,setFilters]=useState({search:"",product_id:"",type:"",from:"",to:""});
  const [adjustForm,setAdjustForm]=useState({product_id:"",quantity:"",type:"in",reason:"",note:""});
  const [purchaseForm,setPurchaseForm]=useState({supplier_id:"",product_id:"",quantity:"",unit_cost:"",reference:"",note:""});
  const [returnPurchase,setReturnPurchase]=useState(null);const [returnLines,setReturnLines]=useState([]);const [returnNote,setReturnNote]=useState("");
  const [selectedMove,setSelectedMove]=useState(null);const [purchaseOpen,setPurchaseOpen]=useState(false);const [error,setError]=useState("");const [loadError,setLoadError]=useState("");const [notice,setNotice]=useState("");const [loading,setLoading]=useState(true);const [saving,setSaving]=useState(false);const [adjustmentKey,setAdjustmentKey]=useState(null);const [purchaseKey,setPurchaseKey]=useState(null);const [returnKey,setReturnKey]=useState(null);
  const loadSequence=useRef(0);
  async function load(){
    const requestId=++loadSequence.current;setError("");setLoadError("");
    try{
      const query=new URLSearchParams();
      Object.entries(filters).forEach(([key,value])=>{if(value)query.set(key,value)});
      const [activeResult,allResult,historyResult,supplierResult,purchaseResult]=await Promise.allSettled([
        request("/products"),request("/products?include_archived=true"),
        request(`/inventory${query.toString()?`?${query}`:""}`),request("/suppliers"),request("/purchases")
      ]);
      if(requestId!==loadSequence.current)return;
      if(activeResult.status==="rejected"){
        const message=activeResult.reason instanceof Error?activeResult.reason.message:String(activeResult.reason);
        setLoadError(`Products could not be loaded: ${message}`);
        return;
      }
      setProducts(activeResult.value);
      setAllProducts(allResult.status==="fulfilled"?allResult.value:[]);
      setMoves(historyResult.status==="fulfilled"?historyResult.value:[]);
      setSuppliers(supplierResult.status==="fulfilled"?supplierResult.value:[]);
      setPurchases(purchaseResult.status==="fulfilled"?purchaseResult.value:[]);
      const failures=[
        ["Archived products",allResult],["Stock history",historyResult],
        ["Suppliers",supplierResult],["Purchase history",purchaseResult]
      ].filter(([,result])=>result.status==="rejected")
        .map(([label,result])=>`${label} could not be loaded: ${result.reason instanceof Error?result.reason.message:String(result.reason)}`);
      setError(failures.join(" "));
    }finally{if(requestId===loadSequence.current)setLoading(false)}
  }
  useEffect(()=>{setProducts([]);setAllProducts([]);setMoves([]);setPurchases([]);setLoading(true);load()},[business.id,filters.search,filters.product_id,filters.type,filters.from,filters.to]);
  const selectedProduct=products.find(product=>product.id===Number(adjustForm.product_id));
  const purchaseProduct=products.find(product=>product.id===Number(purchaseForm.product_id));
  const summary=products.reduce((totals,product)=>{
    const quantity=Number(product.quantity),limit=Number(product.low_stock),cost=Number(product.purchase_price);
    totals.total_products++;
    totals.total_units+=quantity;
    totals.low_stock_products+=quantity>0&&quantity<=limit?1:0;
    totals.out_of_stock_products+=quantity===0?1:0;
    totals.inventory_value+=quantity*cost;
    return totals;
  },{total_products:0,total_units:0,low_stock_products:0,out_of_stock_products:0,inventory_value:0});
  async function adjust(e){
    e.preventDefault();if(!selectedProduct)return setError("Select a product before adjusting stock.");
    const quantity=Number(adjustForm.quantity),after=selectedProduct.quantity+(adjustForm.type==="in"?quantity:-quantity);
    if(!Number.isSafeInteger(quantity)||quantity<=0)return setError("Enter a positive whole-number quantity.");
    if(after<0)return setError(`Only ${selectedProduct.quantity} units are available; stock cannot go below zero.`);
    setError("");
    if(!window.confirm(`${adjustForm.type==="in"?"Add":"Remove"} ${quantity} ${selectedProduct.name}? Stock will change from ${selectedProduct.quantity} to ${after}.`))return;
    const key=adjustmentKey||crypto.randomUUID();setAdjustmentKey(key);setSaving(true);setError("");setNotice("");
    try{
      await request("/inventory/adjust",{method:"POST",body:JSON.stringify({...adjustForm,product_id:selectedProduct.id,quantity,idempotency_key:key})});
      setAdjustmentKey(null);setAdjustForm({product_id:"",quantity:"",type:"in",reason:"",note:""});setNotice("Stock adjustment recorded.");await load();
    }catch(e){setError(e.message)}finally{setSaving(false)}
  }
  async function receivePurchase(e){
    e.preventDefault();if(!purchaseProduct)return setError("Select a product for this supplier receipt.");
    const key=purchaseKey||crypto.randomUUID();setPurchaseKey(key);setSaving(true);setError("");setNotice("");
    try{
      const result=await request("/purchases",{method:"POST",body:JSON.stringify({
        supplier_id:Number(purchaseForm.supplier_id),reference:purchaseForm.reference,note:purchaseForm.note,idempotency_key:key,
        items:[{product_id:purchaseProduct.id,quantity:Number(purchaseForm.quantity),unit_cost:Number(purchaseForm.unit_cost)}]
      })});
      setPurchaseKey(null);setPurchaseOpen(false);setPurchaseForm({supplier_id:"",product_id:"",quantity:"",unit_cost:"",reference:"",note:""});
      setNotice(`Purchase ${result.reference} received; inventory updated.`);await load();
    }catch(e){setError(e.message)}finally{setSaving(false)}
  }
  async function openPurchaseReturn(purchase){
    setError("");
    try{
      const details=await request(`/purchases/${purchase.id}`);
      setReturnPurchase(details);setReturnLines(details.items.filter(item=>item.quantity>item.returned_quantity).map(item=>({...item,return_quantity:""})));setReturnNote("");setReturnKey(null);
    }catch(e){setError(e.message)}
  }
  async function submitPurchaseReturn(e){
    e.preventDefault();const items=returnLines.filter(item=>Number(item.return_quantity)>0).map(item=>({purchase_item_id:item.id,quantity:Number(item.return_quantity)}));
    if(!items.length)return setError("Enter a quantity to return for at least one receipt line.");
    const key=returnKey||crypto.randomUUID();setReturnKey(key);setSaving(true);setError("");setNotice("");
    try{
      const result=await request(`/purchases/${returnPurchase.id}/returns`,{method:"POST",body:JSON.stringify({items,note:returnNote,idempotency_key:key})});
      setReturnPurchase(null);setReturnKey(null);setNotice(`Purchase return ${result.reference} recorded.`);await load();
    }catch(e){setError(e.message)}finally{setSaving(false)}
  }
  const typeLabels={opening:"Opening Stock",purchase:"Purchase",sale:"Sale",stock_in:"Stock In · Manual Adjustment",stock_out:"Stock Out · Manual Adjustment",adjustment:"Manual Adjustment",sale_return:"Sale Return",purchase_return:"Purchase Return"};
  const incomingTypes=new Set(["opening","purchase","stock_in","sale_return"]);
  const money=(amount)=>Number(amount||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
  const stockCsv=()=>{
    const lines=[["Product","SKU","Category","Quantity","Low stock limit","Unit cost","Stock value","Status"],...products.map(product=>[
      product.name,product.sku,product.category,product.quantity,product.low_stock,product.purchase_price,
      Number(product.quantity)*Number(product.purchase_price),product.quantity===0?"Out of stock":product.quantity<=product.low_stock?"Low stock":"In stock"
    ])];
    downloadCsv("bizflow-current-stock.csv",lines);
  };
  const historyCsv=()=>downloadCsv("bizflow-stock-history.csv",[
    ["Date and time","Product","SKU","Type","Quantity added","Quantity removed","Previous stock","New stock","Supplier/customer","Reference","Reason","Notes","Status","Recorded by"],
    ...moves.map(move=>[move.created_at,move.product_name,move.sku,typeLabels[move.type]||move.type,
      incomingTypes.has(move.type)?move.quantity:0,incomingTypes.has(move.type)?0:move.quantity,
      move.previous_quantity??"",move.new_quantity??"",move.supplier_name||move.customer_name||"",
      move.reference,move.reason,move.note,move.status,move.user_name])
  ]);
  if(loading)return <><PageHeader title="Inventory" subtitle="Track stock levels and every stock movement."/><div className="loading-inline">Loading inventory...</div></>;
  if(loadError)return <><PageHeader title="Inventory" subtitle="Track stock levels and every stock movement."/><div className="alert error" role="alert">{loadError}<button className="link" onClick={()=>{setLoading(true);load()}}>Retry</button></div></>;
  return <><PageHeader title="Inventory" subtitle="Track stock levels, purchasing and every stock movement." action={<button className="primary" onClick={()=>{setPurchaseOpen(true);setError("");setNotice("")}}>＋ Receive purchase</button>}/>
    {error&&<div className="alert error inventory-error" role="alert">{error}<button className="link" onClick={load}>Retry</button></div>}
    {notice&&<div className="alert success" role="status">{notice}</div>}
    <div className="stats-grid"><article className="stat-card"><div className="stat-icon"><Icon name="box"/></div><span>Total products tracked</span><strong>{summary?.total_products||0}</strong></article>
      <article className="stat-card"><div className="stat-icon"><Icon name="bag"/></div><span>Total available units</span><strong>{Number(summary?.total_units||0).toLocaleString()}</strong></article>
      <article className="stat-card"><div className="stat-icon"><Icon name="chart"/></div><span>Low-stock alerts</span><strong>{summary?.low_stock_products||0}</strong></article>
      <article className="stat-card"><div className="stat-icon"><Icon name="bag"/></div><span>Out of stock</span><strong>{summary?.out_of_stock_products||0}</strong></article>
      <article className="stat-card"><div className="stat-icon"><Icon name="wallet"/></div><span>Inventory purchase value</span><strong>{business.currency||"PKR"} {money(summary?.inventory_value)}</strong></article></div>
    <section className="panel table-panel inventory-table"><header><div><h2>Stock Levels</h2><p>Live product quantities and valuation</p></div><div className="panel-actions"><button className="secondary" onClick={stockCsv}>Export Excel</button><button className="secondary" onClick={()=>window.print()}>Print / Save PDF</button></div></header>
      <div className="table-wrap"><table><thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Available</th><th>Low-stock limit</th><th>Unit cost</th><th>Stock value</th><th>Status</th></tr></thead><tbody>{products.map(product=>{
        const quantity=Number(product.quantity),limit=Number(product.low_stock),status=quantity===0?"Out of stock":quantity<=limit?"Low stock":"In stock";
        return <tr key={product.id}><td><b>{product.name}</b></td><td>{product.sku||"—"}</td><td>{product.category||"General"}</td><td><strong>{quantity}</strong></td><td>{limit}</td><td>{money(product.purchase_price)}</td><td>{money(quantity*Number(product.purchase_price))}</td><td><span className={`stock-status ${quantity===0?"out":quantity<=limit?"low":"in"}`}>{status}</span></td></tr>
      })}</tbody></table>{!products.length&&<div className="empty">No active products in this business. Add products to start tracking inventory.</div>}</div>
    </section>
    <div className="inventory-grid">
      <section className="panel"><header><div><h2>Stock adjustment</h2><p>All changes are recorded in stock history.</p></div></header>
        <form className="form-grid inventory-form" onSubmit={adjust}>
          <label className="span2">Product<select value={adjustForm.product_id} onChange={e=>setAdjustForm({...adjustForm,product_id:e.target.value})} required><option value="">Select product</option>{products.map(product=><option value={product.id} key={product.id}>{product.name} · {product.sku||"No SKU"} · {product.quantity} in stock</option>)}</select></label>
          {selectedProduct&&<div className="stock-current span2"><b>{selectedProduct.name}</b><span>SKU {selectedProduct.sku||"—"} · Current stock {selectedProduct.quantity}</span></div>}
          <label>Quantity<input type="number" min="1" step="1" value={adjustForm.quantity} onChange={e=>setAdjustForm({...adjustForm,quantity:e.target.value})} required/></label>
          <label>Movement<select value={adjustForm.type} onChange={e=>setAdjustForm({...adjustForm,type:e.target.value})}><option value="in">Stock In</option><option value="out">Stock Out</option></select></label>
          <label className="span2">Adjustment reason<input value={adjustForm.reason} onChange={e=>setAdjustForm({...adjustForm,reason:e.target.value})} placeholder="e.g. Physical count correction" required/></label>
          <label className="span2">Notes<textarea value={adjustForm.note} onChange={e=>setAdjustForm({...adjustForm,note:e.target.value})}/></label>
          <p className="muted span2">Recorded at submission: {new Date().toLocaleString()}</p>
          <button className="primary span2" disabled={!products.length||saving}>{saving?"Saving...":"Apply adjustment"}</button>
        </form>
      </section>
      <section className="panel"><header><div><h2>Supplier purchase receipts</h2><p>Received items update stock immediately.</p></div></header>
        <div className="table-wrap"><table><thead><tr><th>Reference</th><th>Supplier</th><th>Date</th><th>Value</th><th>Status</th><th></th></tr></thead><tbody>{purchases.slice(0,8).map(purchase=><tr key={purchase.id}><td><b>{purchase.reference}</b></td><td>{purchase.supplier_name}</td><td>{new Date(purchase.created_at.replace(" ","T")+"Z").toLocaleString()}</td><td>{money(purchase.total)}</td><td>{purchase.status}</td><td>{purchase.status!=="returned"&&<button className="secondary product-action" onClick={()=>openPurchaseReturn(purchase)}>Return</button>}</td></tr>)}</tbody></table>{!purchases.length&&<div className="empty">No supplier receipts yet. Adding a supplier alone does not change stock.</div>}</div>
      </section>
    </div>
    <section className="panel table-panel stock-history"><header><div><h2>Stock history</h2><p>Permanent audit trail of every inventory movement</p></div><div className="panel-actions"><button className="secondary" onClick={historyCsv}>Export Excel</button><button className="secondary" onClick={()=>window.print()}>Print / Save PDF</button></div></header>
      <div className="table-tools history-filters"><input className="search" placeholder="Search product, SKU, reference..." value={filters.search} onChange={e=>setFilters({...filters,search:e.target.value})}/>
        <select aria-label="Filter by product" value={filters.product_id} onChange={e=>setFilters({...filters,product_id:e.target.value})}><option value="">All products</option>{allProducts.map(product=><option key={product.id} value={product.id}>{product.name} · {product.sku||"No SKU"}</option>)}</select>
        <select aria-label="Filter by transaction type" value={filters.type} onChange={e=>setFilters({...filters,type:e.target.value})}><option value="">All transaction types</option>{Object.entries(typeLabels).map(([type,label])=><option key={type} value={type}>{label}</option>)}</select>
        <label>From<input type="date" value={filters.from} onChange={e=>setFilters({...filters,from:e.target.value})}/></label><label>To<input type="date" value={filters.to} onChange={e=>setFilters({...filters,to:e.target.value})}/></label>
      </div>
      <div className="table-wrap"><table><thead><tr><th>Date and time</th><th>Product / SKU</th><th>Type</th><th>Quantity</th><th>Previous</th><th>New</th><th>Supplier / Customer</th><th>Reference</th><th>Recorded by</th><th>Status</th><th></th></tr></thead><tbody>{moves.map(move=>{
        const added=incomingTypes.has(move.type);
        return <tr key={move.id}><td>{new Date(move.created_at.replace(" ","T")+"Z").toLocaleString()}</td><td><b>{move.product_name||"Product"}</b><small>{move.sku||"—"}</small></td><td>{typeLabels[move.type]||move.type}</td><td>{added?`+${move.quantity}`:`-${move.quantity}`}</td><td>{move.previous_quantity??"—"}</td><td>{move.new_quantity??"—"}</td><td>{move.supplier_name||move.customer_name||"—"}</td><td>{move.reference||"—"}</td><td>{move.user_name||"—"}</td><td>{move.status||"completed"}</td><td><button className="secondary product-action" onClick={()=>setSelectedMove(move)}>Details</button></td></tr>
      })}</tbody></table>{!moves.length&&<div className="empty">No stock movements match these filters.</div>}</div>
    </section>
    {purchaseOpen&&<Modal title="Receive supplier purchase" onClose={()=>setPurchaseOpen(false)}><form className="form-grid" onSubmit={receivePurchase}>
      <label className="span2">Supplier<select value={purchaseForm.supplier_id} onChange={e=>setPurchaseForm({...purchaseForm,supplier_id:e.target.value})} required><option value="">Select supplier</option>{suppliers.map(supplier=><option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}</select></label>
      {!suppliers.length&&<div className="alert span2">Add a supplier in Suppliers before receiving a purchase.</div>}
      <label className="span2">Product<select value={purchaseForm.product_id} onChange={e=>setPurchaseForm({...purchaseForm,product_id:e.target.value})} required><option value="">Select product</option>{products.map(product=><option key={product.id} value={product.id}>{product.name} · {product.sku||"No SKU"} · {product.quantity} in stock</option>)}</select></label>
      <label>Quantity received<input type="number" min="1" step="1" value={purchaseForm.quantity} onChange={e=>setPurchaseForm({...purchaseForm,quantity:e.target.value})} required/></label>
      <label>Unit purchase cost<input type="number" min="0" step="0.01" value={purchaseForm.unit_cost} onChange={e=>setPurchaseForm({...purchaseForm,unit_cost:e.target.value})} required/></label>
      <label className="span2">Reference<input value={purchaseForm.reference} onChange={e=>setPurchaseForm({...purchaseForm,reference:e.target.value})} placeholder="Optional; generated if blank"/></label>
      <label className="span2">Notes<textarea value={purchaseForm.note} onChange={e=>setPurchaseForm({...purchaseForm,note:e.target.value})}/></label>
      {purchaseProduct&&<p className="muted span2">Current stock: {purchaseProduct.quantity}; updated unit cost will be weighted average.</p>}
      <div className="form-actions span2"><button type="button" className="secondary" onClick={()=>setPurchaseOpen(false)}>Cancel</button><button className="primary" disabled={!suppliers.length||saving}>{saving?"Receiving...":"Confirm receipt"}</button></div>
    </form></Modal>}
    {returnPurchase&&<Modal title={`Return purchase ${returnPurchase.reference}`} onClose={()=>setReturnPurchase(null)}><form className="form-grid" onSubmit={submitPurchaseReturn}>
      {returnLines.map((item,index)=><label className="span2" key={item.id}>{item.product_name} · {item.sku||"No SKU"} · remaining {item.quantity-item.returned_quantity}<input type="number" min="0" max={item.quantity-item.returned_quantity} step="1" value={item.return_quantity} onChange={e=>setReturnLines(lines=>lines.map((line,lineIndex)=>lineIndex===index?{...line,return_quantity:e.target.value}:line))} /></label>)}
      <label className="span2">Return notes<textarea value={returnNote} onChange={e=>setReturnNote(e.target.value)}/></label>
      <div className="form-actions span2"><button type="button" className="secondary" onClick={()=>setReturnPurchase(null)}>Cancel</button><button className="primary" disabled={saving}>Confirm purchase return</button></div>
    </form></Modal>}
    {selectedMove&&<Modal title={`Stock movement · ${selectedMove.reference||selectedMove.id}`} onClose={()=>setSelectedMove(null)}><dl className="movement-details">
      <dt>Date and time</dt><dd>{new Date(selectedMove.created_at.replace(" ","T")+"Z").toLocaleString()}</dd><dt>Product</dt><dd>{selectedMove.product_name} · {selectedMove.sku||"No SKU"}</dd>
      <dt>Type and quantity</dt><dd>{typeLabels[selectedMove.type]||selectedMove.type} · {selectedMove.quantity}</dd><dt>Previous / new stock</dt><dd>{selectedMove.previous_quantity??"—"} → {selectedMove.new_quantity??"—"}</dd>
      <dt>Unit cost</dt><dd>{money(selectedMove.unit_cost)}</dd><dt>Supplier / customer</dt><dd>{selectedMove.supplier_name||selectedMove.customer_name||"—"}</dd>
      <dt>Reference and status</dt><dd>{selectedMove.reference||"—"} · {selectedMove.status}</dd><dt>Recorded by</dt><dd>{selectedMove.user_name||"—"}</dd>
      <dt>Reason and notes</dt><dd>{selectedMove.reason||"—"} · {selectedMove.note||"—"}</dd>
    </dl></Modal>}
  </>;
}

function downloadCsv(filename,rows){
  const quote=value=>`"${String(value??"").replace(/"/g,'""')}"`;
  const csv="\uFEFF"+rows.map(row=>row.map(quote).join(",")).join("\r\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
  const link=document.createElement("a");link.href=url;link.download=filename;document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(url);
}

function Entities({business,kind,title}){
  const [rows,setRows]=useState([]);const [open,setOpen]=useState(false);const [form,setForm]=useState({name:"",phone:"",address:""});const [error,setError]=useState("");const [notice,setNotice]=useState("");const loadSequence=useRef(0);
  async function load(){
    const requestId=++loadSequence.current;
    try{const result=await request(`/${kind}`);if(requestId===loadSequence.current){setRows(result);setError("")}}
    catch(e){if(requestId===loadSequence.current)setError(e.message)}
  }
  useEffect(()=>{setRows([]);load()},[business.id]);
  async function submit(e){e.preventDefault();try{await request(`/${kind}`,{method:"POST",body:JSON.stringify(form)});setOpen(false);setForm({name:"",phone:"",address:""});setNotice(`${title.slice(0,-1)} added successfully.`);await load()}catch(e){setError(e.message);setNotice("")}}
  async function remove(id){if(confirm(`Delete this ${title.slice(0,-1).toLowerCase()}?`)){try{await request(`/${kind}/${id}`,{method:"DELETE"});setNotice(`${title.slice(0,-1)} deleted.`);await load()}catch(e){setError(e.message);setNotice("")}}}
  return <><PageHeader title={title} subtitle={`Manage ${title.toLowerCase()} and contact details.`} action={<button className="primary" onClick={()=>{setOpen(true);setError("");setNotice("")}}>＋ Add {title.slice(0,-1)}</button>}/>{error&&<div className="alert error" role="alert">{error}</div>}{notice&&<div className="alert success" role="status">{notice}</div>}<section className="panel table-panel"><div className="table-wrap"><table><thead><tr><th>Name</th><th>Phone</th><th>Address</th><th>Balance</th><th></th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td><b>{r.name}</b></td><td>{r.phone||"—"}</td><td>{r.address||"—"}</td><td>{r.balance||0}</td><td><button className="icon-button" onClick={()=>remove(r.id)}>×</button></td></tr>)}</tbody></table>{!rows.length&&<div className="empty">No {title.toLowerCase()} yet.</div>}</div></section>{open&&<Modal title={`Add ${title.slice(0,-1)}`} onClose={()=>setOpen(false)}><form className="form-grid" onSubmit={submit}><label className="span2">Name<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/></label><label className="span2">Phone<input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label><label className="span2">Address<input value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></label><div className="form-actions span2"><button type="button" className="secondary" onClick={()=>setOpen(false)}>Cancel</button><button className="primary">Save</button></div></form></Modal>}</>;
}

function POS({business}) {
  const [products,setProducts]=useState([]);const [customers,setCustomers]=useState([]);const [sales,setSales]=useState([]);const [cart,setCart]=useState([]);const [customer,setCustomer]=useState("");const [discount,setDiscount]=useState(0);const [paid,setPaid]=useState("");const [message,setMessage]=useState("");const [search,setSearch]=useState("");const [loading,setLoading]=useState(true);const [saving,setSaving]=useState(false);const [saleForReturn,setSaleForReturn]=useState(null);const [returnItems,setReturnItems]=useState([]);const [returnNote,setReturnNote]=useState("");const [returnKey,setReturnKey]=useState(null);const [checkoutKey,setCheckoutKey]=useState(null);
  const loadSequence=useRef(0);
  async function load(){
    const requestId=++loadSequence.current;
    try{const [productRows,customerRows,saleRows]=await Promise.all([request("/products"),request("/customers"),request("/sales")]);if(requestId===loadSequence.current){setProducts(productRows);setCustomers(customerRows);setSales(saleRows)}}
    catch(e){if(requestId===loadSequence.current)setMessage(e.message)}
    finally{if(requestId===loadSequence.current)setLoading(false)}
  }
  useEffect(()=>{setProducts([]);setCustomers([]);setSales([]);setCart([]);setSaleForReturn(null);setMessage("");setLoading(true);load()},[business.id]);
  function add(product){
    if(product.quantity<1){setMessage(`${product.name} is out of stock.`);return}
    setCart(current=>{
      const line=current.find(item=>item.product_id===product.id);
      if(line&&line.quantity>=product.quantity){setMessage(`Only ${product.quantity} units of ${product.name} are available.`);return current}
      return line?current.map(item=>item.product_id===product.id?{...item,quantity:item.quantity+1}:item):[...current,{product_id:product.id,name:product.name,quantity:1,price:product.selling_price}];
    });
    setCheckoutKey(null);setMessage("");
  }
  const subtotal=cart.reduce((n,i)=>n+i.quantity*i.price,0),tax=subtotal*business.tax_rate/100,total=Math.max(0,subtotal-Number(discount||0)+tax);
  async function checkout(){
    if(!cart.length)return setMessage("Add at least one product.");
    if(saving)return;
    const key=checkoutKey||crypto.randomUUID();setCheckoutKey(key);setSaving(true);setMessage("");
    try{
      const sale=await request("/sales",{method:"POST",body:JSON.stringify({items:cart.map(item=>({product_id:item.product_id,quantity:item.quantity})),discount:Number(discount||0),paid:paid===""?total:Number(paid),payment_method:"cash",customer_id:customer?Number(customer):null,idempotency_key:key})});
      setCart([]);setDiscount(0);setPaid("");setCheckoutKey(null);setMessage(`Sale ${sale.reference} completed successfully.`);await load();
    }catch(e){setMessage(e.message)}finally{setSaving(false)}
  }
  async function cancelSale(sale){
    if(!sale||saving)return;
    if(!window.confirm(`Cancel ${sale.reference} and return its units to inventory?`))return;
    setSaving(true);setMessage("");
    try{
      await request(`/sales/${sale.id}/cancel`,{method:"POST",body:JSON.stringify({idempotency_key:`cancel-sale-${sale.id}`})});
      setMessage(`Sale ${sale.reference} cancelled and stock restored.`);await load();
    }catch(e){setMessage(e.message)}finally{setSaving(false)}
  }
  async function openSaleReturn(sale){
    setMessage("");
    try{
      const details=await request(`/sales/${sale.id}`);
      setSaleForReturn(details);
      setReturnItems(details.items.filter(item=>item.quantity>item.returned_quantity).map(item=>({...item,return_quantity:""})));
      setReturnNote("");setReturnKey(null);
    }catch(e){setMessage(e.message)}
  }
  async function submitSaleReturn(e){
    e.preventDefault();
    const items=returnItems.filter(item=>Number(item.return_quantity)>0).map(item=>({sale_item_id:item.id,quantity:Number(item.return_quantity)}));
    if(!items.length){setMessage("Enter a quantity to return for at least one sale line.");return}
    const key=returnKey||crypto.randomUUID();setReturnKey(key);setSaving(true);setMessage("");
    try{
      const result=await request(`/sales/${saleForReturn.id}/returns`,{method:"POST",body:JSON.stringify({items,note:returnNote,idempotency_key:key})});
      setSaleForReturn(null);setReturnKey(null);setMessage(`Sale return ${result.reference} recorded; stock restored.`);await load();
    }catch(e){setMessage(e.message)}finally{setSaving(false)}
  }
  const visibleProducts=products.filter(product=>`${product.name} ${product.sku} ${product.barcode} ${product.category}`.toLowerCase().includes(search.toLowerCase()));
  const clearCart=()=>{setCart([]);setCheckoutKey(null)};
  if(loading)return <><PageHeader title="Point of Sale" subtitle="Create a sale and update stock automatically."/><div className="loading-inline">Loading products and customers...</div></>;
  return <><PageHeader title="Point of Sale" subtitle="Create a sale and update stock automatically."/>
    <div className="pos-grid"><section className="pos-products panel"><div className="table-tools"><input className="search" placeholder="Search name, SKU or barcode..." value={search} onChange={e=>setSearch(e.target.value)}/><span>{visibleProducts.length} items</span></div>
      <div className="product-grid">{visibleProducts.map(product=><button id={`p-${product.id}`} className="pos-product" onClick={()=>add(product)} key={product.id} disabled={product.quantity<1}><span className="product-icon">{product.name[0]}</span><b>{product.name}</b><small>{product.sku||"No SKU"} · {product.quantity} in stock</small><strong>{product.selling_price}</strong></button>)}</div>
      {!visibleProducts.length&&<div className="empty">No products match this search.</div>}
    </section><aside className="cart panel"><header><h2>Current sale</h2><button className="link" onClick={clearCart}>Clear</button></header>
      <select className="customer-select" value={customer} onChange={e=>{setCustomer(e.target.value);setCheckoutKey(null)}}><option value="">Walk-in customer</option>{customers.map(item=><option value={item.id} key={item.id}>{item.name}</option>)}</select>
      <div className="cart-items">{cart.map(item=><div className="cart-item" key={item.product_id}><div><b>{item.name}</b><small>{item.price}</small></div><div className="qty"><button aria-label={`Decrease ${item.name}`} onClick={()=>{setCart(current=>current.map(line=>line.product_id===item.product_id?{...line,quantity:Math.max(1,line.quantity-1)}:line));setCheckoutKey(null)}}>−</button><span>{item.quantity}</span><button aria-label={`Increase ${item.name}`} onClick={()=>{const product=products.find(row=>row.id===item.product_id);if(product&&item.quantity<product.quantity){setCart(current=>current.map(line=>line.product_id===item.product_id?{...line,quantity:line.quantity+1}:line));setCheckoutKey(null)}else setMessage(`Only ${product?.quantity||0} units of ${item.name} are available.`)}}>＋</button></div><b>{item.quantity*item.price}</b></div>)}</div>
      {!cart.length&&<div className="empty">Cart is empty.</div>}
      <div className="totals"><div><span>Subtotal</span><b>{subtotal.toFixed(2)}</b></div><label><span>Discount</span><input type="number" min="0" value={discount} onChange={e=>{setDiscount(e.target.value);setCheckoutKey(null)}}/></label><div><span>Tax</span><b>{tax.toFixed(2)}</b></div><div className="grand"><span>Total</span><b>{total.toFixed(2)}</b></div><label><span>Amount paid</span><input type="number" min="0" value={paid} placeholder={total.toFixed(2)} onChange={e=>{setPaid(e.target.value);setCheckoutKey(null)}}/></label></div>
      {message&&<div className={`alert ${/successfully|cancelled|stock restored/.test(message)?"success":"error"}`} role="status">{message}</div>}
      <button className="primary wide" disabled={!cart.length||saving} onClick={checkout}>{saving?"Processing...":"Complete sale"}</button>
    </aside></div>
    <section className="panel table-panel"><header><div><h2>Sales history</h2><p>Review completed sales and record returns or cancellations.</p></div></header>
      <div className="table-wrap"><table><thead><tr><th>Date</th><th>Reference</th><th>Customer</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody>{sales.map(sale=><tr key={sale.id}><td>{new Date(sale.created_at.replace(" ","T")+"Z").toLocaleString()}</td><td><b>{sale.reference}</b></td><td>{sale.customer_name||"Walk-in"}</td><td>{Number(sale.total).toFixed(2)}</td><td>{sale.status}</td><td>{sale.status!=="cancelled"&&sale.status!=="refunded"&&<><button className="secondary product-action" disabled={saving} onClick={()=>openSaleReturn(sale)}>Return items</button><button className="secondary product-action" disabled={saving} onClick={()=>cancelSale(sale)}>Cancel sale</button></>}</td></tr>)}</tbody></table>{!sales.length&&<div className="empty">No sales recorded yet.</div>}</div>
    </section>
    {saleForReturn&&<Modal title={`Return sale ${saleForReturn.reference}`} onClose={()=>setSaleForReturn(null)}><form className="form-grid" onSubmit={submitSaleReturn}>
      {returnItems.map((item,index)=><label className="span2" key={item.id}>{item.product_name} · {item.sku||"No SKU"} · remaining {item.quantity-item.returned_quantity}<input aria-label={`Return quantity for ${item.product_name}`} type="number" min="0" max={item.quantity-item.returned_quantity} step="1" value={item.return_quantity} onChange={e=>setReturnItems(lines=>lines.map((line,lineIndex)=>lineIndex===index?{...line,return_quantity:e.target.value}:line))}/></label>)}
      {!returnItems.length&&<div className="empty span2">All items on this sale have already been returned.</div>}
      <label className="span2">Return notes<textarea value={returnNote} onChange={e=>setReturnNote(e.target.value)}/></label>
      <div className="form-actions span2"><button type="button" className="secondary" onClick={()=>setSaleForReturn(null)}>Cancel</button><button className="primary" disabled={saving||!returnItems.length}>{saving?"Processing...":"Confirm return"}</button></div>
    </form></Modal>}
  </>;
}

function Expenses(){
  const [rows,setRows]=useState([]);const [open,setOpen]=useState(false);const [form,setForm]=useState({category:"",amount:"",expense_date:new Date().toISOString().slice(0,10),description:""});
  function load(){request("/expenses").then(setRows)}
  useEffect(load,[]);
  async function submit(e){e.preventDefault();await request("/expenses",{method:"POST",body:JSON.stringify({...form,amount:Number(form.amount)})});setOpen(false);load()}
  async function remove(id){await request(`/expenses/${id}`,{method:"DELETE"});load()}
  const total=rows.reduce((n,r)=>n+Number(r.amount),0);
  return <><PageHeader title="Expenses" subtitle="Record and review operating costs." action={<button className="primary" onClick={()=>setOpen(true)}>＋ Add expense</button>}/><div className="stats-grid compact"><article className="stat-card"><div className="stat-icon"><Icon name="wallet"/></div><span>Total expenses</span><strong>{total.toFixed(2)}</strong></article></div><section className="panel table-panel"><div className="table-wrap"><table><thead><tr><th>Date</th><th>Category</th><th>Description</th><th>Amount</th><th></th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td>{r.expense_date}</td><td><b>{r.category}</b></td><td>{r.description||"—"}</td><td><b>{r.amount}</b></td><td><button className="icon-button" onClick={()=>remove(r.id)}>×</button></td></tr>)}</tbody></table>{!rows.length&&<div className="empty">No expenses recorded.</div>}</div></section>{open&&<Modal title="Add expense" onClose={()=>setOpen(false)}><form className="form-grid" onSubmit={submit}><label>Category<input value={form.category} onChange={e=>setForm({...form,category:e.target.value})} required/></label><label>Amount<input type="number" min="0" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} required/></label><label className="span2">Date<input type="date" value={form.expense_date} onChange={e=>setForm({...form,expense_date:e.target.value})}/></label><label className="span2">Description<textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label><div className="form-actions span2"><button type="button" className="secondary" onClick={()=>setOpen(false)}>Cancel</button><button className="primary">Save expense</button></div></form></Modal>}</>;
}

function Reports(){
  const [d,setD]=useState(null);const [error,setError]=useState("");const [loading,setLoading]=useState(true);
  async function load(){setError("");setLoading(true);try{setD(await request("/reports"))}catch(e){setError(e.message)}finally{setLoading(false)}}
  useEffect(()=>{load()},[]);
  const money=(value)=>Number(value||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
  const currency=(value)=>`${d?.currency||"PKR"} ${money(value)}`;
  if(loading)return <><PageHeader title="Financial reports" subtitle="Sales and profit performance from your business records."/><div className="loading-inline">Loading reports...</div></>;
  if(error)return <><PageHeader title="Financial reports" subtitle="Sales and profit performance from your business records."/><div className="alert error">{error}<button className="link" onClick={load}>Retry</button></div></>;
  const summary=d.summary;
  const dateLabel=(date,format)=>new Intl.DateTimeFormat(undefined,format).format(new Date(`${date}T00:00:00`));
  const periodTable=(title,rows,monthly=false)=><section className="panel report-panel"><header><div><h2>{title}</h2><p>{monthly?"Last 12 months":"Last 7 days"}</p></div></header><div className="table-wrap"><table><thead><tr><th>{monthly?"Month":"Date"}</th><th>Orders</th><th>Revenue</th><th>Expenses</th><th>Profit</th></tr></thead><tbody>{rows.map(r=><tr key={r.date}><td><b>{monthly?dateLabel(`${r.date}-01`,{month:"long",year:"numeric"}):dateLabel(r.date,{month:"short",day:"numeric",year:"numeric"})}</b></td><td>{r.orders}</td><td>{currency(r.revenue)}</td><td>{currency(r.expenses)}</td><td>{currency(r.profit)}</td></tr>)}</tbody></table>{!rows.length&&<div className="empty">No sales or expenses recorded for this period.</div>}</div></section>;
  return <><PageHeader title="Financial reports" subtitle="Sales and profit performance from your business records."/><div className="stats-grid"><article className="stat-card"><div className="stat-icon"><Icon name="cart"/></div><span>Today’s sales</span><strong>{currency(summary.todayRevenue)}</strong></article><article className="stat-card"><div className="stat-icon"><Icon name="chart"/></div><span>This month’s sales</span><strong>{currency(summary.monthRevenue)}</strong></article><article className="stat-card"><div className="stat-icon"><Icon name="wallet"/></div><span>Total revenue</span><strong>{currency(summary.revenue)}</strong></article><article className="stat-card"><div className="stat-icon"><Icon name="wallet"/></div><span>Total expenses</span><strong>{currency(summary.expenses)}</strong></article><article className="stat-card"><div className="stat-icon"><Icon name="bag"/></div><span>Gross profit</span><strong>{currency(summary.grossProfit)}</strong></article><article className="stat-card"><div className="stat-icon"><Icon name="chart"/></div><span>Net profit</span><strong>{currency(summary.netProfit)}</strong></article></div><div className="report-grid">{periodTable("Daily sales",d.dailySales)}{periodTable("Monthly sales",d.monthlySales,true)}</div></>;
}

function Storefront({business}){
  return <><PageHeader title="Online store" subtitle="Your public storefront settings."/><section className="panel storefront-panel"><div className="store-preview"><div className="store-hero"><div><span className="eyebrow">PUBLIC STORE</span><h2>{business.name}</h2><p>{business.description||"Quality products for every customer."}</p></div><a className="primary" href={`/store/${encodeURIComponent(business.slug)}`} target="_blank" rel="noreferrer">View store</a></div><div className="store-address"><span>Store address</span><code>/store/{business.slug}</code></div></div></section></>;
}

function Settings({user,businesses,business,onSelect,onRefresh}){
  const [form,setForm]=useState({...business});const [message,setMessage]=useState("");
  useEffect(()=>setForm({...business}),[business]);
  async function save(e){e.preventDefault();try{const updated=await request(`/businesses/${business.id}`,{method:"PUT",body:JSON.stringify(form)});await onRefresh();onSelect(updated);setMessage("Business settings saved.")}catch(e){setMessage(e.message)}}
  async function remove(){if(confirm("Delete this business and all of its data?")){await request(`/businesses/${business.id}`,{method:"DELETE"});const bs=await onRefresh();if(bs.length)onSelect(bs[0]);else window.location.reload()}}
  return <><PageHeader title="Settings" subtitle="Manage your account and business details."/><div className="settings-grid"><section className="panel"><header><h2>Business profile</h2></header><form className="form-grid" onSubmit={save}><label className="span2">Business name<input value={form.name||""} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>Category<select value={form.category||"other"} onChange={e=>setForm({...form,category:e.target.value})}>{categories.map(c=><option value={c.value} key={c.value}>{c.label}</option>)}</select></label><label>Currency<input value={form.currency||""} onChange={e=>setForm({...form,currency:e.target.value})}/></label><label>Phone<input value={form.phone||""} onChange={e=>setForm({...form,phone:e.target.value})}/></label><label>Tax rate (%)<input type="number" value={form.tax_rate||0} onChange={e=>setForm({...form,tax_rate:e.target.value})}/></label><label className="span2">Address<input value={form.address||""} onChange={e=>setForm({...form,address:e.target.value})}/></label><label className="span2">Description<textarea value={form.description||""} onChange={e=>setForm({...form,description:e.target.value})}/></label>{message&&<div className="alert span2">{message}</div>}<div className="form-actions span2"><button className="danger" type="button" onClick={remove}>Delete business</button><button className="primary">Save changes</button></div></form></section><aside className="panel"><header><h2>Businesses</h2></header><div className="business-list">{businesses.map(b=><button className={b.id===business.id?"active":""} key={b.id} onClick={()=>onSelect(b)}><span className="business-avatar">{b.name[0]}</span><span><b>{b.name}</b><small>{b.category}</small></span></button>)}</div><div className="account-box"><small>Signed in as</small><b>{user.name}</b><span>{user.email}</span></div></aside></div></>;
}

export default function App() {
  if (window.location.pathname.startsWith("/store/")) return <PublicStore />;
  return <MainApp />;
}
