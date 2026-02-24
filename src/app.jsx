import { useState, useEffect, useCallback, useRef } from "react";
import { initializeApp } from "firebase/app";
import { getFirestore, doc, onSnapshot, setDoc } from "firebase/firestore";

// --- Firebase Initialization ---
const firebaseConfig = {
  apiKey: "AIzaSyAJIFvdjD9Y46A0_MDQf5ddzIU-axEWmrs",
  authDomain: "kuro-ba-hakenkanri.firebaseapp.com",
  projectId: "kuro-ba-hakenkanri",
  storageBucket: "kuro-ba-hakenkanri.firebasestorage.app",
  messagingSenderId: "582064775501",
  appId: "1:582064775501:web:7642854bde207588aa9704",
  measurementId: "G-0X2Q5RVH9T"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const docRef = doc(db, "dispatchApp", "mainData");

// --- Helpers & Constants ---
const ID = () => Math.random().toString(36).substr(2, 9);
const fmt = (d) => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const now = () => new Date().toISOString();
const age = (b) => { if(!b)return ''; const t=new Date(),bd=new Date(b); let a=t.getFullYear()-bd.getFullYear(); if(t.getMonth()<bd.getMonth()||(t.getMonth()===bd.getMonth()&&t.getDate()<bd.getDate()))a--; return a; };
const fmtTime = (iso) => { if(!iso) return ''; const d=new Date(iso); return (d.getMonth()+1)+'/'+d.getDate()+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); };
const TAGS = ["普通のみ","スレンダー","若","巨乳","かわいい","熟女","ぽっちゃり","のりいい","地元NG","地元スーパーNG","スーパーNG"];
const LOGIN_STORE = "dispatch-login-cred";

const hasNg = (tags, d) => { if(!tags||!d)return false; if(tags.includes("スーパーNG")&&d.isSuper)return true; if(tags.includes("地元NG")&&d.isLocal)return true; if(tags.includes("地元スーパーNG")&&d.isLocal&&d.isSuper)return true; return false; };
const useMobile = () => {
  const [m,setM]=useState(false);
  useEffect(()=>{
    var check=function(){setM(window.innerWidth<768);};
    check();window.addEventListener('resize',check);
    return function(){window.removeEventListener('resize',check);};
  },[]);
  return m;
};

/* UI Components */
const Modal = ({open,onClose,title,children,wide,mob}) => {
  if(!open) return null;
  var isMob = mob;
  return (<div style={{position:'fixed',inset:0,zIndex:1000,display:'flex',alignItems:isMob?'flex-end':'center',justifyContent:'center',background:'rgba(0,0,0,.5)'}} onClick={onClose}>
    <div style={{background:'#fff',borderRadius:isMob?'16px 16px 0 0':'12px',width:isMob?'100%':wide?'95%':560,maxWidth:isMob?'100%':wide?1200:560,maxHeight:isMob?'92vh':'90vh',overflow:'hidden',display:'flex',flexDirection:'column',boxShadow:'0 25px 50px rgba(0,0,0,.25)'}} onClick={e=>e.stopPropagation()}>
      <div style={{padding:isMob?'14px 16px':'12px 18px',display:'flex',justifyContent:'space-between',alignItems:'center',background:'#1e293b',color:'#fff',borderRadius:isMob?'16px 16px 0 0':'12px 12px 0 0',flexShrink:0}}>
        <h2 style={{margin:0,fontSize:isMob?14:15,fontWeight:700,fontFamily:'inherit',flex:1,minWidth:0,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{title}</h2>
        <button onClick={onClose} style={{background:'none',border:'none',color:'#94a3b8',fontSize:22,cursor:'pointer',padding:'0 0 0 8px',flexShrink:0}}>✕</button>
      </div>
      <div style={{padding:isMob?'12px 14px':'14px 18px',overflowY:'auto',flex:1,WebkitOverflowScrolling:'touch'}}>{children}</div>
    </div>
  </div>);
};
const Btn = ({children,onClick,color='#3b82f6',small,disabled,style:s}) => (
  <button disabled={disabled} onClick={onClick} style={{padding:small?'3px 8px':'7px 14px',background:disabled?'#94a3b8':color,color:'#fff',border:'none',borderRadius:6,cursor:disabled?'default':'pointer',fontSize:small?10:13,fontWeight:600,fontFamily:'inherit',opacity:disabled?0.6:1,whiteSpace:'nowrap',...s}}>{children}</button>
);
const Input = ({label,value,onChange,type='text',placeholder,readOnly,onKeyDown,inputRef}) => (
  <div style={{marginBottom:8}}>
    {label&&<label style={{display:'block',fontSize:11,fontWeight:600,color:'#475569',marginBottom:3}}>{label}</label>}
    <input ref={inputRef} readOnly={readOnly} type={type} value={value||''} onChange={e=>onChange(e.target.value)} onKeyDown={onKeyDown} placeholder={placeholder} style={{width:'100%',padding:'6px 9px',border:'1px solid #cbd5e1',borderRadius:6,fontSize:13,fontFamily:'inherit',boxSizing:'border-box',background:readOnly?'#f1f5f9':'#fff'}}/>
  </div>
);
const Checkbox = ({label,checked,onChange}) => (
  <label style={{display:'inline-flex',alignItems:'center',gap:5,fontSize:12,cursor:'pointer',marginRight:12}}>
    <input type="checkbox" checked={!!checked} onChange={e=>onChange(e.target.checked)} style={{accentColor:'#3b82f6'}}/>{label}
  </label>
);
const Tag = ({label,selected,onClick,color}) => (
  <span onClick={onClick} style={{display:'inline-block',padding:'2px 9px',borderRadius:20,fontSize:10,fontWeight:600,cursor:'pointer',margin:'2px',background:selected?(color||'#3b82f6'):'#e2e8f0',color:selected?'#fff':'#475569',border:selected?'none':'1px solid #cbd5e1'}}>{label}</span>
);
const DeleteBtn = ({onConfirm}) => {
  const [c,setC]=useState(false);
  if(c) return (<span style={{display:'inline-flex',gap:2,alignItems:'center'}}><span style={{fontSize:10,color:'#ef4444',fontWeight:600}}>削除？</span><Btn small onClick={()=>{onConfirm();setC(false);}} color="#ef4444">はい</Btn><Btn small onClick={()=>setC(false)} color="#94a3b8">いいえ</Btn></span>);
  return (<Btn small onClick={()=>setC(true)} color="#ef4444">削除</Btn>);
};
const FilterBar = ({value,onChange,placeholder}) => (
  <div style={{position:'relative',marginBottom:10}}>
    <input value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder||'検索...'} style={{width:'100%',padding:'8px 34px 8px 12px',border:'1px solid #cbd5e1',borderRadius:8,fontSize:13,fontFamily:'inherit',boxSizing:'border-box',background:'#fff'}}/>
    {value && <button onClick={()=>onChange('')} style={{position:'absolute',right:8,top:'50%',transform:'translateY(-50%)',background:'#e2e8f0',border:'none',cursor:'pointer',fontSize:12,color:'#64748b',fontWeight:700,borderRadius:'50%',width:20,height:20,display:'flex',alignItems:'center',justifyContent:'center',padding:0}}>✕</button>}
  </div>
);
const Sec = ({label,color,count,children}) => (
  <div style={{marginBottom:6}}>
    <div style={{fontSize:10,fontWeight:700,color,marginBottom:2,display:'flex',alignItems:'center',gap:3}}>
      <span style={{width:6,height:6,borderRadius:'50%',background:color,display:'inline-block'}}></span>{label} ({count})
    </div>
    {count===0 ? <div style={{fontSize:9,color:'#94a3b8',paddingLeft:10}}>なし</div> : children}
  </div>
);
const SearchSelect = ({items,value,onChange,placeholder,renderItem,recentIds,recentLabel}) => {
  const [q,setQ]=useState('');
  const [open,setOpen]=useState(false);
  const sel=items.find(i=>i.id===value);
  const ql=q.toLowerCase();
  const recent=recentIds?items.filter(i=>recentIds.includes(i.id)&&(!ql||i.searchText.toLowerCase().includes(ql))):[];
  const filtered=items.filter(i=>!ql||i.searchText.toLowerCase().includes(ql));
  const nonRecent=recentIds?filtered.filter(i=>!recentIds.includes(i.id)):filtered;
  return (
    <div style={{position:'relative'}}>
      <div onClick={()=>setOpen(true)} style={{width:'100%',padding:'6px 9px',border:'1px solid',borderColor:open?'#3b82f6':'#cbd5e1',borderRadius:6,fontSize:13,fontFamily:'inherit',boxSizing:'border-box',background:'#fff',cursor:'text',display:'flex',alignItems:'center',minHeight:34}}>
        {open ? <input autoFocus value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);setQ('');}}} placeholder={sel?sel.label:placeholder} style={{border:'none',outline:'none',width:'100%',fontSize:13,fontFamily:'inherit',background:'transparent'}}/> : <span style={{color:sel?'#1e293b':'#94a3b8',flex:1}}>{sel?sel.label:placeholder}</span>}
        {!open&&value&&<span onClick={e=>{e.stopPropagation();onChange('');}} style={{marginLeft:4,fontSize:14,color:'#94a3b8',cursor:'pointer'}}>✕</span>}
        <span style={{marginLeft:'auto',fontSize:9,color:'#94a3b8',paddingLeft:4}}>{open?'▲':'▼'}</span>
      </div>
      {open&&<div><div style={{position:'fixed',inset:0,zIndex:50}} onClick={()=>{setOpen(false);setQ('');}}/>
        <div style={{position:'absolute',top:'100%',left:0,right:0,zIndex:51,background:'#fff',border:'1px solid #cbd5e1',borderRadius:8,boxShadow:'0 8px 24px rgba(0,0,0,.12)',marginTop:3,maxHeight:220,overflowY:'auto'}}>
          {value&&<div onClick={()=>{onChange('');setOpen(false);setQ('');}} style={{padding:'6px 10px',fontSize:11,color:'#94a3b8',cursor:'pointer',borderBottom:'1px solid #f1f5f9'}}>✕ 選択解除</div>}
          {recent.length>0&&<div><div style={{padding:'5px 10px',fontSize:9,fontWeight:700,color:'#94a3b8',background:'#f8fafc'}}>{recentLabel||'最近'}</div>{recent.map(i=><div key={'r-'+i.id} onClick={()=>{onChange(i.id);setOpen(false);setQ('');}} style={{padding:'6px 10px',cursor:'pointer',fontSize:12,background:'#fffbeb',borderLeft:'3px solid #f59e0b'}} onMouseEnter={e=>{e.currentTarget.style.background='#fef3c7';}} onMouseLeave={e=>{e.currentTarget.style.background='#fffbeb';}}>{renderItem?renderItem(i):i.label}</div>)}</div>}
          {recent.length>0&&nonRecent.length>0&&<div style={{padding:'5px 10px',fontSize:9,fontWeight:700,color:'#94a3b8',background:'#f8fafc'}}>すべて</div>}
          {nonRecent.map(i=><div key={i.id} onClick={()=>{onChange(i.id);setOpen(false);setQ('');}} style={{padding:'6px 10px',cursor:'pointer',fontSize:12,background:i.id===value?'#eff6ff':'#fff'}} onMouseEnter={e=>{e.currentTarget.style.background='#f1f5f9';}} onMouseLeave={e=>{e.currentTarget.style.background=i.id===value?'#eff6ff':'#fff';}}>{renderItem?renderItem(i):i.label}</div>)}
          {filtered.length===0&&<div style={{padding:'14px',textAlign:'center',fontSize:11,color:'#94a3b8'}}>該当なし</div>}
        </div></div>}
    </div>
  );
};

