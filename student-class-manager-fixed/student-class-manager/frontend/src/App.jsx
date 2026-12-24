
import { useEffect, useMemo, useState } from "react";
import {
  Users, Plus, Search, Check, Trash2, GraduationCap,
  AlertCircle, Sparkles, BookOpen, UserPlus, Loader2,
  CalendarDays, X, CheckCircle2
} from "lucide-react";
import "./style.css";

const API = (import.meta.env.VITE_API_URL || "http://localhost:3000/api").replace(/\/$/, "");

export default function App() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState([]);
  const [deleting, setDeleting] = useState([]);
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    age: "",
    remaining_sessions: 10
  });

  async function req(path, opts = {}) {
    const r = await fetch(API + path, {
      headers: { "Content-Type": "application/json" },
      ...opts
    });
    const d = r.status === 204 ? null : await r.json();
    if (!r.ok) throw Error(d?.error || d?.errors?.join(", ") || "Request failed");
    return d;
  }

  async function load() {
    try {
      setStudents(await req("/students"));
      setError("");
    } catch (e) {
      setError("โหลดข้อมูลไม่สำเร็จ: " + e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function notify(message) {
    setSuccess(message);
    setTimeout(() => setSuccess(""), 3000);
  }

  async function add(e) {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    setError("");

    try {
      await req("/students", {
        method: "POST",
        body: JSON.stringify({
          student: {
            ...form,
            age: form.age || null,
            remaining_sessions: Number(form.remaining_sessions)
          }
        })
      });

      setForm({
        first_name: "",
        last_name: "",
        age: "",
        remaining_sessions: 10
      });
      setShowForm(false);
      await load();
      notify("เพิ่มนักเรียนเรียบร้อยแล้ว");
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function check(id) {
    if (checking.includes(id)) return;

    setChecking(prev => [...prev, id]);
    setError("");

    try {
      await req(`/students/${id}/check_in`, { method: "POST" });
      await load();
      notify("เช็กชื่อเรียบร้อย หักครั้งเรียนแล้ว");
    } catch (e) {
      setError(e.message);
    } finally {
      setChecking(prev => prev.filter(x => x !== id));
    }
  }

  async function del(id) {
    if (!confirm("ต้องการลบนักเรียนคนนี้ใช่ไหม?")) return;

    setDeleting(prev => [...prev, id]);
    try {
      await req(`/students/${id}`, { method: "DELETE" });
      await load();
      notify("ลบนักเรียนเรียบร้อยแล้ว");
    } catch (e) {
      setError(e.message);
    } finally {
      setDeleting(prev => prev.filter(x => x !== id));
    }
  }

  const list = useMemo(() =>
    students.filter(s =>
      `${s.first_name} ${s.last_name}`.toLowerCase().includes(search.toLowerCase())
    ), [students, search]
  );

  const lowSessions = students.filter(s => Number(s.remaining_sessions) <= 2).length;
  const totalSessions = students.reduce(
    (sum, s) => sum + Number(s.remaining_sessions || 0), 0
  );

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><GraduationCap size={25} /></div>
          <div>
            <strong>Classroom</strong>
            <span>MANAGEMENT</span>
          </div>
        </div>

        <div className="side-label">MENU</div>
        <div className="side-link active">
          <Users size={19} /> นักเรียนทั้งหมด
        </div>
        <div className="side-note">
          <Sparkles size={17} />
          <div>
            <strong>จัดการคลาสของคุณ</strong>
            <p>ทุกอย่างเกี่ยวกับนักเรียน อยู่ในที่เดียว</p>
          </div>
        </div>
        <div className="sidebar-bottom">
          <span className="online-dot" /> ระบบพร้อมใช้งาน
        </div>
      </aside>

      <section className="main-content">
        <header className="topbar">
          <div>
            <div className="breadcrumb">Workspace / Students</div>
            <h1>จัดการนักเรียน</h1>
            <p>ติดตามข้อมูลและจัดการการเข้าเรียนของนักเรียน</p>
          </div>
          <div className="today">
            <CalendarDays size={17} />
            {new Date().toLocaleDateString("th-TH", {
              day: "numeric", month: "long", year: "numeric"
            })}
          </div>
        </header>

        {error && (
          <div className="alert error-alert">
            <AlertCircle size={19} />
            <span>{error}</span>
            <button onClick={() => setError("")}><X size={17} /></button>
          </div>
        )}

        {success && (
          <div className="alert success-alert">
            <CheckCircle2 size={19} />
            {success}
          </div>
        )}

        <section className="welcome-banner">
          <div className="welcome-text">
            <span className="eyebrow">YOUR CLASS OVERVIEW</span>
            <h2>ดูแลคลาสให้เป็นเรื่องง่าย ✨</h2>
            <p>จัดการรายชื่อนักเรียนและเช็กชื่อได้ในไม่กี่คลิก</p>
          </div>
          <div className="banner-decoration"><GraduationCap size={105} /></div>
        </section>

        <section className="stats-grid">
          <div className="stat-card">
            <div className="stat-top">
              <span>นักเรียนทั้งหมด</span>
              <div className="stat-icon purple"><Users size={20} /></div>
            </div>
            <strong>{students.length}</strong>
            <small>คนในระบบ</small>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>ครั้งเรียนคงเหลือ</span>
              <div className="stat-icon blue"><BookOpen size={20} /></div>
            </div>
            <strong>{totalSessions}</strong>
            <small>รวมทุกคอร์ส</small>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>ใกล้หมดคอร์ส</span>
              <div className="stat-icon orange"><AlertCircle size={20} /></div>
            </div>
            <strong>{lowSessions}</strong>
            <small>เหลือไม่เกิน 2 ครั้ง</small>
          </div>
        </section>

        <section className="student-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">STUDENT DIRECTORY</span>
              <h2>รายชื่อนักเรียน</h2>
              <p>เลือกนักเรียนเพื่อเช็กชื่อเข้าเรียน</p>
            </div>
            <button className="primary-btn" onClick={() => setShowForm(!showForm)}>
              {showForm ? <X size={18} /> : <UserPlus size={18} />}
              {showForm ? "ปิดฟอร์ม" : "เพิ่มนักเรียน"}
            </button>
          </div>

          {showForm && (
            <form className="add-form" onSubmit={add}>
              <div className="form-title">
                <div className="stat-icon purple"><UserPlus size={19} /></div>
                <div>
                  <strong>เพิ่มนักเรียนใหม่</strong>
                  <p>กรอกข้อมูลนักเรียนให้ครบถ้วน</p>
                </div>
              </div>

              <div className="form-grid">
                <label>
                  ชื่อ
                  <input required value={form.first_name}
                    placeholder="ชื่อจริง"
                    onChange={e => setForm({ ...form, first_name: e.target.value })} />
                </label>
                <label>
                  นามสกุล
                  <input required value={form.last_name}
                    placeholder="นามสกุล"
                    onChange={e => setForm({ ...form, last_name: e.target.value })} />
                </label>
                <label>
                  อายุ
                  <input type="number" min="1" value={form.age}
                    placeholder="อายุ (ปี)"
                    onChange={e => setForm({ ...form, age: e.target.value })} />
                </label>
                <label>
                  จำนวนครั้งเรียน
                  <input required type="number" min="0"
                    value={form.remaining_sessions}
                    onChange={e => setForm({ ...form, remaining_sessions: e.target.value })} />
                </label>
              </div>

              <div className="form-actions">
                <button type="button" className="secondary-btn"
                  onClick={() => setShowForm(false)}>ยกเลิก</button>
                <button className="primary-btn" disabled={saving}>
                  {saving ? <Loader2 className="spin" size={18} /> : <Plus size={18} />}
                  {saving ? "กำลังบันทึก..." : "บันทึกนักเรียน"}
                </button>
              </div>
            </form>
          )}

          <div className="toolbar">
            <div className="search-box">
              <Search size={19} />
              <input placeholder="ค้นหาชื่อหรือนามสกุล..."
                value={search} onChange={e => setSearch(e.target.value)} />
              {search && <button onClick={() => setSearch("")}><X size={16} /></button>}
            </div>
            <span className="result-count">{list.length} คน</span>
          </div>

          {loading ? (
            <div className="empty-state">
              <Loader2 className="spin" size={30} />
              <p>กำลังโหลดข้อมูล...</p>
            </div>
          ) : list.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon"><Users size={30} /></div>
              <strong>{search ? "ไม่พบชื่อนักเรียน" : "ยังไม่มีนักเรียนในระบบ"}</strong>
              <p>{search ? "ลองค้นหาด้วยชื่ออื่น" : "เริ่มต้นด้วยการเพิ่มนักเรียนคนแรกของคุณ"}</p>
              {!search && <button className="primary-btn" onClick={() => setShowForm(true)}>
                <Plus size={18} /> เพิ่มนักเรียน
              </button>}
            </div>
          ) : (
            <div className="student-list">
              {list.map((s, index) => {
                const remaining = Number(s.remaining_sessions);
                const isLow = remaining <= 2;
                const isChecking = checking.includes(s.id);
                const isDeleting = deleting.includes(s.id);

                return (
                  <article className="student-row" key={s.id}>
                    <div className="student-avatar">
                      {(s.first_name || "?").charAt(0)}
                    </div>

                    <div className="student-info">
                      <strong>{s.first_name} {s.last_name}</strong>
                      <span>{s.age ? `${s.age} ปี` : "ไม่ระบุอายุ"} · นักเรียน #{index + 1}</span>
                    </div>

                    <div className="session-info">
                      <div className="session-number">
                        <strong>{remaining}</strong>
                        <span>ครั้ง</span>
                      </div>
                      <div className="session-track">
                        <div className={`session-fill ${isLow ? "low" : ""}`}
                          style={{ width: `${Math.min(100, remaining / 10 * 100)}%` }} />
                      </div>
                      <small className={isLow ? "low-text" : ""}>
                        {remaining <= 0 ? "หมดคอร์ส" : isLow ? "ใกล้หมดคอร์ส" : "คงเหลือ"}
                      </small>
                    </div>

                    <div className="student-actions">
                      <button className="check-btn"
                        disabled={remaining <= 0 || isChecking || isDeleting}
                        onClick={() => check(s.id)}>
                        {isChecking ? <Loader2 className="spin" size={17} /> : <Check size={18} />}
                        {isChecking ? "กำลังเช็ก..." : "เช็กชื่อ"}
                      </button>
                      <button className="delete-btn" title="ลบนักเรียน"
                        disabled={isDeleting || isChecking}
                        onClick={() => del(s.id)}>
                        {isDeleting ? <Loader2 className="spin" size={17} /> : <Trash2 size={17} />}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="footer">
          <span>CLASSROOM MANAGEMENT</span>
          <span>Made for your class ✦</span>
        </footer>
      </section>
    </main>
  );
}
