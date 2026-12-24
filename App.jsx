import React, { useEffect, useMemo, useState } from "react";
import { Search, Plus, Users, AlertTriangle, Check, RotateCcw, Pencil, Trash2, X, CalendarDays, GraduationCap } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:3000/api";
async function request(path, options = {}) {
  const res = await fetch(`${API}${path}`, { headers: { "Content-Type": "application/json" }, ...options });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || data.errors?.join(", ") || "เกิดข้อผิดพลาด");
  return data;
}
const blank = { first_name: "", last_name: "", age: "", remaining_sessions: 10 };

export default function App() {
  const [students, setStudents] = useState([]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [history, setHistory] = useState([]);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    try { setStudents(await request("/students")); setError(""); }
    catch (e) { setError(`${e.message} — ตรวจสอบว่า Rails API และ PostgreSQL เปิดอยู่`); }
  }
  useEffect(() => { load(); }, []);
  async function openStudent(s) {
    setSelected(s);
    try { setHistory(await request(`/students/${s.id}/attendances`)); }
    catch (e) { setError(e.message); }
  }
  const filtered = useMemo(() => students.filter(s => `${s.first_name} ${s.last_name}`.toLowerCase().includes(query.toLowerCase())), [students, query]);
  const low = students.filter(s => s.remaining_sessions <= 3).length;

  function startAdd() { setEditing(null); setForm(blank); setModal(true); }
  function startEdit(s) { setEditing(s); setForm({ first_name:s.first_name, last_name:s.last_name, age:s.age, remaining_sessions:s.remaining_sessions }); setModal(true); }
  async function save(e) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const payload = { student: { ...form, age: Number(form.age), remaining_sessions: Number(form.remaining_sessions) } };
      await request(editing ? `/students/${editing.id}` : "/students", { method: editing ? "PATCH" : "POST", body: JSON.stringify(payload) });
      setModal(false); await load();
      if (editing && selected?.id === editing.id) await openStudent({ ...editing, ...payload.student });
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  async function checkIn(s) {
    if (!confirm(`ยืนยันเช็กชื่อ ${s.first_name} ${s.last_name} และหัก 1 ครั้ง?`)) return;
    try { await request(`/students/${s.id}/attendances`, { method:"POST", body:JSON.stringify({}) }); await load(); await openStudent(s); }
    catch(e) { setError(e.message); }
  }
  async function undo(s, a) {
    if (!confirm("ยกเลิกการเช็กชื่อครั้งนี้และคืน 1 ครั้งใช่ไหม?")) return;
    try { await request(`/students/${s.id}/attendances/${a.id}`, { method:"DELETE" }); await load(); await openStudent(s); }
    catch(e) { setError(e.message); }
  }
  async function remove(s) {
    if (!confirm(`ลบนักเรียน ${s.first_name} ${s.last_name}?`)) return;
    try { await request(`/students/${s.id}`, { method:"DELETE" }); setSelected(null); await load(); }
    catch(e) { setError(e.message); }
  }

  return <div className="shell">
    <aside className="sidebar"><div className="brand"><div className="brand-icon"><GraduationCap size={22}/></div><div><b>Classroom</b><small>STUDENT MANAGER</small></div></div><div className="side-label">เมนูหลัก</div><div className="nav active"><Users size={18}/> นักเรียน</div><div className="side-note">จัดการรายชื่อและจำนวนครั้งเรียนคงเหลือ</div><div className="sidebar-bottom">Personal workspace</div></aside>
    <main className="main">
      <header className="topbar"><div><div className="eyebrow">CLASS MANAGEMENT</div><h1>จัดการนักเรียน</h1><p>ดูแลรายชื่อ เช็กชื่อ และติดตามจำนวนครั้งเรียน</p></div><button className="primary" onClick={startAdd}><Plus size={18}/> เพิ่มนักเรียน</button></header>
      {error && <div className="error"><AlertTriangle size={17}/>{error}<button onClick={()=>setError("")}><X size={16}/></button></div>}
      <section className="stats">
        <div className="stat"><div className="stat-icon blue"><Users/></div><div><span>นักเรียนทั้งหมด</span><strong>{students.length}</strong><small>คน</small></div></div>
        <div className="stat"><div className="stat-icon orange"><AlertTriangle/></div><div><span>ใกล้หมดคอร์ส</span><strong>{low}</strong><small>คน · เหลือไม่เกิน 3 ครั้ง</small></div></div>
        <div className="stat"><div className="stat-icon green"><Check/></div><div><span>พร้อมเข้าเรียน</span><strong>{students.filter(s=>s.remaining_sessions>0).length}</strong><small>คน</small></div></div>
      </section>
      <div className="content-grid">
        <section className="panel roster">
          <div className="panel-head"><div><h2>รายชื่อนักเรียน</h2><p>เลือกนักเรียนเพื่อดูประวัติหรือเช็กชื่อ</p></div><span className="count">{filtered.length} คน</span></div>
          <label className="search"><Search size={18}/><input placeholder="ค้นหาชื่อหรือนามสกุล..." value={query} onChange={e=>setQuery(e.target.value)}/></label>
          <div className="student-list">
            {filtered.map(s=><button key={s.id} className={`student-row ${selected?.id===s.id?"chosen":""}`} onClick={()=>openStudent(s)}>
              <div className="avatar">{s.first_name?.[0]}{s.last_name?.[0]}</div><div className="student-name"><b>{s.first_name} {s.last_name}</b><small>อายุ {s.age} ปี</small></div>
              <span className={`pill ${s.remaining_sessions===0?"red":s.remaining_sessions<=3?"yellow":"green"}`}>{s.remaining_sessions} ครั้ง</span>
            </button>)}
            {filtered.length===0 && <div className="empty"><Users size={28}/><b>ยังไม่มีรายชื่อนักเรียน</b><span>เพิ่มนักเรียนคนแรกเพื่อเริ่มใช้งาน</span></div>}
          </div>
        </section>
        <section className="panel detail">
          {!selected ? <div className="empty detail-empty"><div className="empty-icon"><GraduationCap size={30}/></div><h2>เลือกนักเรียน</h2><p>เลือกชื่อจากรายการด้านซ้ายเพื่อดูข้อมูลและประวัติการเข้าเรียน</p></div> :
          <><div className="panel-head"><div><div className="eyebrow">STUDENT PROFILE</div><h2>{selected.first_name} {selected.last_name}</h2><p>อายุ {selected.age} ปี</p></div><button className="icon-btn" title="แก้ไขข้อมูล" onClick={()=>startEdit(selected)}><Pencil size={17}/></button></div>
            <div className="balance"><span>จำนวนครั้งเรียนคงเหลือ</span><div><strong>{students.find(x=>x.id===selected.id)?.remaining_sessions ?? selected.remaining_sessions}</strong><small>ครั้ง</small></div><div className="progress"><i style={{width:`${Math.min(100,((students.find(x=>x.id===selected.id)?.remaining_sessions ?? selected.remaining_sessions)/10)*100)}%`}}/></div></div>
            <button className="checkin" disabled={(students.find(x=>x.id===selected.id)?.remaining_sessions ?? selected.remaining_sessions)<=0} onClick={()=>checkIn(selected)}><Check size={18}/> เช็กชื่อเข้าเรียน <span>หัก 1 ครั้ง</span></button>
            <div className="history-head"><h3>ประวัติการเข้าเรียน</h3><span>{history.filter(a=>!a.voided_at).length} ครั้ง</span></div>
            <div className="history-list">{history.length===0?<div className="muted">ยังไม่มีประวัติการเข้าเรียน</div>:history.map(a=><div className={`history-row ${a.voided_at?"voided":""}`} key={a.id}><div className="history-icon"><CalendarDays size={17}/></div><div className="history-text"><b>{new Date(a.attended_at).toLocaleDateString("th-TH",{year:"numeric",month:"short",day:"numeric"})}</b><small>{new Date(a.attended_at).toLocaleTimeString("th-TH",{hour:"2-digit",minute:"2-digit"})}</small></div>{a.voided_at?<span className="pill gray">ยกเลิกแล้ว</span>:<button className="undo" onClick={()=>undo(selected,a)}><RotateCcw size={14}/> คืนครั้ง</button>}</div>)}</div>
            <button className="delete-link" onClick={()=>remove(selected)}><Trash2 size={14}/> ลบนักเรียน</button>
          </>}
        </section>
      </div>
      <footer>Classroom Student Manager <span>ข้อมูลบันทึกผ่านฐานข้อมูล PostgreSQL</span></footer>
    </main>
    {modal && <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setModal(false)}><form className="modal" onSubmit={save}><div className="modal-head"><div><h2>{editing?"แก้ไขข้อมูลนักเรียน":"เพิ่มนักเรียนใหม่"}</h2><p>กรอกข้อมูลพื้นฐานและจำนวนครั้งเรียน</p></div><button type="button" className="icon-btn" onClick={()=>setModal(false)}><X/></button></div>
      <div className="form-grid"><label>ชื่อ<input required value={form.first_name} onChange={e=>setForm({...form,first_name:e.target.value})} placeholder="ชื่อ"/></label><label>นามสกุล<input required value={form.last_name} onChange={e=>setForm({...form,last_name:e.target.value})} placeholder="นามสกุล"/></label><label>อายุ (ปี)<input required min="0" type="number" value={form.age} onChange={e=>setForm({...form,age:e.target.value})}/></label><label>จำนวนครั้งคงเหลือ<input required min="0" type="number" value={form.remaining_sessions} onChange={e=>setForm({...form,remaining_sessions:e.target.value})}/></label></div>
      <div className="modal-actions"><button type="button" className="secondary" onClick={()=>setModal(false)}>ยกเลิก</button><button className="primary" disabled={busy}>{busy?"กำลังบันทึก...":"บันทึกข้อมูล"}</button></div></form></div>}
  </div>;
}