/* ══════════════════ APP ══════════════════ */
export default function App(){
  const [currentUser,setCurrentUser]=useState(null);
  const [loginForm,setLoginForm]=useState({username:'',password:''});
  const [loginError,setLoginError]=useState('');
  const [users,setUsers]=useState([{id:'su1',username:'admin',password:'admin123',role:'superadmin',displayName:'最高管理者'}]);
  const [customers,setCustomers]=useState([]);
  const [staffList,setStaffList]=useState([]);
  const [dispatches,setDispatches]=useState([]);
  const [dayStaffMap,setDayStaffMap]=useState({});
  const [assignments,setAssignments]=useState({});
  const [tagPool,setTagPool]=useState(TAGS);
  const [recentCustomerIds,setRecentCustomerIds]=useState([]);
  const [leaveRequests,setLeaveRequests]=useState([]);
  const [actionLogs,setActionLogs]=useState([]);
  const [tab,setTab]=useState('calendar');
  const [curMonth,setCurMonth]=useState(new Date());
  const [selDate,setSelDate]=useState(null);
  const [loading,setLoading]=useState(true);
  const [showDispForm,setShowDispForm]=useState(false);
  const [editDisp,setEditDisp]=useState(null);
  const [dispForm,setDispForm]=useState({customerId:'',location:'',startTime:'',requiredCount:1,isSuper:false,isNormal:false,isLocal:false,notes:''});
  const [showCustForm,setShowCustForm]=useState(false);
  const [editCust,setEditCust]=useState(null);
  const [custForm,setCustForm]=useState({name:'',phone:'',favoriteLocation:'未設定',favoriteStaff:'未設定',isLocal:false});
  const [showStaffForm,setShowStaffForm]=useState(false);
  const [editStaff,setEditStaff]=useState(null);
  const [staffForm,setStaffForm]=useState({name:'',phone:'',email:'',line:'',birthDate:'',tags:[],ngCoworkers:[]});
  const [showUserForm,setShowUserForm]=useState(false);
  const [userForm,setUserForm]=useState({username:'',password:'',displayName:'',role:'admin',staffId:''});
  const [showTagEditor,setShowTagEditor]=useState(false);
  const [newTag,setNewTag]=useState('');
  const [showShiftMgr,setShowShiftMgr]=useState(null);
  const [shiftReqDates,setShiftReqDates]=useState([]);
  const [logFilter,setLogFilter]=useState({role:'',userId:''});
  const [showEditUser,setShowEditUser]=useState(null);
  const [editUserForm,setEditUserForm]=useState({username:'',password:'',displayName:''});
  const [showMyAccount,setShowMyAccount]=useState(false);
  const [custFilter,setCustFilter]=useState('');
  const [staffFilter,setStaffFilter]=useState('');
  const [adminFilter,setAdminFilter]=useState('');
  const [expandedStaff,setExpandedStaff]=useState(null);
  const [shiftMonth,setShiftMonth]=useState(new Date());
  const detailRef=useRef(null);
  const pwRef=useRef(null);
  const [rememberMe,setRememberMe]=useState(true);

  var selectDate=function(ds){
    setSelDate(ds);
    if(mob){setTimeout(function(){if(detailRef.current){detailRef.current.scrollIntoView({behavior:'smooth',block:'start'});}},80);}
  };

  var navigateLog=function(l){
    if(l.targetTab==='calendar'&&l.targetDate){
      setTab('calendar');
      var d=new Date(l.targetDate);
      setCurMonth(new Date(d.getFullYear(),d.getMonth(),1));
      setTimeout(function(){setSelDate(l.targetDate);},50);
    } else if(l.targetTab==='customers'){
      setTab('customers');
    } else if(l.targetTab==='staff'&&l.targetId){
      setTab('staff');
      setTimeout(function(){setShowShiftMgr(l.targetId);setShiftReqDates([]);setShiftMonth(new Date());},50);
    } else if(l.targetTab==='staff'){
      setTab('staff');
    } else if(l.targetTab==='admin'){
      setTab('admin');
    }
  };

  const isAdmin=currentUser&&(currentUser.role==='admin'||currentUser.role==='superadmin');
  const isSuper=currentUser&&currentUser.role==='superadmin';
  const isStaffRole=currentUser&&currentUser.role==='staff';
  const myStaffId=currentUser?.staffId||'';
  const mob=useMobile();

  useEffect(() => {
    const unsubscribe = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const d = docSnap.data();
        if(d.users) setUsers(d.users);
        if(d.customers) setCustomers(d.customers);
        if(d.staffList) setStaffList(d.staffList);
        if(d.dispatches) setDispatches(d.dispatches);
        if(d.dayStaffMap) setDayStaffMap(d.dayStaffMap);
        if(d.assignments) setAssignments(d.assignments);
        if(d.tagPool) setTagPool(d.tagPool);
        if(d.recentCustomerIds) setRecentCustomerIds(d.recentCustomerIds);
        if(d.leaveRequests) setLeaveRequests(d.leaveRequests);
        if(d.actionLogs) setActionLogs(d.actionLogs);
      }
      setLoading(false);
    }, (error) => {
      console.error("Firestore同期エラー:", error);
      setLoading(false);
    });

    try {
      var cr = localStorage.getItem(LOGIN_STORE);
      if(cr) {
        var cd = JSON.parse(cr);
        if(cd.username) setLoginForm({username: cd.username, password: cd.password || ''});
      }
    } catch(e) {}

    return () => unsubscribe();
  }, []);

  const persist = useCallback((u = {}) => {
    const dataToSave = {
      users: u.users || users,
      customers: u.customers || customers,
      staffList: u.staffList || staffList,
      dispatches: u.dispatches || dispatches,
      dayStaffMap: u.dayStaffMap || dayStaffMap,
      assignments: u.assignments || assignments,
      tagPool: u.tagPool || tagPool,
      recentCustomerIds: u.recentCustomerIds || recentCustomerIds,
      leaveRequests: u.leaveRequests || leaveRequests,
      actionLogs: u.actionLogs || actionLogs
    };
    setDoc(docRef, dataToSave, { merge: true }).catch(err => console.error("Firestore保存エラー:", err));
  }, [users, customers, staffList, dispatches, dayStaffMap, assignments, tagPool, recentCustomerIds, leaveRequests, actionLogs]);

  const addLog=useCallback((action,details,targetTab,targetId,targetDate)=>{if(!currentUser)return actionLogs;const e={id:ID(),timestamp:now(),userId:currentUser.id,userName:currentUser.displayName||currentUser.username,userRole:currentUser.role,action:action||'',details:details||'',targetTab:targetTab||'',targetId:targetId||'',targetDate:targetDate||''};const n=[e,...actionLogs].slice(0,500);setActionLogs(n);return n;},[currentUser,actionLogs]);

  const getDays=(date)=>{const y=date.getFullYear(),m=date.getMonth(),f=new Date(y,m,1),l=new Date(y,m+1,0),d=[];for(let i=0;i<f.getDay();i++)d.push(null);for(let x=1;x<=l.getDate();x++)d.push(new Date(y,m,x));return d;};
  const getDisps=(ds)=>dispatches.filter(d=>d.date===ds);
  const getStaff=(ds)=>dayStaffMap[ds]||[];
  const getAssigns=(ds)=>assignments[ds]||{};
  const getSummary=(ds)=>{const di=getDisps(ds),st=getStaff(ds);const req=di.reduce((s,d)=>s+Number(d.requiredCount||0),0);const conf=st.filter(s=>s.status==='confirmed').length;const pend=st.filter(s=>s.status==='pending').length;const rej=st.filter(s=>s.status==='rejected').length;const lv=st.filter(s=>s.status==='leave').length;return{required:req,confirmed:conf,pending:pend,rejected:rej,leave:lv,shortage:Math.max(0,req-conf),dispCount:di.length};};
  const sName=(id)=>{var s=staffList.find(function(x){return x.id===id;});return s?s.name:'不明';};
  const cName=(id)=>{var c=customers.find(function(x){return x.id===id;});return c?c.name:'不明';};
  const getLeaveForDate=(ds)=>leaveRequests.filter(l=>l.date===ds&&l.status==='approved');
  const getLeaveReason=(sid,ds)=>{var lv=leaveRequests.find(function(l){return l.staffId===sid&&l.date===ds&&l.status==='approved';});return lv?lv.reason:'';};
  const getPendingLeaveForDate=(ds)=>leaveRequests.filter(l=>l.date===ds&&l.status==='pending');

  const handleLogin=()=>{
    var u=users.find(function(x){return x.username===loginForm.username&&x.password===loginForm.password;});
    if(u){
      setCurrentUser(u);
      setLoginError('');
      if(rememberMe){
        try{localStorage.setItem(LOGIN_STORE,JSON.stringify({username:loginForm.username,password:loginForm.password}));}catch(e){}
      }else{
        try{localStorage.removeItem(LOGIN_STORE);}catch(e){}
      }
    }else setLoginError('ユーザー名またはパスワードが正しくありません');
  };

  const saveCust=()=>{if(!custForm.name.trim())return;var n;if(editCust)n=customers.map(c=>c.id===editCust.id?{...editCust,...custForm}:c);else n=[...customers,{id:ID(),...custForm}];setCustomers(n);var nl=addLog(editCust?'顧客編集':'顧客追加',custForm.name,'customers');persist({customers:n,actionLogs:nl});setShowCustForm(false);setEditCust(null);};
  const deleteCust=(id)=>{var n=customers.filter(c=>c.id!==id);setCustomers(n);var nl=addLog('顧客削除',cName(id),'customers');persist({customers:n,actionLogs:nl});};
  const saveStaffFn=()=>{if(!staffForm.name.trim())return;var n;if(editStaff)n=staffList.map(s=>s.id===editStaff.id?{...editStaff,...staffForm}:s);else n=[...staffList,{id:ID(),...staffForm}];setStaffList(n);var nl=addLog(editStaff?'スタッフ編集':'スタッフ追加',staffForm.name,'staff');persist({staffList:n,actionLogs:nl});setShowStaffForm(false);setEditStaff(null);};
  const deleteStaffFn=(id)=>{var n=staffList.filter(s=>s.id!==id);setStaffList(n);var nl=addLog('スタッフ削除',sName(id),'staff');persist({staffList:n,actionLogs:nl});};
  const openDispForm=(d)=>{if(d){setEditDisp(d);setDispForm({customerId:d.customerId,location:d.location,startTime:d.startTime,requiredCount:d.requiredCount,isSuper:d.isSuper,isNormal:d.isNormal,isLocal:d.isLocal,notes:d.notes});}else{setEditDisp(null);setDispForm({customerId:'',location:'',startTime:'',requiredCount:1,isSuper:false,isNormal:false,isLocal:false,notes:''});}setShowDispForm(true);};
  const onCustChange=(cid)=>{var c=customers.find(x=>x.id===cid);setDispForm(f=>({...f,customerId:cid,location:c&&c.favoriteLocation!=='未設定'?c.favoriteLocation:'',isLocal:c?c.isLocal:false}));if(cid){var nr=[cid,...recentCustomerIds.filter(x=>x!==cid)].slice(0,5);setRecentCustomerIds(nr);persist({recentCustomerIds:nr});}};
  const saveDisp=()=>{if(!dispForm.customerId)return;var n;if(editDisp)n=dispatches.map(d=>d.id===editDisp.id?{...editDisp,...dispForm}:d);else n=[...dispatches,{id:ID(),date:selDate,...dispForm}];setDispatches(n);var nl=addLog(editDisp?'派遣編集':'派遣追加',cName(dispForm.customerId),'calendar','',selDate);persist({dispatches:n,actionLogs:nl});setShowDispForm(false);};
  const deleteDisp=(id)=>{var n=dispatches.filter(d=>d.id!==id);var da={...(assignments[selDate]||{})};Object.keys(da).forEach(k=>{if(da[k]===id)delete da[k];});var na={...assignments,[selDate]:da};setDispatches(n);setAssignments(na);var nl=addLog('派遣削除','','calendar','',selDate);persist({dispatches:n,assignments:na,actionLogs:nl});};

  const addStaffDay=(sid,status,ds)=>{ds=ds||selDate;status=status||'pending';var c=[...(dayStaffMap[ds]||[])];if(c.find(s=>s.staffId===sid))return dayStaffMap;c.push({staffId:sid,status:status,availableTime:''});var nm={...dayStaffMap,[ds]:c};setDayStaffMap(nm);return nm;};
  const removeStaffDay=(sid,ds)=>{ds=ds||selDate;var c=(dayStaffMap[ds]||[]).filter(s=>s.staffId!==sid);var nm={...dayStaffMap,[ds]:c};var da={...(assignments[ds]||{})};delete da[sid];var na={...assignments,[ds]:da};setDayStaffMap(nm);setAssignments(na);var nl=addLog('除外',sName(sid),'calendar','',ds);persist({dayStaffMap:nm,assignments:na,actionLogs:nl});};
  const setStatus=(sid,status,ds)=>{ds=ds||selDate;var c=(dayStaffMap[ds]||[]).map(s=>s.staffId===sid?{...s,status:status}:s);var nm={...dayStaffMap,[ds]:c};var na=assignments;if(status!=='confirmed'){var da={...(assignments[ds]||{})};delete da[sid];na={...assignments,[ds]:da};setAssignments(na);}setDayStaffMap(nm);return{nm:nm,na:na};};
  const assignToDisp=(sid,did)=>{var da={...(assignments[selDate]||{})};var d=dispatches.find(x=>x.id===did);if(!d)return;var ac=Object.values(da).filter(v=>v===did).length;if(da[sid]===did){delete da[sid];}else{if(ac>=Number(d.requiredCount))return;if(da[sid])return;da[sid]=did;}var na={...assignments,[selDate]:da};setAssignments(na);var nl=addLog('割当',sName(sid),'calendar','',selDate);persist({assignments:na,actionLogs:nl});};

  const sendShiftReq=(sid,dates)=>{var combined={...dayStaffMap};dates.forEach(ds=>{var c=[...(combined[ds]||[])];if(!c.find(s=>s.staffId===sid)){c.push({staffId:sid,status:'pending',availableTime:''});combined[ds]=c;}});setDayStaffMap(combined);var nl=addLog('出勤依頼',sName(sid)+' '+dates.join(', '),'staff',sid);persist({dayStaffMap:combined,actionLogs:nl});};
  const respondShift=(date,response,time)=>{time=time||'';var c=(dayStaffMap[date]||[]).map(s=>s.staffId===myStaffId?{...s,status:response,availableTime:response==='confirmed'?time:''}:s);var nm={...dayStaffMap,[date]:c};var na=assignments;if(response!=='confirmed'){var da={...(assignments[date]||{})};delete da[myStaffId];na={...assignments,[date]:da};setAssignments(na);}setDayStaffMap(nm);var label=response==='confirmed'?'出勤可能':response==='rejected'?'出勤不可':'保留';var nl=addLog('シフト返答: '+label,date,'calendar','',date);persist({dayStaffMap:nm,assignments:na,actionLogs:nl});};
  const respondLeave=(lid,status)=>{var nl2=leaveRequests.map(l=>l.id===lid?{...l,status:status,respondedBy:currentUser.id}:l);setLeaveRequests(nl2);var lv=leaveRequests.find(l=>l.id===lid);var updDsm=dayStaffMap;var updAsgn=assignments;if(status==='approved'&&lv){var ds=lv.date;var existing=(dayStaffMap[ds]||[]);var found=existing.find(function(s){return s.staffId===lv.staffId;});if(found){var r=setStatus(lv.staffId,'leave',ds);updDsm=r.nm;updAsgn=r.na;}else{var c=[...existing,{staffId:lv.staffId,status:'leave',availableTime:''}];updDsm={...dayStaffMap,[ds]:c};setDayStaffMap(updDsm);}}var nl=addLog('休暇'+(status==='approved'?'承認':'拒否'),(lv?sName(lv.staffId):'')+' '+(lv?lv.date:''),'calendar','',lv?lv.date:'');persist({leaveRequests:nl2,dayStaffMap:updDsm,assignments:updAsgn,actionLogs:nl});};
  const changeStaffStatus=(sid,newStatus,ds)=>{ds=ds||selDate;var r=setStatus(sid,newStatus,ds);var lbl=newStatus==='confirmed'?'確定':newStatus==='rejected'?'拒否':newStatus==='leave'?'休暇':'未確定';var nl=addLog('→'+lbl,sName(sid),'calendar','',ds);persist({dayStaffMap:r.nm,assignments:r.na,actionLogs:nl});setExpandedStaff(null);};

  var generatePrintFile=function(){
    if(!selDate) return;
    var ds=selDate;
    var disps=getDisps(ds);
    var da=getAssigns(ds);
    var rows=disps.map(function(disp){
      var loc=disp.location||'場所未定';
      var cust=cName(disp.customerId);
      var showCust=(cust!==loc&&cust!=='不明');
      var assigned=Object.entries(da).filter(function(e){return e[1]===disp.id;}).map(function(e){return e[0];});
      var names=assigned.map(function(sid){return sName(sid);}).join(', ');
      var time=disp.startTime||'';
      return{loc:loc,cust:showCust?cust:'',names:names||'(未割当)',time:time};
    });
    var lines=[];
    lines.push(ds+' 派遣一覧');
    lines.push('');
    rows.forEach(function(r,i){
      var label=r.loc;
      if(r.cust) label=label+'\uFF08'+r.cust+'\uFF09';
      lines.push(label+'\uFF1A'+r.names+(r.time?('    '+r.time):''));
      if(i<rows.length-1) lines.push('────────────────────────────────');
    });
    if(rows.length===0) lines.push('派遣なし');
    var html='<!DOCTYPE html><html><head><meta charset="utf-8"><title>'+ds+' 派遣一覧</title><style>body{font-family:"Noto Sans JP","Hiragino Sans",sans-serif;padding:24px;max-width:800px;margin:0 auto;font-size:14px;color:#1e293b;}h1{font-size:18px;border-bottom:2px solid #1e293b;padding-bottom:8px;margin-bottom:16px;}.row{display:flex;justify-content:space-between;align-items:flex-start;padding:10px 0;}.row-left{flex:1;min-width:0;}.loc{font-weight:700;font-size:15px;}.cust{color:#64748b;font-size:13px;}.names{margin-top:4px;font-size:13px;color:#334155;}.time{font-weight:700;font-size:14px;white-space:nowrap;margin-left:16px;color:#1e293b;}hr{border:none;border-top:1px solid #cbd5e1;margin:0;}@media print{body{padding:12px;}}</style></head><body>';
    html+='<h1>'+ds+' 派遣一覧</h1>';
    if(rows.length===0){html+='<p>派遣なし</p>';}
    rows.forEach(function(r,i){
      html+='<div class="row"><div class="row-left"><span class="loc">'+r.loc+'</span>';
      if(r.cust) html+=' <span class="cust">\uFF08'+r.cust+'\uFF09</span>';
      html+='<div class="names">'+r.names+'</div></div>';
      if(r.time) html+='<div class="time">'+r.time+'</div>';
      html+='</div>';
      if(i<rows.length-1) html+='<hr>';
    });
    html+='</body></html>';
    var w=window.open('','_blank');
    if(w){w.document.write(html);w.document.close();setTimeout(function(){w.print();},400);}
  };

  const saveUser=()=>{if(!userForm.username||!userForm.password)return;var nu=[...users,{id:ID(),...userForm}];setUsers(nu);var nl=addLog('ユーザー追加',userForm.username,'admin');persist({users:nu,actionLogs:nl});setShowUserForm(false);};
  const deleteUser=(id)=>{if(id===currentUser.id)return;var nu=users.filter(u=>u.id!==id);setUsers(nu);var nl=addLog('ユーザー削除','','admin');persist({users:nu,actionLogs:nl});};
  const toggleRole=(id)=>{if(!isSuper)return;var u=users.find(x=>x.id===id);if(!u)return;var r=['admin','superadmin','staff'];var next=r[(r.indexOf(u.role)+1)%3];var nu=users.map(x=>x.id===id?{...x,role:next}:x);setUsers(nu);persist({users:nu});};
  const openStaffAccount=(s)=>{var uname=(s.name||'').replace(/\s/g,'')||('staff'+s.id.slice(0,4));setUserForm({username:uname,password:'pass1234',displayName:s.name,role:'staff',staffId:s.id});setShowUserForm(true);};
  const saveEditUser=()=>{if(!editUserForm.username)return;var nu=users.map(u=>u.id===showEditUser?{...u,...editUserForm}:u);setUsers(nu);var nl=addLog('ログイン情報編集',editUserForm.username,'admin');persist({users:nu,actionLogs:nl});setShowEditUser(null);};
  const saveMyAccount=()=>{if(!editUserForm.username)return;var nu=users.map(u=>u.id===currentUser.id?{...u,...editUserForm}:u);setUsers(nu);setCurrentUser({...currentUser,...editUserForm});var nl=addLog('自身の情報編集','','calendar');persist({users:nu,actionLogs:nl});setShowMyAccount(false);};
  const addTagFn=()=>{if(!newTag.trim()||tagPool.includes(newTag.trim()))return;var n=[...tagPool,newTag.trim()];setTagPool(n);persist({tagPool:n});setNewTag('');};
  const removeTagFn=(t)=>{var n=tagPool.filter(x=>x!==t);setTagPool(n);persist({tagPool:n});};

  if(loading) return (<div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100vh',fontFamily:'"Noto Sans JP",sans-serif',color:'#64748b'}}>読み込み中...</div>);
  if(!currentUser) return (
    <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:'linear-gradient(135deg,#0f172a,#334155)',fontFamily:'"Noto Sans JP","Hiragino Sans",sans-serif',padding:mob?16:0}}>
      <div style={{background:'#fff',borderRadius:16,padding:mob?24:36,width:mob?'100%':360,maxWidth:360,boxShadow:'0 25px 60px rgba(0,0,0,.3)',boxSizing:'border-box'}}>
        <div style={{textAlign:'center',marginBottom:24}}><div style={{fontSize:mob?22:26,fontWeight:800,color:'#1e293b'}}>派遣管理</div><div style={{fontSize:12,color:'#94a3b8',marginTop:4}}>Dispatch Management System</div></div>
        <Input label="ユーザー名" value={loginForm.username} onChange={v=>setLoginForm(f=>({...f,username:v}))} onKeyDown={function(e){if(e.key==='Enter'){e.preventDefault();if(pwRef.current)pwRef.current.focus();}}}/>
        <Input label="パスワード" value={loginForm.password} onChange={v=>setLoginForm(f=>({...f,password:v}))} type="password" inputRef={pwRef} onKeyDown={function(e){if(e.key==='Enter'){e.preventDefault();handleLogin();}}}/>
        {loginError&&<div style={{color:'#ef4444',fontSize:11,marginBottom:8}}>{loginError}</div>}
        <Checkbox label="ログイン情報を保存" checked={rememberMe} onChange={setRememberMe}/>
        <Btn onClick={handleLogin} style={{width:'100%',marginTop:8,padding:'12px 0',fontSize:14}} color="#1e293b">ログイン</Btn>
        <div style={{fontSize:10,color:'#94a3b8',marginTop:14,textAlign:'center'}}>初期: admin / admin123</div>
      </div>
    </div>
  );

  var days=getDays(curMonth),dayNames=['日','月','火','水','木','金','土'];
  var monthStr=curMonth.getFullYear()+'年'+(curMonth.getMonth()+1)+'月';
  var prevM=function(){setCurMonth(new Date(curMonth.getFullYear(),curMonth.getMonth()-1,1));};
  var nextM=function(){setCurMonth(new Date(curMonth.getFullYear(),curMonth.getMonth()+1,1));};
  var dayDisps=selDate?getDisps(selDate):[];
  var dayStaffList=selDate?getStaff(selDate):[];
  var dayAssigns=selDate?getAssigns(selDate):{};
  var confirmed=dayStaffList.filter(s=>s.status==='confirmed');
  var pending=dayStaffList.filter(s=>s.status==='pending');
  var rejected=dayStaffList.filter(s=>s.status==='rejected');
  var onLeave=dayStaffList.filter(s=>s.status==='leave');
  var dayLeaveStaff=selDate?getLeaveForDate(selDate):[];
  var getDA=function(did){return Object.entries(dayAssigns).filter(function(e){return e[1]===did;}).map(function(e){return e[0];});};
  var selSum=selDate?getSummary(selDate):null;
  var myShifts=isStaffRole?Object.entries(dayStaffMap).filter(function(e){return e[1].some(function(s){return s.staffId===myStaffId;});}).map(function(e){return{date:e[0],entry:e[1].find(function(s){return s.staffId===myStaffId;})};}).sort(function(a,b){return a.date.localeCompare(b.date);}):[];
  var myLeaves=isStaffRole?leaveRequests.filter(l=>l.staffId===myStaffId):[];
  var myShiftMap={};myShifts.forEach(function(s){myShiftMap[s.date]=s.entry;});
  var myLeaveMap={};myLeaves.forEach(function(l){if(!myLeaveMap[l.date])myLeaveMap[l.date]=[];myLeaveMap[l.date].push(l);});
  var myPendingCount=myShifts.filter(function(s){return s.entry.status==='pending';}).length;
  var linkedIds=users.filter(u=>u.staffId).map(u=>u.staffId);
  var unlinkedStaff=staffList.filter(s=>!linkedIds.includes(s.id));
  var shiftMgrData=showShiftMgr?Object.entries(dayStaffMap).filter(function(e){return e[1].some(function(s){return s.staffId===showShiftMgr;});}).map(function(e){return{date:e[0],entry:e[1].find(function(s){return s.staffId===showShiftMgr;})};}).sort(function(a,b){return a.date.localeCompare(b.date);}):[];
  var shiftMgrMap={};shiftMgrData.forEach(function(s){shiftMgrMap[s.date]=s.entry;});
  var tabSt=function(t){return{padding:mob?'8px 10px':'9px 16px',cursor:'pointer',fontWeight:600,fontSize:mob?11:12,borderBottom:tab===t?'3px solid #3b82f6':'3px solid transparent',color:tab===t?'#1e293b':'#94a3b8',background:'none',border:'none',borderBottomStyle:'solid',fontFamily:'inherit',whiteSpace:'nowrap'};};
  var filteredCust=custFilter?customers.filter(c=>c.name.toLowerCase().includes(custFilter.toLowerCase())):customers;
  var filteredStaff=staffFilter?staffList.filter(s=>s.name.toLowerCase().includes(staffFilter.toLowerCase())||(s.tags||[]).some(t=>t.includes(staffFilter))):staffList;
  var filteredAdmin=adminFilter?users.filter(u=>(u.displayName||u.username).toLowerCase().includes(adminFilter.toLowerCase())):users;
  var staffLogs=isStaffRole?actionLogs.filter(function(l){return l.userId===currentUser.id;}):[];

  var staffChip=function(s,color){
    var st=staffList.find(function(x){return x.id===s.staffId;});
    var isExp=expandedStaff===s.staffId;
    var ia=!!dayAssigns[s.staffId];
    var reason=s.status==='leave'?getLeaveReason(s.staffId,selDate):'';
    return (
      <div key={s.staffId} style={{display:'inline-flex',flexDirection:'column',margin:1}}>
        <span onClick={function(){setExpandedStaff(isExp?null:s.staffId);}} style={{display:'inline-flex',alignItems:'center',gap:2,padding:'2px 7px',borderRadius:12,fontSize:10,fontWeight:600,cursor:'pointer',background:color+'22',color:color,border:'1px solid '+color+'44',opacity:ia?0.5:1}} title={reason?('理由: '+reason):''}>
          {st?st.name:'?'}
          {s.availableTime ? <span style={{fontSize:8,opacity:0.7}}>({s.availableTime})</span> : null}
          {ia ? <span style={{fontSize:7}}>割</span> : null}
          {reason ? <span style={{fontSize:7,opacity:0.7}}>({reason})</span> : null}
        </span>
        {isExp&&<div style={{position:'relative',zIndex:10,background:'#fff',border:'1px solid #e2e8f0',borderRadius:6,padding:4,boxShadow:'0 4px 12px rgba(0,0,0,.12)',marginTop:2,display:'flex',gap:2,flexWrap:'wrap'}}>
          <Btn small onClick={function(){changeStaffStatus(s.staffId,'confirmed');}} color="#16a34a">確定</Btn>
          <Btn small onClick={function(){changeStaffStatus(s.staffId,'pending');}} color="#f59e0b">未確定</Btn>
          <Btn small onClick={function(){changeStaffStatus(s.staffId,'rejected');}} color="#94a3b8">拒否</Btn>
          <Btn small onClick={function(){changeStaffStatus(s.staffId,'leave');}} color="#8b5cf6">休暇</Btn>
          <Btn small onClick={function(){removeStaffDay(s.staffId);setExpandedStaff(null);}} color="#ef4444">除外</Btn>
        </div>}
      </div>
    );
  };

  return (
    <div style={{minHeight:'100vh',background:'#f1f5f9',fontFamily:'"Noto Sans JP","Hiragino Sans",sans-serif'}}>
      <div style={{background:'#1e293b',color:'#fff',padding:mob?'8px 12px':'9px 18px',display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:mob?'wrap':'nowrap'}}>
        <div style={{display:'flex',alignItems:'center',gap:6}}>
          <span style={{fontSize:mob?14:17,fontWeight:800}}>派遣管理</span>
          <span style={{fontSize:9,background:'#334155',padding:'2px 8px',borderRadius:20,color:'#94a3b8'}}>{currentUser.role==='superadmin'?'最高管理者':currentUser.role==='admin'?'管理者':'スタッフ'}</span>
        </div>
        <div style={{display:'flex',alignItems:'center',gap:6}}>
          {isStaffRole&&<Btn small onClick={()=>{setEditUserForm({username:currentUser.username,password:currentUser.password,displayName:currentUser.displayName||''});setShowMyAccount(true);}} color="#475569">アカウント設定</Btn>}
          {!mob&&<span style={{fontSize:11,color:'#94a3b8'}}>{currentUser.displayName||currentUser.username}</span>}
          <Btn small onClick={()=>setCurrentUser(null)} color="#475569">ログアウト</Btn>
        </div>
      </div>
      <div style={{background:'#fff',borderBottom:'1px solid #e2e8f0',display:'flex',paddingLeft:mob?8:16,overflowX:'auto',WebkitOverflowScrolling:'touch'}}>
        <button style={tabSt('calendar')} onClick={()=>setTab('calendar')}>カレンダー</button>
        {isAdmin&&<button style={tabSt('customers')} onClick={()=>setTab('customers')}>顧客管理</button>}
        {isAdmin&&<button style={tabSt('staff')} onClick={()=>setTab('staff')}>スタッフ管理</button>}
        {(isAdmin||isStaffRole)&&<button style={tabSt('logs')} onClick={()=>setTab('logs')}>行動ログ</button>}
        {isSuper&&<button style={tabSt('admin')} onClick={()=>setTab('admin')}>権限管理</button>}
      </div>
      <div style={{padding:mob?'8px 8px':'10px 14px'}}>

      {isStaffRole&&tab==='calendar'&&(
        <div style={{maxWidth:860,margin:'0 auto'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:10}}>
            <div style={{display:'flex',alignItems:'center',gap:10}}><Btn onClick={prevM} color="#475569" small>◀</Btn><span style={{fontSize:18,fontWeight:800}}>{monthStr}</span><Btn onClick={nextM} color="#475569" small>▶</Btn></div>
            {myPendingCount>0&&<span style={{fontSize:11,fontWeight:700,color:'#d97706',background:'#fffbeb',padding:'4px 10px',borderRadius:20,border:'1px solid #fde68a'}}>未返答 {myPendingCount}件</span>}
          </div>
          <div style={{display:'flex',gap:10,marginBottom:8,flexWrap:'wrap'}}>{[['確定','#16a34a','#f0fdf4'],['未返答','#d97706','#fffbeb'],['拒否','#94a3b8','#f8fafc'],['休暇','#8b5cf6','#f5f3ff']].map(function(arr){return (<div key={arr[0]} style={{display:'flex',alignItems:'center',gap:4,fontSize:10,color:arr[1]}}><span style={{width:10,height:10,borderRadius:3,background:arr[2],border:'2px solid '+arr[1],display:'inline-block'}}></span><span style={{fontWeight:600}}>{arr[0]}</span></div>);})}</div>
          <div style={{background:'#fff',borderRadius:12,border:'1px solid #e2e8f0',overflow:'hidden',boxShadow:'0 2px 8px rgba(0,0,0,.06)'}}>
            <div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)'}}>
              {dayNames.map(function(d,i){return (<div key={i} style={{textAlign:'center',padding:'8px 0',fontSize:11,fontWeight:700,color:i===0?'#ef4444':i===6?'#3b82f6':'#64748b',background:'#f8fafc',borderBottom:'1px solid #e2e8f0'}}>{d}</div>);})}
              {days.map(function(day,i){
                if(!day) return (<div key={'e'+i} style={{background:'#fafbfc',borderBottom:'1px solid #f1f5f9',borderRight:'1px solid #f1f5f9',minHeight:90}}/>);
                var ds=fmt(day),shift=myShiftMap[ds],leave=myLeaveMap[ds],isToday=fmt(new Date())===ds,isSel=selDate===ds;
                var bg='#fff';if(shift){if(shift.status==='confirmed')bg='#f0fdf4';else if(shift.status==='pending')bg='#fffbeb';else bg='#f8fafc';}
                return (<div key={ds} onClick={function(){setSelDate(isSel?null:ds);}} style={{minHeight:90,padding:4,cursor:'pointer',background:bg,borderBottom:'1px solid #f1f5f9',borderRight:'1px solid #f1f5f9',outline:isSel?'2px solid #3b82f6':isToday?'2px solid #f59e0b':'none',outlineOffset:-2}}>
                  <div style={{fontSize:13,fontWeight:isToday?800:600,color:isToday?'#fff':day.getDay()===0?'#ef4444':day.getDay()===6?'#3b82f6':'#334155',background:isToday?'#f59e0b':'none',borderRadius:20,padding:isToday?'0 6px':'0',display:'inline-block',lineHeight:isToday?'22px':'normal',marginBottom:2}}>{day.getDate()}</div>
                  {shift&&shift.status==='confirmed'&&<div style={{background:'#dcfce7',border:'1px solid #86efac',borderRadius:5,padding:'2px 5px',marginBottom:2}}><div style={{fontSize:10,fontWeight:700,color:'#16a34a'}}>✔出勤</div>{shift.availableTime&&<div style={{fontSize:9,color:'#15803d'}}>{shift.availableTime}</div>}</div>}
                  {shift&&shift.status==='pending'&&<div style={{background:'#fef3c7',border:'1px solid #fde68a',borderRadius:5,padding:'2px 5px',marginBottom:2}}><div style={{fontSize:10,fontWeight:700,color:'#d97706'}}>⏳要返答</div></div>}
                  {shift&&shift.status==='rejected'&&<div style={{background:'#f1f5f9',borderRadius:5,padding:'2px 5px',marginBottom:2}}><div style={{fontSize:10,fontWeight:600,color:'#94a3b8'}}>✕不可</div></div>}
                  {leave&&leave.map(function(l){return (<div key={l.id} style={{background:'#ede9fe',borderRadius:5,padding:'2px 5px',marginBottom:1}}><div style={{fontSize:9,fontWeight:600,color:l.status==='approved'?'#7c3aed':'#a855f7'}}>{l.status==='approved'?'🏖休暇':'🏖申請中'}</div></div>);})}
                </div>);
              })}
            </div>
          </div>
          {selDate&&<div style={{marginTop:12,background:'#fff',borderRadius:12,border:'1px solid #e2e8f0',boxShadow:'0 4px 12px rgba(0,0,0,.06)',overflow:'hidden'}}>
            <div style={{background:'#1e293b',color:'#fff',padding:'10px 16px',display:'flex',justifyContent:'space-between',alignItems:'center'}}><span style={{fontWeight:700,fontSize:14}}>{selDate} の詳細</span><button onClick={function(){setSelDate(null);}} style={{background:'none',border:'none',color:'#94a3b8',cursor:'pointer',fontSize:16}}>✕</button></div>
            <div style={{padding:16}}>
              {myShiftMap[selDate]&&myShiftMap[selDate].status==='pending'&&<StaffResponseCard date={selDate} onRespond={respondShift}/>}
              {myShiftMap[selDate]&&myShiftMap[selDate].status==='confirmed'&&<div style={{background:'#f0fdf4',border:'1px solid #bbf7d0',borderRadius:10,padding:16,display:'flex',gap:8,alignItems:'center'}}><span style={{fontSize:24}}>✔</span><div><div style={{fontSize:15,fontWeight:700,color:'#16a34a'}}>出勤確定</div><div style={{fontSize:12,color:'#15803d'}}>時間: {myShiftMap[selDate].availableTime||'未設定'}</div></div></div>}
              {myShiftMap[selDate]&&myShiftMap[selDate].status==='rejected'&&<div style={{background:'#f8fafc',border:'1px solid #e2e8f0',borderRadius:10,padding:16}}><div style={{display:'flex',gap:8,alignItems:'center'}}><span style={{fontSize:24}}>✕</span><div style={{fontSize:15,fontWeight:700,color:'#94a3b8'}}>出勤不可</div></div><div style={{marginTop:8}}><Btn small onClick={function(){respondShift(selDate,'pending');}} color="#f59e0b">保留に戻す</Btn></div></div>}
              {myLeaveMap[selDate]&&myLeaveMap[selDate].map(function(l){return (<div key={l.id} style={{marginTop:10,background:l.status==='approved'?'#f5f3ff':'#fffbeb',border:'1px solid',borderColor:l.status==='approved'?'#c4b5fd':'#fde68a',borderRadius:10,padding:14}}><div style={{fontSize:13,fontWeight:700,color:l.status==='approved'?'#7c3aed':'#d97706'}}>{l.status==='approved'?'🏖 休暇承認済':'🏖 休暇申請中'}</div>{l.reason&&<div style={{fontSize:12,color:'#64748b',marginTop:2}}>理由: {l.reason}</div>}</div>);})}
              {!myShiftMap[selDate]&&!(myLeaveMap[selDate]&&myLeaveMap[selDate].length>0)&&<div style={{textAlign:'center',padding:12,color:'#94a3b8',fontSize:13}}>予定なし</div>}
              <InlineLeaveForm date={selDate} hasExisting={!!(myLeaveMap[selDate]&&myLeaveMap[selDate].some(function(l){return l.status!=='rejected';}))} onSubmit={function(reason){var nl2=[...leaveRequests,{id:ID(),staffId:myStaffId,date:selDate,reason:reason,status:'pending'}];setLeaveRequests(nl2);var nl=addLog('休暇申請',selDate,'calendar','',selDate);persist({leaveRequests:nl2,actionLogs:nl});}}/>
            </div>
          </div>}
        </div>
      )}

      {isAdmin&&tab==='calendar'&&(
        <div style={{display:'flex',flexDirection:mob?'column':'row',gap:12,alignItems:'flex-start'}}>
          <div style={{width:mob?'100%':selDate?300:'100%',flexShrink:0}}>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:8}}><Btn onClick={prevM} color="#475569" small>◀</Btn><span style={{fontSize:mob?14:selDate?14:18,fontWeight:700}}>{monthStr}</span><Btn onClick={nextM} color="#475569" small>▶</Btn></div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:1}}>
              {dayNames.map(function(d,i){return (<div key={i} style={{textAlign:'center',padding:'3px 0',fontSize:mob?9:10,fontWeight:700,color:i===0?'#ef4444':i===6?'#3b82f6':'#64748b',background:'#e2e8f0',borderRadius:3}}>{d}</div>);})}
              {days.map(function(day,i){
                if(!day) return (<div key={'e'+i} style={{background:'#f8fafc',borderRadius:3,minHeight:mob?40:selDate?52:82}}/>);
                var ds=fmt(day),sum=getSummary(ds),isSel=selDate===ds,isT=fmt(new Date())===ds;
                var compact=mob||!!selDate;
                return (<div key={ds} onClick={function(){selectDate(ds);}} style={{background:isSel?'#dbeafe':'#fff',border:isSel?'2px solid #3b82f6':isT?'2px solid #f59e0b':'1px solid #e2e8f0',borderRadius:4,padding:compact?2:5,minHeight:mob?40:selDate?52:82,cursor:'pointer',overflow:'hidden'}}>
                  <div style={{fontSize:compact?10:14,fontWeight:800,color:day.getDay()===0?'#ef4444':day.getDay()===6?'#3b82f6':'#334155',marginBottom:1}}>{day.getDate()}</div>
                  {sum.dispCount>0&&<div style={{fontSize:compact?7:11,lineHeight:1.4,fontWeight:600}}><div style={{color:'#1e293b'}}>必{compact?'':' '}<b style={{fontSize:compact?8:13}}>{sum.required}</b></div><div style={{color:'#16a34a'}}>確{compact?'':' '}<b style={{fontSize:compact?8:13}}>{sum.confirmed}</b></div>{!compact&&<div style={{color:'#f59e0b'}}>未確定 <b style={{fontSize:13}}>{sum.pending}</b></div>}{sum.shortage>0&&<div style={{color:'#ef4444'}}>不足 <b>{sum.shortage}</b></div>}</div>}
                </div>);
              })}
            </div>
            {leaveRequests.filter(l=>l.status==='pending').length>0&&<div style={{marginTop:12,background:'#fffbeb',border:'1px solid #fde68a',borderRadius:8,padding:mob?8:10}}><div style={{fontSize:11,fontWeight:700,color:'#d97706',marginBottom:6}}>📝 休暇申請（未処理）</div>{leaveRequests.filter(l=>l.status==='pending').map(function(l){return (<div key={l.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'4px 6px',marginBottom:3,fontSize:mob?10:11,background:'#fff',borderRadius:5,border:'1px solid #fde68a',gap:4,flexWrap:mob?'wrap':'nowrap'}}><div style={{flex:1,minWidth:0}}><b>{sName(l.staffId)}</b> {l.date}{l.reason ? <span style={{color:'#64748b',marginLeft:4}}>({l.reason})</span> : null}</div><div style={{display:'flex',gap:3,flexShrink:0}}><Btn small onClick={function(){respondLeave(l.id,'approved');}} color="#16a34a">承認</Btn><Btn small onClick={function(){respondLeave(l.id,'rejected');}} color="#ef4444">拒否</Btn></div></div>);})}</div>}
          </div>
          {selDate&&(mob ?
            <div ref={detailRef} style={{position:'fixed',inset:0,zIndex:900,background:'#fff',display:'flex',flexDirection:'column'}}>
              <div style={{background:'#1e293b',color:'#fff',padding:'10px 14px',display:'flex',justifyContent:'space-between',alignItems:'center',flexShrink:0}}>
                <span style={{fontWeight:700,fontSize:14}}>{selDate}</span>
                <div style={{display:'flex',gap:6,alignItems:'center'}}>
                  <Btn small onClick={function(){generatePrintFile();}} color="#6366f1">📄印刷用</Btn>
                  <button onClick={function(){setSelDate(null);}} style={{background:'none',border:'none',color:'#94a3b8',cursor:'pointer',fontSize:20,padding:0}}>✕</button>
                </div>
              </div>
              <div style={{overflowY:'auto',flex:1,padding:'10px 12px',WebkitOverflowScrolling:'touch'}}>
                {selSum&&<div style={{display:'flex',gap:4,marginBottom:10,flexWrap:'wrap'}}>{[['必要',selSum.required,'#1e293b'],['確定',selSum.confirmed,'#16a34a'],['未確定',selSum.pending,'#f59e0b'],['不足',selSum.shortage,'#ef4444']].map(function(arr){return (<div key={arr[0]} style={{flex:'1 0 22%',textAlign:'center',padding:'4px 2px',background:arr[2]+'11',borderRadius:8,border:'1px solid '+arr[2]+'33'}}><div style={{fontSize:8,color:arr[2],fontWeight:600}}>{arr[0]}</div><div style={{fontSize:16,fontWeight:800,color:arr[2]}}>{arr[1]}</div></div>);})}</div>}
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}><h3 style={{margin:0,fontSize:13,fontWeight:700}}>派遣内容</h3><Btn small onClick={function(){openDispForm();}} color="#16a34a">＋追加</Btn></div>
                {dayDisps.length===0&&<div style={{color:'#94a3b8',fontSize:12,textAlign:'center',padding:14}}>なし</div>}
                {dayDisps.map(function(disp){var assigned=getDA(disp.id),isFull=assigned.length>=Number(disp.requiredCount);return (
                  <div key={disp.id} style={{border:'1px solid',borderColor:isFull?'#86efac':'#e2e8f0',borderRadius:8,padding:10,marginBottom:8,background:isFull?'#f0fdf4':'#fafbfc'}}>
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:4}}>
                      <div><div style={{fontWeight:800,fontSize:15,color:'#1e293b'}}>{disp.location||'場所未定'}</div><div style={{fontSize:11,color:'#64748b'}}>{cName(disp.customerId)}</div></div>
                      <div style={{display:'flex',gap:3}}><Btn small onClick={function(){openDispForm(disp);}} color="#f59e0b">編集</Btn><DeleteBtn onConfirm={function(){deleteDisp(disp.id);}}/></div>
                    </div>
                    <div style={{fontSize:10,color:'#64748b',display:'flex',gap:8,flexWrap:'wrap',marginBottom:4}}><span>⏰{disp.startTime||'未定'}</span><span>👥{disp.requiredCount}人</span>{disp.isSuper&&<span style={{color:'#a855f7',fontWeight:600}}>スーパー</span>}{disp.isNormal&&<span style={{color:'#3b82f6',fontWeight:600}}>普通</span>}{disp.isLocal&&<span style={{color:'#f97316',fontWeight:600}}>地元</span>}</div>
                    <div style={{fontSize:11,fontWeight:700,color:isFull?'#16a34a':'#475569',marginTop:6,marginBottom:3}}>{isFull?'✔':''}割当({assigned.length}/{disp.requiredCount}){isFull?' 完了':''}</div>
                    <div style={{display:'flex',flexWrap:'wrap',gap:3}}>{assigned.map(function(sid){var st=staffList.find(function(x){return x.id===sid;});var ng=st?hasNg(st.tags,disp):false;return (<span key={sid} onClick={function(){assignToDisp(sid,disp.id);}} style={{padding:'2px 8px',borderRadius:20,fontSize:10,fontWeight:600,background:ng?'#fecaca':'#e2e8f0',color:ng?'#dc2626':'#334155',cursor:'pointer'}}>{st?st.name:'?'}{ng?'⚠️':''}<span style={{opacity:0.4,marginLeft:2}}>×</span></span>);})}</div>
                    {!isFull&&confirmed.length>0&&<div style={{marginTop:4}}><div style={{fontSize:9,color:'#94a3b8',marginBottom:2}}>割当可能:</div><div style={{display:'flex',flexWrap:'wrap',gap:2}}>{confirmed.filter(s=>!dayAssigns[s.staffId]).map(function(s){var st=staffList.find(function(x){return x.id===s.staffId;});return (<span key={s.staffId} onClick={function(){assignToDisp(s.staffId,disp.id);}} style={{padding:'2px 7px',borderRadius:14,fontSize:9,cursor:'pointer',background:'#dbeafe',color:'#2563eb',fontWeight:600}}>{st?st.name:'?'}</span>);})}</div></div>}
                  </div>);})}
                <div style={{background:'#f8fafc',borderRadius:10,padding:10,border:'1px solid #e2e8f0',marginTop:8}}>
                  <h3 style={{margin:'0 0 6px',fontSize:12,fontWeight:700}}>当日スタッフ</h3>
                  <div style={{marginBottom:8}}><SearchSelect items={staffList.filter(s=>!dayStaffList.find(function(ds){return ds.staffId===s.id;})).map(s=>({id:s.id,label:s.name,searchText:s.name+' '+(s.tags||[]).join(' ')}))} value="" onChange={function(sid){if(sid){var nm=addStaffDay(sid,'pending');var nl=addLog('スタッフ追加',sName(sid),'calendar','',selDate);persist({dayStaffMap:nm,actionLogs:nl});}}} placeholder="＋追加..."/></div>
                  <div style={{fontSize:8,color:'#94a3b8',marginBottom:4}}>タップで操作</div>
                  <Sec label="確定" color="#16a34a" count={confirmed.length}><div style={{display:'flex',flexWrap:'wrap',gap:1}}>{confirmed.map(function(s){return staffChip(s,'#16a34a');})}</div></Sec>
                  <Sec label="未確定" color="#f59e0b" count={pending.length}><div style={{display:'flex',flexWrap:'wrap',gap:1}}>{pending.map(function(s){return staffChip(s,'#d97706');})}</div></Sec>
                  <Sec label="拒否" color="#94a3b8" count={rejected.length}><div style={{display:'flex',flexWrap:'wrap',gap:1}}>{rejected.map(function(s){return staffChip(s,'#94a3b8');})}</div></Sec>
                  <Sec label="休暇" color="#8b5cf6" count={onLeave.length}><div style={{display:'flex',flexWrap:'wrap',gap:1}}>{onLeave.map(function(s){return staffChip(s,'#8b5cf6');})}</div></Sec>
                </div>
              </div>
            </div>
          : <div ref={detailRef} style={{flex:1,minWidth:0,background:'#fff',borderRadius:12,boxShadow:'0 4px 16px rgba(0,0,0,.08)',overflow:'hidden',display:'flex',flexDirection:'column',maxHeight:'calc(100vh - 110px)'}}>
            <div style={{background:'#1e293b',color:'#fff',padding:'10px 18px',display:'flex',justifyContent:'space-between',alignItems:'center',flexShrink:0}}>
              <span style={{fontWeight:700,fontSize:15}}>{selDate} 詳細</span>
              <div style={{display:'flex',gap:6,alignItems:'center'}}>
                <Btn small onClick={function(){generatePrintFile();}} color="#6366f1">📄印刷用</Btn>
                <button onClick={function(){setSelDate(null);}} style={{background:'none',border:'none',color:'#94a3b8',cursor:'pointer',fontSize:18}}>✕</button>
              </div>
            </div>
            <div style={{overflowY:'auto',flex:1,padding:'14px 18px'}}>
              {selSum&&<div style={{display:'flex',gap:6,marginBottom:14}}>{[['必要',selSum.required,'#1e293b'],['確定',selSum.confirmed,'#16a34a'],['未確定',selSum.pending,'#f59e0b'],['不足',selSum.shortage,'#ef4444']].map(function(arr){return (<div key={arr[0]} style={{flex:1,textAlign:'center',padding:'5px 2px',background:arr[2]+'11',borderRadius:8,border:'1px solid '+arr[2]+'33'}}><div style={{fontSize:9,color:arr[2],fontWeight:600}}>{arr[0]}</div><div style={{fontSize:18,fontWeight:800,color:arr[2]}}>{arr[1]}</div></div>);})}</div>}
              <div style={{display:'flex',gap:14,alignItems:'flex-start'}}>
                <div style={{flex:'1.3 1 0',minWidth:0}}>
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}><h3 style={{margin:0,fontSize:13,fontWeight:700}}>派遣内容</h3><Btn small onClick={function(){openDispForm();}} color="#16a34a">＋追加</Btn></div>
                  {dayDisps.length===0&&<div style={{color:'#94a3b8',fontSize:12,textAlign:'center',padding:14}}>なし</div>}
                  {dayDisps.map(function(disp){var assigned=getDA(disp.id),isFull=assigned.length>=Number(disp.requiredCount);return (
                    <div key={disp.id} style={{border:'1px solid',borderColor:isFull?'#86efac':'#e2e8f0',borderRadius:8,padding:10,marginBottom:8,background:isFull?'#f0fdf4':'#fafbfc'}}>
                      <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:4}}>
                        <div><div style={{fontWeight:800,fontSize:16,color:'#1e293b'}}>{disp.location||'場所未定'}</div><div style={{fontSize:11,color:'#64748b'}}>{cName(disp.customerId)}</div></div>
                        <div style={{display:'flex',gap:3}}><Btn small onClick={function(){openDispForm(disp);}} color="#f59e0b">編集</Btn><DeleteBtn onConfirm={function(){deleteDisp(disp.id);}}/></div>
                      </div>
                      <div style={{fontSize:10,color:'#64748b',display:'flex',gap:8,flexWrap:'wrap',marginBottom:4}}><span>⏰{disp.startTime||'未定'}</span><span>👥{disp.requiredCount}人</span>{disp.isSuper&&<span style={{color:'#a855f7',fontWeight:600}}>スーパー</span>}{disp.isNormal&&<span style={{color:'#3b82f6',fontWeight:600}}>普通</span>}{disp.isLocal&&<span style={{color:'#f97316',fontWeight:600}}>地元</span>}</div>
                      <div style={{fontSize:11,fontWeight:700,color:isFull?'#16a34a':'#475569',marginTop:6,marginBottom:3}}>{isFull?'✔':''}割当({assigned.length}/{disp.requiredCount}){isFull?' 完了':''}</div>
                      <div style={{display:'flex',flexWrap:'wrap',gap:3}}>{assigned.map(function(sid){var st=staffList.find(function(x){return x.id===sid;});var ng=st?hasNg(st.tags,disp):false;return (<span key={sid} onClick={function(){assignToDisp(sid,disp.id);}} style={{padding:'2px 8px',borderRadius:20,fontSize:10,fontWeight:600,background:ng?'#fecaca':'#e2e8f0',color:ng?'#dc2626':'#334155',cursor:'pointer'}}>{st?st.name:'?'}{ng?'⚠️':''}<span style={{opacity:0.4,marginLeft:2}}>×</span></span>);})}</div>
                      {!isFull&&confirmed.length>0&&<div style={{marginTop:4}}><div style={{fontSize:9,color:'#94a3b8',marginBottom:2}}>割当可能:</div><div style={{display:'flex',flexWrap:'wrap',gap:2}}>{confirmed.filter(s=>!dayAssigns[s.staffId]).map(function(s){var st=staffList.find(function(x){return x.id===s.staffId;});return (<span key={s.staffId} onClick={function(){assignToDisp(s.staffId,disp.id);}} style={{padding:'2px 7px',borderRadius:14,fontSize:9,cursor:'pointer',background:'#dbeafe',color:'#2563eb',fontWeight:600}}>{st?st.name:'?'}</span>);})}</div></div>}
                    </div>);})}
                </div>
                <div style={{flex:'1 1 0',minWidth:0,background:'#f8fafc',borderRadius:10,padding:10,border:'1px solid #e2e8f0'}}>
                  <h3 style={{margin:'0 0 6px',fontSize:12,fontWeight:700}}>当日スタッフ</h3>
                  <div style={{marginBottom:8}}>
                    <SearchSelect items={staffList.filter(s=>!dayStaffList.find(function(ds){return ds.staffId===s.id;})).map(s=>({id:s.id,label:s.name,searchText:s.name+' '+(s.tags||[]).join(' ')}))} value="" onChange={function(sid){if(sid){var nm=addStaffDay(sid,'pending');var nl=addLog('スタッフ追加',sName(sid),'calendar','',selDate);persist({dayStaffMap:nm,actionLogs:nl});}}} placeholder="＋追加..."/>
                  </div>
                  <div style={{fontSize:8,color:'#94a3b8',marginBottom:4}}>クリックで操作</div>
                  <Sec label="確定" color="#16a34a" count={confirmed.length}><div style={{display:'flex',flexWrap:'wrap',gap:1}}>{confirmed.map(function(s){return staffChip(s,'#16a34a');})}</div></Sec>
                  <Sec label="未確定" color="#f59e0b" count={pending.length}><div style={{display:'flex',flexWrap:'wrap',gap:1}}>{pending.map(function(s){return staffChip(s,'#d97706');})}</div></Sec>
                  <Sec label="拒否" color="#94a3b8" count={rejected.length}><div style={{display:'flex',flexWrap:'wrap',gap:1}}>{rejected.map(function(s){return staffChip(s,'#94a3b8');})}</div></Sec>
                  <Sec label="休暇" color="#8b5cf6" count={onLeave.length}><div style={{display:'flex',flexWrap:'wrap',gap:1}}>{onLeave.map(function(s){return staffChip(s,'#8b5cf6');})}</div></Sec>
                </div>
              </div>
            </div>
          </div>)}
        </div>
      )}

      {isAdmin&&tab==='customers'&&(
        <div style={{maxWidth:900,margin:'0 auto'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:10}}><h2 style={{margin:0,fontSize:17,fontWeight:700}}>顧客管理</h2><Btn onClick={function(){setEditCust(null);setCustForm({name:'',phone:'',favoriteLocation:'未設定',favoriteStaff:'未設定',isLocal:false});setShowCustForm(true);}} color="#16a34a">＋追加</Btn></div>
          <FilterBar value={custFilter} onChange={setCustFilter} placeholder="顧客名で検索..."/>
          {filteredCust.length===0&&<div style={{color:'#94a3b8',textAlign:'center',padding:30}}>なし</div>}
          {filteredCust.map(function(c){return (<div key={c.id} style={{background:'#fff',borderRadius:8,padding:mob?10:14,marginBottom:8,border:'1px solid #e2e8f0',display:'flex',flexDirection:mob?'column':'row',justifyContent:'space-between',alignItems:mob?'stretch':'flex-start',gap:mob?6:0}}><div><div style={{fontSize:mob?14:15,fontWeight:700,marginBottom:3}}>{c.name}</div><div style={{fontSize:mob?10:11,color:'#64748b',display:'flex',gap:mob?8:14,flexWrap:'wrap'}}><span>📞{c.phone||'未設定'}</span><span>📍{c.favoriteLocation||'未設定'}</span><span>⭐{c.favoriteStaff||'未設定'}</span></div></div><div style={{display:'flex',gap:4}}><Btn small onClick={function(){setEditCust(c);setCustForm({name:c.name,phone:c.phone,favoriteLocation:c.favoriteLocation,favoriteStaff:c.favoriteStaff,isLocal:c.isLocal});setShowCustForm(true);}} color="#f59e0b">編集</Btn><DeleteBtn onConfirm={function(){deleteCust(c.id);}}/></div></div>);})}
        </div>
      )}

      {isAdmin&&tab==='staff'&&(
        <div style={{maxWidth:1000,margin:'0 auto'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:10}}><h2 style={{margin:0,fontSize:17,fontWeight:700}}>スタッフ管理</h2><div style={{display:'flex',gap:6}}><Btn onClick={function(){setShowTagEditor(true);}} color="#6366f1" small>タグ編集</Btn><Btn onClick={function(){setEditStaff(null);setStaffForm({name:'',phone:'',email:'',line:'',birthDate:'',tags:[],ngCoworkers:[]});setShowStaffForm(true);}} color="#16a34a">＋追加</Btn></div></div>
          <FilterBar value={staffFilter} onChange={setStaffFilter} placeholder="スタッフ名・タグで検索..."/>
          {filteredStaff.map(function(s){return (<div key={s.id} style={{background:'#fff',borderRadius:8,padding:mob?10:14,marginBottom:8,border:'1px solid #e2e8f0'}}>
            <div style={{display:'flex',flexDirection:mob?'column':'row',justifyContent:'space-between',alignItems:mob?'stretch':'flex-start',gap:mob?8:0}}>
              <div style={{flex:1}}>
                <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4}}><span style={{fontSize:mob?14:15,fontWeight:700}}>{s.name}</span>{s.birthDate&&<span style={{fontSize:11,color:'#64748b',background:'#f1f5f9',padding:'1px 7px',borderRadius:10}}>{age(s.birthDate)}歳</span>}</div>
                <div style={{fontSize:mob?10:11,color:'#64748b',display:'flex',gap:mob?8:12,flexWrap:'wrap',marginBottom:4}}><span>📞{s.phone||'未設定'}</span><span>✉️{s.email||'未設定'}</span></div>
                <div style={{display:'flex',flexWrap:'wrap',gap:2}}>{(s.tags||[]).map(function(t){return (<span key={t} style={{padding:'1px 7px',borderRadius:14,fontSize:9,fontWeight:600,background:t.includes('NG')?'#fee2e2':'#dbeafe',color:t.includes('NG')?'#dc2626':'#2563eb'}}>{t}</span>);})}</div>
              </div>
              <div style={{display:'flex',gap:4,flexShrink:0,flexWrap:'wrap'}}>
                <Btn small onClick={function(){setShowShiftMgr(s.id);setShiftReqDates([]);setShiftMonth(new Date());}} color="#3b82f6">シフト管理</Btn>
                <Btn small onClick={function(){setEditStaff(s);setStaffForm({name:s.name,phone:s.phone,email:s.email,line:s.line,birthDate:s.birthDate,tags:s.tags||[],ngCoworkers:s.ngCoworkers||[]});setShowStaffForm(true);}} color="#f59e0b">編集</Btn>
                <DeleteBtn onConfirm={function(){deleteStaffFn(s.id);}}/>
              </div>
            </div>
          </div>);})}
        </div>
      )}

      {tab==='logs'&&(
        <div style={{maxWidth:1000,margin:'0 auto'}}>
          <h2 style={{margin:'0 0 10px',fontSize:17,fontWeight:700}}>行動ログ</h2>
          {isAdmin&&<div style={{display:'flex',gap:8,marginBottom:12,flexWrap:'wrap',alignItems:'center'}}>
            <select value={logFilter.role} onChange={e=>setLogFilter({role:e.target.value,userId:''})} style={{padding:'5px 8px',fontSize:11,borderRadius:6,border:'1px solid #cbd5e1',fontFamily:'inherit'}}><option value="">全権限</option><option value="staff">スタッフ</option><option value="admin">管理者</option><option value="superadmin">最高管理者</option></select>
            <div style={{minWidth:200}}><SearchSelect items={users.filter(u=>!logFilter.role||u.role===logFilter.role).map(u=>({id:u.id,label:u.displayName||u.username,searchText:(u.displayName||'')+' '+u.username}))} value={logFilter.userId} onChange={function(v){setLogFilter(function(f){return{...f,userId:v};});}} placeholder="ユーザー検索..."/></div>
          </div>}
          {isStaffRole&&<div style={{fontSize:12,color:'#64748b',marginBottom:10}}>自身のシフト・アカウント関連ログ</div>}
          <div style={{background:'#fff',borderRadius:8,border:'1px solid #e2e8f0',overflow:'hidden'}}>
            {(isStaffRole?staffLogs:actionLogs.filter(l=>(!logFilter.role||l.userRole===logFilter.role)&&(!logFilter.userId||l.userId===logFilter.userId))).slice(0,100).map(function(l){var canNav=isAdmin&&(l.targetTab||l.targetDate);return (<div key={l.id} onClick={canNav?function(){navigateLog(l);}:undefined} style={{display:'flex',gap:mob?4:10,padding:mob?'6px 8px':'8px 14px',borderBottom:'1px solid #f1f5f9',fontSize:mob?9:11,alignItems:mob?'flex-start':'center',flexWrap:mob?'wrap':'nowrap',cursor:canNav?'pointer':'default',transition:'background .1s'}} onMouseEnter={canNav?function(e){e.currentTarget.style.background='#f1f5f9';}:undefined} onMouseLeave={canNav?function(e){e.currentTarget.style.background='';}:undefined}>
              <span style={{fontSize:mob?8:9,color:'#94a3b8',whiteSpace:'nowrap',minWidth:mob?60:90}}>{fmtTime(l.timestamp)}</span>
              {!mob&&<span style={{padding:'1px 6px',borderRadius:10,fontSize:9,fontWeight:600,background:l.userRole==='superadmin'?'#fef3c7':l.userRole==='admin'?'#dbeafe':'#f0fdf4',color:l.userRole==='superadmin'?'#d97706':l.userRole==='admin'?'#2563eb':'#16a34a',whiteSpace:'nowrap'}}>{l.userRole==='superadmin'?'最高管理者':l.userRole==='admin'?'管理者':'スタッフ'}</span>}
              <span style={{color:'#3b82f6',fontWeight:600,whiteSpace:'nowrap'}}>{l.action}</span>
              <span style={{color:'#64748b',flex:1,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{l.details}</span>
              {canNav&&<span style={{fontSize:mob?8:9,color:'#94a3b8',flexShrink:0}}>→</span>}
            </div>);})}
            {(isStaffRole?staffLogs:actionLogs).length===0&&<div style={{padding:20,textAlign:'center',color:'#94a3b8'}}>ログなし</div>}
          </div>
        </div>
      )}

      {isSuper&&tab==='admin'&&(
        <div style={{maxWidth:700,margin:'0 auto'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:10}}><h2 style={{margin:0,fontSize:17,fontWeight:700}}>権限管理</h2><Btn onClick={function(){setUserForm({username:'',password:'',displayName:'',role:'admin',staffId:''});setShowUserForm(true);}} color="#16a34a">＋追加</Btn></div>
          <FilterBar value={adminFilter} onChange={setAdminFilter} placeholder="ユーザー名で検索..."/>
          {unlinkedStaff.length>0&&<div style={{background:'#fffbeb',border:'1px solid #fde68a',borderRadius:10,padding:14,marginBottom:14}}><div style={{fontSize:13,fontWeight:700,color:'#d97706',marginBottom:8}}>アカウント未作成 ({unlinkedStaff.length}名)</div>{unlinkedStaff.map(function(s){return (<div key={s.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'6px 10px',marginBottom:4,borderRadius:6,background:'#fff',border:'1px solid #fde68a'}}><span style={{fontWeight:700,fontSize:13}}>{s.name}</span><Btn small onClick={function(){openStaffAccount(s);}} color="#3b82f6">アカウント作成</Btn></div>);})}</div>}
          {filteredAdmin.map(function(u){return (<div key={u.id} style={{background:'#fff',borderRadius:8,padding:mob?10:14,marginBottom:8,display:'flex',flexDirection:mob?'column':'row',justifyContent:'space-between',alignItems:mob?'stretch':'center',border:'1px solid #e2e8f0',gap:mob?6:0}}>
            <div style={{display:'flex',flexWrap:'wrap',gap:4,alignItems:'center'}}><span style={{fontWeight:700}}>{u.displayName||u.username}</span><span style={{fontSize:10,padding:'2px 8px',borderRadius:20,fontWeight:600,background:u.role==='superadmin'?'#fef3c7':u.role==='admin'?'#dbeafe':'#f0fdf4',color:u.role==='superadmin'?'#d97706':u.role==='admin'?'#2563eb':'#16a34a'}}>{u.role==='superadmin'?'最高管理者':u.role==='admin'?'管理者':'スタッフ'}</span><span style={{fontSize:11,color:'#94a3b8'}}>@{u.username}</span>{u.staffId&&<span style={{fontSize:10,color:'#6366f1'}}>→{sName(u.staffId)}</span>}</div>
            <div style={{display:'flex',gap:4,flexWrap:'wrap'}}>
              <Btn small onClick={function(){setShowEditUser(u.id);setEditUserForm({username:u.username,password:u.password,displayName:u.displayName||''});}} color="#475569">ログイン情報</Btn>
              {u.id!==currentUser.id&&<span style={{display:'inline-flex',gap:4}}><Btn small onClick={function(){toggleRole(u.id);}} color="#6366f1">権限変更</Btn><DeleteBtn onConfirm={function(){deleteUser(u.id);}}/></span>}
            </div>
          </div>);})}
        </div>
      )}
      </div>

      <Modal mob={mob} open={showDispForm} onClose={function(){setShowDispForm(false);}} title={editDisp?'派遣編集':'派遣追加'}>
        <div style={{marginBottom:8}}><label style={{display:'block',fontSize:11,fontWeight:600,color:'#475569',marginBottom:3}}>顧客名</label><SearchSelect items={customers.map(c=>({id:c.id,label:c.name,searchText:c.name,isLocal:c.isLocal}))} value={dispForm.customerId} onChange={onCustChange} placeholder="顧客名..." recentIds={recentCustomerIds} recentLabel="最近の顧客"/></div>
        <Input label="場所" value={dispForm.location} onChange={v=>setDispForm(f=>({...f,location:v}))}/>
        <Input label="開始時間" value={dispForm.startTime} onChange={v=>setDispForm(f=>({...f,startTime:v}))} type="time"/>
        <Input label="必要人数" value={dispForm.requiredCount} onChange={v=>setDispForm(f=>({...f,requiredCount:Math.max(1,Number(v)||1)}))} type="number"/>
        <div style={{marginBottom:8}}><Checkbox label="スーパー" checked={dispForm.isSuper} onChange={v=>setDispForm(f=>({...f,isSuper:v}))}/><Checkbox label="普通" checked={dispForm.isNormal} onChange={v=>setDispForm(f=>({...f,isNormal:v}))}/><Checkbox label="地元" checked={dispForm.isLocal} onChange={v=>setDispForm(f=>({...f,isLocal:v}))}/></div>
        <Input label="備考" value={dispForm.notes} onChange={v=>setDispForm(f=>({...f,notes:v}))}/>
        <div style={{display:'flex',gap:6,justifyContent:'flex-end',marginTop:12}}><Btn onClick={function(){setShowDispForm(false);}} color="#94a3b8">キャンセル</Btn><Btn onClick={saveDisp} color="#16a34a">{editDisp?'更新':'追加'}</Btn></div>
      </Modal>
      <Modal mob={mob} open={showCustForm} onClose={function(){setShowCustForm(false);}} title={editCust?'顧客編集':'顧客追加'}>
        <Input label="顧客名" value={custForm.name} onChange={v=>setCustForm(f=>({...f,name:v}))}/>
        <Input label="電話番号" value={custForm.phone} onChange={v=>setCustForm(f=>({...f,phone:v}))}/>
        <Input label="よく呼ぶ場所" value={custForm.favoriteLocation==='未設定'?'':custForm.favoriteLocation} onChange={v=>setCustForm(f=>({...f,favoriteLocation:v||'未設定'}))}/>
        <Checkbox label="地元" checked={custForm.isLocal} onChange={v=>setCustForm(f=>({...f,isLocal:v}))}/>
        <div style={{display:'flex',gap:6,justifyContent:'flex-end',marginTop:12}}><Btn onClick={function(){setShowCustForm(false);}} color="#94a3b8">キャンセル</Btn><Btn onClick={saveCust} color="#16a34a">{editCust?'更新':'追加'}</Btn></div>
      </Modal>
      <Modal mob={mob} open={showStaffForm} onClose={function(){setShowStaffForm(false);}} title={editStaff?'スタッフ編集':'スタッフ追加'}>
        <Input label="名前" value={staffForm.name} onChange={v=>setStaffForm(f=>({...f,name:v}))}/>
        <Input label="電話番号" value={staffForm.phone} onChange={v=>setStaffForm(f=>({...f,phone:v}))}/>
        <Input label="メール" value={staffForm.email} onChange={v=>setStaffForm(f=>({...f,email:v}))} type="email"/>
        <Input label="LINE" value={staffForm.line} onChange={v=>setStaffForm(f=>({...f,line:v}))}/>
        <Input label="生年月日" value={staffForm.birthDate} onChange={v=>setStaffForm(f=>({...f,birthDate:v}))} type="date"/>
        <div style={{marginBottom:8}}><label style={{display:'block',fontSize:11,fontWeight:600,color:'#475569',marginBottom:4}}>特徴タグ</label><div style={{display:'flex',flexWrap:'wrap',gap:2}}>{tagPool.map(function(t){return (<Tag key={t} label={t} selected={staffForm.tags.includes(t)} onClick={function(){setStaffForm(f=>({...f,tags:f.tags.includes(t)?f.tags.filter(x=>x!==t):[...f.tags,t]}));}} color={t.includes('NG')?'#dc2626':'#3b82f6'}/>);})}</div></div>
        <div style={{display:'flex',gap:6,justifyContent:'flex-end',marginTop:12}}><Btn onClick={function(){setShowStaffForm(false);}} color="#94a3b8">キャンセル</Btn><Btn onClick={saveStaffFn} color="#16a34a">{editStaff?'更新':'追加'}</Btn></div>
      </Modal>
      <Modal mob={mob} open={showUserForm} onClose={function(){setShowUserForm(false);}} title="ユーザー追加">
        {(userForm.staffId) ? <div style={{background:'#eff6ff',border:'1px solid #93c5fd',borderRadius:8,padding:10,marginBottom:12}}><b>{userForm.displayName}</b> のアカウント作成</div> : null}
        <Input label="ログインID" value={userForm.username} onChange={v=>setUserForm(f=>({...f,username:v}))}/>
        <Input label="パスワード" value={userForm.password} onChange={v=>setUserForm(f=>({...f,password:v}))}/>
        <Input label="表示名" value={userForm.displayName} onChange={v=>setUserForm(f=>({...f,displayName:v}))}/>
        <div style={{marginBottom:8}}><label style={{display:'block',fontSize:11,fontWeight:600,color:'#475569',marginBottom:3}}>権限</label><select value={userForm.role} onChange={e=>setUserForm(f=>({...f,role:e.target.value}))} style={{width:'100%',padding:'6px 9px',border:'1px solid #cbd5e1',borderRadius:6,fontSize:13,fontFamily:'inherit'}}><option value="admin">管理者</option><option value="superadmin">最高管理者</option><option value="staff">スタッフ</option></select></div>
        {userForm.role==='staff'&&<div style={{marginBottom:8}}><label style={{display:'block',fontSize:11,fontWeight:600,color:'#475569',marginBottom:3}}>リンク先</label><select value={userForm.staffId||''} onChange={function(e){var sid=e.target.value;var st=staffList.find(function(x){return x.id===sid;});if(st){setUserForm(function(f){return{...f,staffId:sid,displayName:st.name};});}else{setUserForm(function(f){return{...f,staffId:''};});}}} style={{width:'100%',padding:'6px 9px',border:'1px solid #cbd5e1',borderRadius:6,fontSize:13,fontFamily:'inherit'}}><option value="">選択</option>{staffList.map(function(s){var lk=linkedIds.includes(s.id);return (<option key={s.id} value={s.id} disabled={lk}>{s.name}{lk?' (作成済)':''}</option>);})}</select></div>}
        <div style={{display:'flex',gap:6,justifyContent:'flex-end',marginTop:12}}><Btn onClick={function(){setShowUserForm(false);}} color="#94a3b8">キャンセル</Btn><Btn onClick={saveUser} color="#16a34a">作成</Btn></div>
      </Modal>
      <Modal mob={mob} open={showTagEditor} onClose={function(){setShowTagEditor(false);}} title="タグ編集">
        <div style={{display:'flex',gap:4,marginBottom:10}}><input value={newTag} onChange={e=>setNewTag(e.target.value)} placeholder="新タグ" style={{flex:1,padding:'6px 9px',border:'1px solid #cbd5e1',borderRadius:6,fontSize:13,fontFamily:'inherit'}} onKeyDown={function(e){if(e.key==='Enter')addTagFn();}}/><Btn onClick={addTagFn} color="#16a34a" small>追加</Btn></div>
        <div style={{display:'flex',flexWrap:'wrap',gap:3}}>{tagPool.map(function(t){return (<span key={t} style={{display:'inline-flex',alignItems:'center',gap:3,padding:'3px 10px',borderRadius:20,fontSize:11,fontWeight:600,background:t.includes('NG')?'#fee2e2':'#e2e8f0',color:t.includes('NG')?'#dc2626':'#334155'}}>{t}<span onClick={function(){removeTagFn(t);}} style={{cursor:'pointer',opacity:0.5,fontSize:13}}>✕</span></span>);})}</div>
      </Modal>
      <Modal mob={mob} open={!!showShiftMgr} onClose={function(){setShowShiftMgr(null);}} title={showShiftMgr?('シフト管理 - '+sName(showShiftMgr)):''} wide>
        {showShiftMgr&&<ShiftCalendar
          month={shiftMonth} setMonth={setShiftMonth}
          staffId={showShiftMgr} shiftMap={shiftMgrMap}
          selectedDates={shiftReqDates}
          onToggleDate={function(ds){setShiftReqDates(function(p){return p.includes(ds)?p.filter(function(x){return x!==ds;}):[...p,ds];});}}
          onSend={function(){sendShiftReq(showShiftMgr,shiftReqDates);setShiftReqDates([]);}}
          onChangeStatus={function(ds,st){var r=setStatus(showShiftMgr,st,ds);var lbl=st==='confirmed'?'確定':st==='rejected'?'拒否':st==='leave'?'休暇':'未確定';var nl=addLog('→'+lbl+'(管理)',sName(showShiftMgr),'staff',showShiftMgr,ds);persist({dayStaffMap:r.nm,assignments:r.na,actionLogs:nl});}}
          onRemove={function(ds){removeStaffDay(showShiftMgr,ds);}}
        />}
      </Modal>
      <Modal mob={mob} open={!!showEditUser} onClose={function(){setShowEditUser(null);}} title="ログイン情報の編集">
        <Input label="ログインID" value={editUserForm.username} onChange={v=>setEditUserForm(f=>({...f,username:v}))}/>
        <Input label="パスワード" value={editUserForm.password} onChange={v=>setEditUserForm(f=>({...f,password:v}))}/>
        <Input label="表示名" value={editUserForm.displayName} onChange={v=>setEditUserForm(f=>({...f,displayName:v}))}/>
        <div style={{display:'flex',gap:6,justifyContent:'flex-end',marginTop:12}}><Btn onClick={function(){setShowEditUser(null);}} color="#94a3b8">キャンセル</Btn><Btn onClick={saveEditUser} color="#16a34a">保存</Btn></div>
      </Modal>
      <Modal mob={mob} open={showMyAccount} onClose={function(){setShowMyAccount(false);}} title="アカウント設定">
        <Input label="ログインID" value={editUserForm.username} onChange={v=>setEditUserForm(f=>({...f,username:v}))}/>
        <Input label="パスワード" value={editUserForm.password} onChange={v=>setEditUserForm(f=>({...f,password:v}))}/>
        <Input label="表示名" value={editUserForm.displayName} onChange={v=>setEditUserForm(f=>({...f,displayName:v}))}/>
        <div style={{display:'flex',gap:6,justifyContent:'flex-end',marginTop:12}}><Btn onClick={function(){setShowMyAccount(false);}} color="#94a3b8">キャンセル</Btn><Btn onClick={saveMyAccount} color="#16a34a">保存</Btn></div>
      </Modal>
    </div>
  );
}

