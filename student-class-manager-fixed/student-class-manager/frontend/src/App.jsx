
import React, { useEffect, useMemo, useState } from "react";
import { Search, Plus, Users, AlertTriangle, Check, RotateCcw, Pencil, Trash2, X, CalendarDays, GraduationCap, PackagePlus, Image as ImageIcon, ReceiptText } from "lucide-react";

const API = (import.meta.env.VITE_API_URL || "http://localhost:3000/api").replace(/\/$/, "");
const PACKAGE_OPTIONS = [
  ["8_sessions_1_month", "8 ครั้ง / 1 เดือน"],
  ["24_sessions_3_months", "24 ครั้ง / 3 เดือน"],
  ["unlimited_1_month", "ไม่จำกัด / 1 เดือน"],
  ["unlimited_3_months", "ไม่จำกัด / 3 เดือน"],
];
const blank = { first_name: "", last_name: "", nickname: "", age: "", photo_url: "", school: "", guardian_phone: "", notes: "", status: "active" };

async function request(path, options = {}) {
  const res = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || data.errors?.join(", ") || "เกิดข้อผิดพลาด");
  return data;
}

async function uploadPhoto(file) {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName || !uploadPreset) throw new Error("ยังไม่ได้ตั้งค่า Cloudinary");

  const data = new FormData();
  data.append("file", file);
  data.append("upload_preset", uploadPreset);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: "POST", body: data });
  const result = await response.json();

  if (!response.ok) throw new Error(result.error?.message || "อัปโหลดรูปไม่สำเร็จ");
  return result.secure_url;
}

const dateText = (value) => value ? new Date(`${value}T00:00:00`).toLocaleDateString("th-TH", { year: "numeric", month: "short", day: "numeric" }) : "—";