function InlineLeaveForm({date,hasExisting,onSubmit}){
  const [open,setOpen]=useState(false);const [reason,setReason]=useState('');const [done,setDone]=useState(false);
  if(done) return (<div style={{marginTop:10,background:'#f5f3ff',border:'1px solid #c4b5fd',borderRadius:10,padding:14,textAlign:'center'}}><span style={{fontSize:14,fontWeight:700,color:'#7c3aed'}}>🏖 休暇申請を送信しました</span></div>);
  if(hasExisting&&!open) return null;
  if(!open) return (<div style={{marginTop:10,borderTop:'1px solid #f1f5f9',paddingTop:10}}><button onClick={function(){setOpen(true);}} style={{width:'100%',padding:'10px 0',background:'none',border:'2px dashed #c4b5fd',borderRadius:10,cursor:'pointer',fontSize:13,fontWeight:600,color:'#8b5cf6',fontFamily:'inherit'}}>🏖 この日の休暇を申請する</button></div>);
  return (<div style={{marginTop:10,background:'#f5f3ff',border:'1px solid #c4b5fd',borderRadius:10,padding:14}}>
    <div style={{fontSize:14,fontWeight:700,color:'#7c3aed',marginBottom:8}}>🏖 休暇申請 — {date}</div>
    <textarea value={reason} onChange={function(e){setReason(e.target.value);}} placeholder="理由（任意）" rows={2} style={{width:'100%',padding:'8px 10px',border:'1px solid #c4b5fd',borderRadius:8,fontSize:13,fontFamily:'inherit',boxSizing:'border-box',resize:'vertical',background:'#fff',marginBottom:8}}/>
    <div style={{display:'flex',gap:6,justifyContent:'flex-end'}}><Btn onClick={function(){setOpen(false);setReason('');}} color="#94a3b8" small>キャンセル</Btn><Btn onClick={function(){onSubmit(reason);setDone(true);}} color="#8b5cf6">申請する</Btn></div>
  </div>);
}
function StaffResponseCard({date,onRespond}){
  const [time,setTime]=useState('');const [step,setStep]=useState('choose');
  return (<div style={{background:'#fffbeb',border:'2px solid #fde68a',borderRadius:10,padding:16}}>
    <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:12}}><span style={{fontSize:24}}>📋</span><div><div style={{fontSize:15,fontWeight:700,color:'#d97706'}}>出勤依頼</div></div></div>
    {step==='choose'&&<div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
      <button onClick={function(){setStep('setTime');}} style={{flex:1,minWidth:100,padding:'12px 8px',background:'#16a34a',color:'#fff',border:'none',borderRadius:8,fontSize:14,fontWeight:700,cursor:'pointer',fontFamily:'inherit'}}>✔ 出勤可能</button>
      <button onClick={function(){onRespond(date,'pending');}} style={{flex:1,minWidth:100,padding:'12px 8px',background:'#f59e0b',color:'#fff',border:'none',borderRadius:8,fontSize:14,fontWeight:700,cursor:'pointer',fontFamily:'inherit'}}>⏸ 保留</button>
      <button onClick={function(){onRespond(date,'rejected');}} style={{flex:1,minWidth:100,padding:'12px 8px',background:'#ef4444',color:'#fff',border:'none',borderRadius:8,fontSize:14,fontWeight:700,cursor:'pointer',fontFamily:'inherit'}}>✕ 出勤不可</button>
    </div>}
    {step==='setTime'&&<div style={{background:'#f0fdf4',border:'1px solid #bbf7d0',borderRadius:8,padding:14}}>
      <div style={{fontSize:12,fontWeight:600,color:'#16a34a',marginBottom:8}}>出勤時間（任意）</div>
      <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}><input type="time" value={time} onChange={function(e){setTime(e.target.value);}} style={{padding:'8px 12px',fontSize:14,borderRadius:6,border:'1px solid #bbf7d0',fontFamily:'inherit'}}/><Btn onClick={function(){onRespond(date,'confirmed',time);}} color="#16a34a">確定</Btn><Btn onClick={function(){onRespond(date,'confirmed','');}} color="#16a34a" small>時間未定で確定</Btn><Btn onClick={function(){setStep('choose');}} color="#94a3b8" small>戻る</Btn></div>
    </div>}
  </div>);
}

function ShiftCalendar({month,setMonth,staffId,shiftMap,selectedDates,onToggleDate,onSend,onChangeStatus,onRemove}){
  const [editDs,setEditDs]=useState(null);
  var y=month.getFullYear(),m=month.getMonth();
  var first=new Date(y,m,1),last=new Date(y,m+1,0);
  var days=[];for(var i=0;i<first.getDay();i++)days.push(null);for(var d=1;d<=last.getDate();d++)days.push(new Date(y,m,d));
  var dn=['日','月','火','水','木','金','土'];
  return (<div>
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:8}}>
      <Btn small onClick={function(){setMonth(new Date(y,m-1,1));}} color="#475569">◀</Btn>
      <span style={{fontSize:14,fontWeight:700}}>{y}年{m+1}月</span>
      <Btn small onClick={function(){setMonth(new Date(y,m+1,1));}} color="#475569">▶</Btn>
    </div>
    <div style={{display:'flex',gap:8,marginBottom:8,fontSize:9,flexWrap:'wrap'}}>
      <span><span style={{display:'inline-block',width:8,height:8,borderRadius:2,background:'#dcfce7',border:'1px solid #16a34a',marginRight:3}}></span>確定</span>
      <span><span style={{display:'inline-block',width:8,height:8,borderRadius:2,background:'#fef3c7',border:'1px solid #d97706',marginRight:3}}></span>未確定</span>
      <span><span style={{display:'inline-block',width:8,height:8,borderRadius:2,background:'#fee2e2',border:'1px solid #ef4444',marginRight:3}}></span>拒否</span>
      <span><span style={{display:'inline-block',width:8,height:8,borderRadius:2,background:'#ede9fe',border:'1px solid #8b5cf6',marginRight:3}}></span>休暇</span>
      <span><span style={{display:'inline-block',width:8,height:8,borderRadius:2,background:'#dbeafe',border:'1px solid #3b82f6',marginRight:3}}></span>新規選択</span>
    </div>
    <div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:2}}>
      {dn.map(function(dd,ii){return (<div key={ii} style={{textAlign:'center',fontSize:9,fontWeight:700,color:ii===0?'#ef4444':ii===6?'#3b82f6':'#64748b',padding:2}}>{dd}</div>);})}
      {days.map(function(day,idx){
        if(!day) return (<div key={'e'+idx}/>);
        var ds=fmt(day);
        var entry=shiftMap[ds];
        var isSel=selectedDates.includes(ds);
        var isEdit=editDs===ds;
        var bg='#f8fafc',bc='#e2e8f0',label='';
        if(entry){
          if(entry.status==='confirmed'){bg='#dcfce7';bc='#16a34a';label='✔';}
          else if(entry.status==='pending'){bg='#fef3c7';bc='#d97706';label='⏳';}
          else if(entry.status==='leave'){bg='#ede9fe';bc='#8b5cf6';label='🏖';}
          else{bg='#fee2e2';bc='#ef4444';label='✕';}
        }
        if(isSel&&!entry){bg='#dbeafe';bc='#3b82f6';}
        return (<div key={ds} style={{position:'relative'}}>
          <div onClick={function(){if(entry){setEditDs(isEdit?null:ds);}else{onToggleDate(ds);}}} style={{textAlign:'center',padding:'4px 2px',borderRadius:4,cursor:'pointer',fontSize:11,fontWeight:entry?700:isSel?700:400,background:bg,color:entry?bc:isSel?'#2563eb':'#334155',border:'2px solid',borderColor:bc,minHeight:36,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center'}}>
            <div>{day.getDate()}</div>
            {label&&<div style={{fontSize:8}}>{label}</div>}
            {isSel&&!entry&&<div style={{fontSize:7,color:'#3b82f6'}}>NEW</div>}
          </div>
          {isEdit&&entry&&<div style={{position:'absolute',top:'100%',left:'50%',transform:'translateX(-50%)',zIndex:20,background:'#fff',border:'1px solid #e2e8f0',borderRadius:6,padding:4,boxShadow:'0 4px 12px rgba(0,0,0,.15)',display:'flex',gap:2,whiteSpace:'nowrap',marginTop:2}}>
            <Btn small onClick={function(){onChangeStatus(ds,'confirmed');setEditDs(null);}} color="#16a34a">確定</Btn>
            <Btn small onClick={function(){onChangeStatus(ds,'pending');setEditDs(null);}} color="#f59e0b">未確定</Btn>
            <Btn small onClick={function(){onChangeStatus(ds,'rejected');setEditDs(null);}} color="#94a3b8">拒否</Btn>
            <Btn small onClick={function(){onChangeStatus(ds,'leave');setEditDs(null);}} color="#8b5cf6">休暇</Btn>
            <Btn small onClick={function(){onRemove(ds);setEditDs(null);}} color="#ef4444">削除</Btn>
          </div>}
        </div>);
      })}
    </div>
    {selectedDates.length>0&&<div style={{marginTop:10,padding:10,background:'#eff6ff',borderRadius:8,border:'1px solid #93c5fd'}}>
      <div style={{fontSize:11,fontWeight:700,color:'#2563eb',marginBottom:4}}>新規出勤依頼: {selectedDates.length}日選択中</div>
      <div style={{display:'flex',flexWrap:'wrap',gap:2,marginBottom:6}}>{selectedDates.sort().map(function(dd){return (<span key={dd} style={{padding:'2px 8px',borderRadius:12,fontSize:10,background:'#dbeafe',color:'#2563eb',fontWeight:600}}>{dd}</span>);})}</div>
      <Btn onClick={onSend} color="#3b82f6">出勤依頼を送信</Btn>
    </div>}
  </div>);
}