export default function App() {
  const [students, setStudents] = useState([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [history, setHistory] = useState([]);
  const [packages, setPackages] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [modal, setModal] = useState(false);
  const [packageModal, setPackageModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank);
  const [packageForm, setPackageForm] = useState({ package_type: "8_sessions_1_month", renewal_mode: "restart" });
  const [chargeUniform, setChargeUniform] = useState(false);
  const [uniformDiscountPercent, setUniformDiscountPercent] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");

  function resetPhoto() {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(null);
    setPhotoPreview("");
  }

  function handlePhotoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setError("รองรับเฉพาะ JPG, PNG และ WebP");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("รูปภาพต้องมีขนาดไม่เกิน 5 MB");
      e.target.value = "";
      return;
    }

    resetPhoto();
    setError("");
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    e.target.value = "";
  }

  function clearPhoto() {
    resetPhoto();
    setForm((prev) => ({ ...prev, photo_url: "" }));
  }

  async function load() {
    try {
      const data = await request("/students");
      setStudents(data);
      setError("");
      if (selected) {
        const fresh = data.find((s) => s.id === selected.id);
        if (fresh) setSelected(fresh);
      }
    } catch (e) {
      setError(`${e.message} — ตรวจสอบว่า Rails API และ PostgreSQL ทำงานอยู่`);
    }
  }

  useEffect(() => { load(); }, []);

  async function openStudent(student) {
    setSelected(student);

    try {
      const [attendances, packageHistory, receiptHistory] = await Promise.all([
        request(`/students/${student.id}/attendances`),
        request(`/students/${student.id}/packages`),
        request(`/students/${student.id}/receipts`),
      ]);

      setHistory(attendances);
      setPackages(packageHistory);
      setReceipts(receiptHistory);
    } catch (e) {
      setError(e.message);
    }
  }

  const filtered = useMemo(() => students.filter((s) => {
    const matchesQuery = `${s.student_code || ""} ${s.first_name} ${s.last_name} ${s.nickname || ""} ${s.school || ""}`.toLowerCase().includes(query.toLowerCase());
    const matchesStatus = statusFilter === "all" || (s.status || "active") === statusFilter;
    return matchesQuery && matchesStatus;
  }), [students, query, statusFilter]);

  const activeStudents = students.filter((s) => (s.status || "active") === "active");
  const low = activeStudents.filter((s) => !s.unlimited && s.remaining_sessions <= 3).length;

  function startAdd() {
    resetPhoto();
    setEditing(null);
    setForm(blank);
    setPackageForm({ package_type: "8_sessions_1_month", renewal_mode: "restart" });
    setModal(true);
    setChargeUniform(false);
    setUniformDiscountPercent(0);
  }

  function startEdit(s) {
    resetPhoto();
    setEditing(s);
    setForm({ ...blank, ...s, age: s.age ?? "", status: s.status || "active" });
    setModal(true);
  }

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError("");

    try {
      let photoUrl = form.photo_url;
      if (photoFile) photoUrl = await uploadPhoto(photoFile);

      const payload = {
        student: {
          ...form,
          age: form.age === "" ? null : Number(form.age),
          photo_url: photoUrl,
        },
      };

      if (editing) {
        await request(`/students/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        const created = await request("/students", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        await request(`/students/${created.id}/packages`, {
          method: "POST",
          body: JSON.stringify({
            package_type: packageForm.package_type,
            renewal_mode: "restart",
            charge_uniform: chargeUniform,
            uniform_discount_percent: uniformDiscountPercent,
          }),
        });
      }

      resetPhoto();
      setModal(false);
      await load();

      if (editing) {
        const fresh = await request(`/students/${editing.id}`);
        await openStudent(fresh);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function checkIn(s) {
    if ((s.status || "active") !== "active") {
      setError("นักเรียนสถานะ Inactive ไม่สามารถเช็กชื่อเข้าเรียนได้");
      return;
    }

    const detail = s.unlimited ? "บันทึกการเข้าเรียน (แพ็กเกจไม่จำกัด)" : "บันทึกการเข้าเรียนและหัก 1 ครั้ง";
    if (!confirm(`ยืนยันเช็กชื่อ ${s.first_name} ${s.last_name}?\n${detail}`)) return;

    try {
      await request(`/students/${s.id}/check_in`, { method: "POST" });
      await load();
      await openStudent(await request(`/students/${s.id}`));
    } catch (e) {
      setError(e.message);
    }
  }

  async function undo(s, attendance) {
    if (!confirm("ยกเลิกการเช็กชื่อครั้งนี้ใช่ไหม? ระบบจะเก็บประวัติไว้และคืนครั้งเรียนถ้ามีการหัก")) return;
    try {
      await request(`/attendances/${attendance.id}/undo`, { method: "POST" });
      await load();
      await openStudent(await request(`/students/${s.id}`));
    } catch (e) {
      setError(e.message);
    }
  }

  async function renewPackage(e) {
    e.preventDefault();
    if (!selected) return;
    setBusy(true);
    setError("");

    try {
      await request(`/students/${selected.id}/packages`, {
        method: "POST",
        body: JSON.stringify({
          ...packageForm,
          charge_uniform: chargeUniform,
          uniform_discount_percent: uniformDiscountPercent,
        }),
      });
      setPackageModal(false);
      await load();
      await openStudent(await request(`/students/${selected.id}`));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(s) {
    if (!confirm(`ลบนักเรียน ${s.first_name} ${s.last_name}?\nระบบจะไม่อนุญาตให้ลบหากมีประวัติการเข้าเรียนหรือแพ็กเกจ`)) return;
    try {
      await request(`/students/${s.id}`, { method: "DELETE" });
      setSelected(null);
      setHistory([]);
      setPackages([]);
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  const selectedFresh = selected ? (students.find((s) => s.id === selected.id) || selected) : null;
  const currentPackage = selectedFresh?.current_package;

  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-icon"><GraduationCap size={22}/></div><div><b>Classroom</b><small>STUDENT MANAGER</small></div></div>
      <div className="side-label">เมนูหลัก</div>
      <div className="nav active"><Users size={18}/> นักเรียน</div>
      <div className="side-note">จัดการรายชื่อ แพ็กเกจ และประวัติการเข้าเรียน</div>
      <div className="sidebar-bottom">Personal workspace</div>
    </aside>

    <main className="main">
      <header className="topbar">
        <div><div className="eyebrow">CLASS MANAGEMENT</div><h1>จัดการนักเรียน</h1><p>ดูแลรายชื่อ เช็กชื่อ และติดตามแพ็กเกจเรียน</p></div>
        <button className="primary" onClick={startAdd}><Plus size={18}/> เพิ่มนักเรียน</button>
      </header>

      {error && <div className="error"><AlertTriangle size={17}/>{error}<button onClick={() => setError("")}><X size={16}/></button></div>}

      <section className="stats">
        <div className="stat"><div className="stat-icon blue"><Users/></div><div><span>นักเรียนทั้งหมด</span><strong>{students.length}</strong><small>คน</small></div></div>
        <div className="stat"><div className="stat-icon orange"><AlertTriangle/></div><div><span>ใกล้หมดคอร์ส</span><strong>{low}</strong><small>เหลือไม่เกิน 3 ครั้ง</small></div></div>
        <div className="stat"><div className="stat-icon green"><Check/></div><div><span>พร้อมเข้าเรียน</span><strong>{activeStudents.filter((s) => s.unlimited || s.remaining_sessions > 0).length}</strong><small>คน</small></div></div>
      </section>

      <div className="content-grid">
        <section className="panel roster">
          <div className="panel-head"><div><h2>รายชื่อนักเรียน</h2><p>เลือกนักเรียนเพื่อดูประวัติหรือเช็กชื่อ</p></div><span className="count">{filtered.length} คน</span></div>

          <label className="search"><Search size={18}/><input placeholder="ค้นหาชื่อ ชื่อเล่น โรงเรียน หรือนามสกุล..." value={query} onChange={(e) => setQuery(e.target.value)}/></label>

          <select className="status-filter" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">นักเรียนทุกสถานะ</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <div className="student-list">
            {filtered.map((s) => <button key={s.id} className={`student-row ${selected?.id === s.id ? "chosen" : ""}`} onClick={() => openStudent(s)}>
              <div className="avatar">{s.photo_url ? <img src={s.photo_url} alt=""/> : <>{s.first_name?.[0]}{s.last_name?.[0]}</>}</div>
              <div className="student-name">
                <b>{s.nickname ? `${s.nickname} (${s.first_name} ${s.last_name})` : `${s.first_name} ${s.last_name}`}</b>
                <small>{s.age ? `อายุ ${s.age} ปี` : "ไม่ระบุอายุ"}{s.school ? ` · ${s.school}` : ""}</small>
              </div>
              <div className="student-badges">
                <span className={`pill ${(s.status || "active") === "active" ? "green" : "gray"}`}>{(s.status || "active") === "active" ? "Active" : "Inactive"}</span>
                <span className={`pill ${s.unlimited ? "green" : s.remaining_sessions === 0 ? "red" : s.remaining_sessions <= 3 ? "yellow" : "green"}`}>{s.unlimited ? "Unlimited" : `${s.remaining_sessions} ครั้ง`}</span>
              </div>
            </button>)}

            {filtered.length === 0 && <div className="empty"><Users size={28}/><b>ไม่พบรายชื่อนักเรียน</b><span>ลองเปลี่ยนคำค้นหาหรือตัวกรองสถานะ</span></div>}
          </div>
        </section>

        <section className="panel detail">
          {!selectedFresh ? <div className="empty detail-empty"><div className="empty-icon"><GraduationCap size={30}/></div><h2>เลือกนักเรียน</h2><p>เลือกชื่อจากรายการด้านซ้ายเพื่อดูข้อมูลและประวัติการเข้าเรียน</p></div> : <>
            <div className="panel-head">
              <div className="profile-heading">
                <div className="avatar large photo-preview">{selectedFresh.photo_url ? <img src={selectedFresh.photo_url} alt=""/> : <>{selectedFresh.first_name?.[0]}{selectedFresh.last_name?.[0]}</>}</div>
                <div>
                  <div className="eyebrow">STUDENT PROFILE</div>
                  <h2>{selectedFresh.nickname ? `${selectedFresh.nickname} · ` : ""}{selectedFresh.first_name} {selectedFresh.last_name}</h2>
                  <p>
                    รหัสนักเรียน: <b>{selectedFresh.student_code || "ไม่มีรหัส"}</b>
                  </p>
                  <p>{selectedFresh.age ? `อายุ ${selectedFresh.age} ปี` : "ไม่ระบุอายุ"}</p>
                  <span className={`pill ${(selectedFresh.status || "active") === "active" ? "green" : "gray"}`}>{(selectedFresh.status || "active") === "active" ? "Active" : "Inactive"}</span>
                </div>
              </div>
              <button className="icon-btn" title="แก้ไขข้อมูล" onClick={() => startEdit(selectedFresh)}><Pencil size={17}/></button>
            </div>

            <div className="student-info">
              <div><span>โรงเรียน</span><b>{selectedFresh.school || "—"}</b></div>
              <div><span>เบอร์โทรผู้ปกครอง</span><b>{selectedFresh.guardian_phone || "—"}</b></div>
              <div className="student-note"><span>โน้ต</span><p>{selectedFresh.notes || "—"}</p></div>
            </div>

            <div className="balance">
              <span>แพ็กเกจปัจจุบัน</span>
              <div><strong className="package-title">{selectedFresh.package_label || "ยังไม่มีแพ็กเกจ"}</strong></div>
              <div className="package-dates"><span>เริ่ม {dateText(currentPackage?.starts_on)}</span><span>หมดอายุ {dateText(currentPackage?.expires_on)}</span></div>
              <div className="balance-count"><strong>{selectedFresh.unlimited ? "∞" : selectedFresh.remaining_sessions}</strong><small>{selectedFresh.unlimited ? "เข้าเรียนไม่จำกัด" : "ครั้งคงเหลือ"}</small></div>
              {!selectedFresh.unlimited && <div className="progress"><i style={{ width: `${Math.min(100, (selectedFresh.remaining_sessions / Math.max(1, currentPackage?.total_sessions || 8)) * 100)}%` }}/></div>}
            </div>

            <button className="checkin" disabled={(selectedFresh.status || "active") !== "active" || (!selectedFresh.unlimited && selectedFresh.remaining_sessions <= 0)} onClick={() => checkIn(selectedFresh)}>
              <Check size={18}/> เช็กชื่อเข้าเรียน
              <span>{(selectedFresh.status || "active") !== "active" ? "Inactive" : selectedFresh.unlimited ? "ไม่หักครั้งเรียน" : "หัก 1 ครั้ง"}</span>
            </button>

            <button className="renew-button" onClick={() => {
              setPackageForm({ package_type: "8_sessions_1_month", renewal_mode: "restart" });
              setChargeUniform(false);
              setUniformDiscountPercent(0);
              setPackageModal(true);
            }}>
              <PackagePlus size={17}/> ซื้อ / ต่อแพ็กเกจ
            </button>

            <div className="history-head"><h3>ประวัติการเข้าเรียน</h3><span>{history.filter((a) => !a.voided_at).length} ครั้ง</span></div>
            <div className="history-list">
              {history.length === 0 ? <div className="muted">ยังไม่มีประวัติการเข้าเรียน</div> : history.map((a) => <div className={`history-row ${a.voided_at ? "voided" : ""}`} key={a.id}>
                <div className="history-icon"><CalendarDays size={17}/></div>
                <div className="history-text">
                  <b>{new Date(a.attended_at).toLocaleDateString("th-TH", { year: "numeric", month: "short", day: "numeric" })}</b>
                  <small>{new Date(a.attended_at).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })} · {a.package_label || "แพ็กเกจเดิม"}</small>
                </div>
                {a.voided_at ? <span className="pill gray">ยกเลิกแล้ว</span> : <button className="undo" onClick={() => undo(selectedFresh, a)}><RotateCcw size={14}/> Undo</button>}
              </div>)}
            </div>

            <div className="history-head"><h3>ประวัติแพ็กเกจ</h3><span>{packages.length} รายการ</span></div>
            <div className="history-list">
              {packages.length === 0 ? <div className="muted">ยังไม่มีประวัติแพ็กเกจ</div> : packages.map((p) => <div className="history-row" key={p.id}>
                <div className="history-icon"><PackagePlus size={17}/></div>
                <div className="history-text">
                  <b>{PACKAGE_OPTIONS.find(([key]) => key === p.package_type)?.[1] || "แพ็กเกจเดิม"}</b>
                  <small>{dateText(p.starts_on)} – {dateText(p.expires_on)} · {p.status === "active" ? "ใช้งาน" : p.status === "replaced" ? "ถูกแทนที่" : "หมดอายุ"}</small>
                </div>
                <span className="pill gray">{p.total_sessions == null ? "∞" : `${p.remaining_sessions}/${p.total_sessions}`}</span>
              </div>)}
            </div>

            <div className="history-head">
              <h3>ประวัติใบเสร็จ</h3>
              <span>{receipts.length} รายการ</span>
            </div>

            <div className="history-list">
              {receipts.length === 0 ? (
                <div className="muted">ยังไม่มีประวัติใบเสร็จ</div>
              ) : (
                receipts.map((r) => (
                  <div
                    className="history-row"
                    key={r.id}
                    onClick={() => setSelectedReceipt(r)}
                    style={{ cursor: "pointer" }}
                  >
                    <div className="history-icon">
                      <ReceiptText size={17} />
                    </div>

                    <div className="history-text">
                      <b>{r.receipt_number}</b>
                      <small>
                        {r.package_label} · {dateText(r.issued_on)}
                      </small>
                    </div>

                    <span className="pill gray">
                      ฿{Number(r.total_amount).toLocaleString("th-TH")}
                    </span>
                  </div>
                ))
              )}
            </div>

            <button className="delete-link" onClick={() => remove(selectedFresh)}><Trash2 size={14}/> ลบนักเรียน</button>
          </>}
        </section>
      </div>

      {selectedReceipt && (
        <div className="modal-backdrop" onClick={() => setSelectedReceipt(null)}>
          <div className="modal receipt-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2>ใบเสร็จรับเงิน</h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setSelectedReceipt(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="receipt-paper">
              <div className="receipt-inner">
                <div className="receipt-header">
                  <p className="receipt-brand">TAEKWONDO</p>
                  <h2>ใบเสร็จรับเงิน</h2>
                  <span>RECEIPT</span>
                </div>

                <div className="receipt-gold-line" />

                <div className="receipt-meta">
                  <div>
                    <span>เลขที่ใบเสร็จ</span>
                    <b>{selectedReceipt.receipt_number}</b>
                  </div>
                  <div>
                    <span>วันที่รับเงิน</span>
                    <b>{dateText(selectedReceipt.issued_on)}</b>
                  </div>
                  <div>
                    <span>ผู้ประกอบการ</span>
                    <b>CLASSROOM</b>
                  </div>
                </div>

                <div className="receipt-customer">
                  <p>ได้รับเงินจากผู้ปกครอง</p>
                  <h3>
                    {selectedFresh.first_name} {selectedFresh.last_name}
                  </h3>
                  <p className="receipt-student">
                    นักเรียน: {selectedFresh.first_name} {selectedFresh.last_name}
                  </p>
                </div>

                <div className="receipt-table">
                  <div className="receipt-table-head">
                    <span>รายการ</span>
                    <span>จำนวนเงิน (บาท)</span>
                  </div>

                  <div className="receipt-table-row">
                    <span>{selectedReceipt.package_label}</span>
                    <b>{Number(selectedReceipt.package_price).toLocaleString("th-TH", { minimumFractionDigits: 2 })}</b>
                  </div>

                  {selectedReceipt.registration_fee_charged && (
                    <div className="receipt-table-row">
                      <span>ค่าสมัครแรกเข้า</span>
                      <b>{Number(selectedReceipt.registration_fee).toLocaleString("th-TH", { minimumFractionDigits: 2 })}</b>
                    </div>
                  )}

                  {selectedReceipt.uniform_charged && (
                    <div className="receipt-table-row">
                      <span>ค่าชุดเทควันโด</span>
                      <b>{Number(selectedReceipt.uniform_price).toLocaleString("th-TH", { minimumFractionDigits: 2 })}</b>
                    </div>
                  )}

                  {Number(selectedReceipt.uniform_discount) > 0 && (
                    <div className="receipt-table-row receipt-discount">
                      <span>
                        ส่วนลดค่าชุดเทควันโด
                        {Number(selectedReceipt.uniform_discount_percent) > 0
                          ? ` (${selectedReceipt.uniform_discount_percent}%)`
                          : ""}
                      </span>
                      <b>-{Number(selectedReceipt.uniform_discount).toLocaleString("th-TH", { minimumFractionDigits: 2 })}</b>
                    </div>
                  )}
                </div>

                <div className="receipt-total">
                  <span>รวมทั้งสิ้น</span>
                  <strong>
                    {Number(selectedReceipt.total_amount).toLocaleString("th-TH", {
                      minimumFractionDigits: 2,
                    })}
                  </strong>
                </div>

                <p className="receipt-total-note">
                  (สองพันเก้าร้อยบาทถ้วน)
                </p>

                <div className="receipt-payment">
                  <p>วิธีชำระเงิน: โอนเงิน / เงินสด</p>
                  <p className="receipt-paid">สถานะ: ชำระเงินเรียบร้อยแล้ว</p>
                </div>

                <div className="receipt-footer">
                  <p>หมายเหตุ: เอกสารนี้เป็นหลักฐานการรับเงิน</p>
                  <p>ขอบคุณที่ไว้วางใจให้เราดูแล ❤️</p>
                </div>
              </div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="primary"
                onClick={() => window.print()}
              >
                พิมพ์ / บันทึก PDF
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => setSelectedReceipt(null)}
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}
      
      <footer>Classroom Student Manager <span>ข้อมูลบันทึกผ่าน PostgreSQL</span></footer>
    </main>

    {modal && <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && (resetPhoto(), setModal(false))}>
      <form className="modal" onSubmit={save}>
        <div className="modal-head">
          <div><h2>{editing ? "แก้ไขข้อมูลนักเรียน" : "เพิ่มนักเรียนใหม่"}</h2><p>กรอกข้อมูลพื้นฐานและแพ็กเกจเริ่มต้น</p></div>
          <button type="button" className="icon-btn" onClick={() => { resetPhoto(); setModal(false); }}><X/></button>
        </div>

        <div className="form-grid">
          <label>ชื่อ<input required value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} placeholder="ชื่อจริง"/></label>
          <label>นามสกุล<input required value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} placeholder="นามสกุล"/></label>
          <label>ชื่อเล่น<input value={form.nickname} onChange={(e) => setForm({ ...form, nickname: e.target.value })} placeholder="ชื่อเล่น"/></label>
          <label>อายุ (ปี)<input min="0" type="number" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })}/></label>
          <label>โรงเรียน<input value={form.school} onChange={(e) => setForm({ ...form, school: e.target.value })} placeholder="ชื่อโรงเรียน"/></label>
          <label>เบอร์โทรผู้ปกครอง<input type="tel" value={form.guardian_phone} onChange={(e) => setForm({ ...form, guardian_phone: e.target.value })} placeholder="เบอร์โทรศัพท์"/></label>
          <label>สถานะนักเรียน<select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
          <label className="full-field">โน้ตสำหรับนักเรียน<textarea rows="3" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="รายละเอียดเพิ่มเติมเกี่ยวกับนักเรียน"/></label>

          <div className="full-field">
            <label>รูปโปรไฟล์นักเรียน</label>
            <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 8 }}>
              <div className="avatar large photo-preview">
                {(photoPreview || form.photo_url) ? <img src={photoPreview || form.photo_url} alt="Preview"/> : <ImageIcon size={28}/>}
              </div>
              <div>
                <label htmlFor="student-photo" className="secondary" style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "10px 14px", borderRadius: 8, cursor: "pointer" }}>
                  <ImageIcon size={16}/> เลือกรูปจากเครื่อง
                </label>
                <input id="student-photo" type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handlePhotoChange}/>
                <small style={{ display: "block", marginTop: 6 }}>JPG, PNG, WebP ไม่เกิน 5 MB</small>
                {(photoPreview || form.photo_url) && <button type="button" className="photo-remove" onClick={clearPhoto} style={{ marginTop: 6 }}><Trash2 size={13}/> ลบรูป</button>}
              </div>
            </div>
          </div>

          {!editing && <label className="full-field">แพ็กเกจเริ่มต้น<select value={packageForm.package_type} onChange={(e) => setPackageForm({ ...packageForm, package_type: e.target.value })}>{PACKAGE_OPTIONS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>}
          {!editing && (
          <>
            <label className="full-field" style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              cursor: "pointer",
              marginTop: 8
            }}>
              <input
                type="checkbox"
                checked={chargeUniform}
                onChange={(e) => {
                  setChargeUniform(e.target.checked);
                  if (!e.target.checked) setUniformDiscountPercent(0);
                }}
                style={{ width: 18, height: 18 }}
              />
              ซื้อชุดนักเรียน (+1,500 บาท)
            </label>

            {chargeUniform && (
              <label className="full-field">
                ส่วนลดค่าชุด
                <select
                  value={uniformDiscountPercent}
                  onChange={(e) => setUniformDiscountPercent(Number(e.target.value))}
                >
                  {[0, 10, 20, 30, 40, 50].map((percent) => (
                    <option key={percent} value={percent}>
                      {percent === 0 ? "ไม่ลด" : `ลด ${percent}%`}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </>
        )}
        </div>

        <div className="modal-actions">
          <button type="button" className="secondary" onClick={() => { resetPhoto(); setModal(false); }}>ยกเลิก</button>
          <button className="primary" disabled={busy}>{busy ? (photoFile ? "กำลังอัปโหลดรูป..." : "กำลังบันทึก...") : "บันทึกข้อมูล"}</button>
        </div>
      </form>
    </div>}

    {packageModal && <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setPackageModal(false)}>
      <form className="modal" onSubmit={renewPackage}>
        <div className="modal-head">
          <div><h2>ซื้อ / ต่อแพ็กเกจ</h2><p>{selectedFresh?.first_name} {selectedFresh?.last_name}</p></div>
          <button type="button" className="icon-btn" onClick={() => setPackageModal(false)}><X/></button>
        </div>
        <div className="form-grid">
          <label className="full-field">แพ็กเกจใหม่<select value={packageForm.package_type} onChange={(e) => setPackageForm({ ...packageForm, package_type: e.target.value })}>{PACKAGE_OPTIONS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
          <label className="full-field">วิธีต่อแพ็กเกจ<select value={packageForm.renewal_mode} onChange={(e) => setPackageForm({ ...packageForm, renewal_mode: e.target.value })}><option value="restart">เริ่มใหม่ (ไม่สะสมของเดิม)</option><option value="accumulate">สะสมจากแพ็กเกจเดิม</option></select></label>
          <label className="full-field" style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            cursor: "pointer"
          }}>
            <input
              type="checkbox"
              checked={chargeUniform}
              onChange={(e) => {
                setChargeUniform(e.target.checked);
                if (!e.target.checked) setUniformDiscountPercent(0);
              }}
              style={{ width: 18, height: 18 }}
            />
            ซื้อชุดนักเรียน (+1,500 บาท)
          </label>

          {chargeUniform && (
            <label className="full-field">
              ส่วนลดค่าชุด
              <select
                value={uniformDiscountPercent}
                onChange={(e) => setUniformDiscountPercent(Number(e.target.value))}
              >
                {[0, 10, 20, 30, 40, 50].map((percent) => (
                  <option key={percent} value={percent}>
                    {percent === 0 ? "ไม่ลด" : `ลด ${percent}%`}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <p className="form-hint">การสะสมจะยกยอดครั้งเรียนและต่อวันหมดอายุเมื่อเป็นแพ็กเกจแบบจำกัดครั้งเหมือนกัน หรือขยายวันหมดอายุเมื่อเป็น Unlimited เหมือนกัน หากเปลี่ยนประเภท ระบบจะเริ่มแพ็กเกจใหม่โดยไม่แปลงครั้งเรียนเป็นเวลา</p>
        <div className="modal-actions">
          <button type="button" className="secondary" onClick={() => setPackageModal(false)}>ยกเลิก</button>
          <button className="primary" disabled={busy}>{busy ? "กำลังบันทึก..." : "ยืนยันแพ็กเกจ"}</button>
        </div>
      </form>
    </div>}
  </div>;
}
