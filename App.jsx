
import React, { useEffect, useMemo, useState } from 'react'

const POMODORO_URL = 'https://adhimix-focuswork-app.netlify.app/';

const todayKey = () => new Date().toISOString().slice(0, 10);
const uid = () => Math.random().toString(36).slice(2, 9);

const initialState = {
  tasks: [],
  today: {
    date: todayKey(),
    mode: 'MIT',
    mitIds: [],
    bigId: null,
    mediumIds: [],
    smallIds: [],
  },
};

export default function App() {
  const [state, setState] = useState(() => {
    const raw = localStorage.getItem('focusPlannerState:v1');
    try {
      const s = raw ? JSON.parse(raw) : null;
      if (s && s.today?.date !== todayKey()) {
        return { tasks: s.tasks || [], today: { ...initialState.today, mode: s.today?.mode || 'MIT' } }
      }
      return s || initialState;
    } catch {
      return initialState;
    }
  });

  useEffect(() => {
    try { localStorage.setItem('focusPlannerState:v1', JSON.stringify(state)); } catch {}
  }, [state]);

  const { tasks, today } = state;
  const taskMap = useMemo(() => Object.fromEntries(tasks.map(t => [t.id, t])), [tasks]);

  const mitTasks = today.mode === 'MIT'
    ? today.mitIds.map(id => taskMap[id]).filter(Boolean)
    : [today.bigId && taskMap[today.bigId], ...today.mediumIds.map(id => taskMap[id])].filter(Boolean);
  const mitDone = mitTasks.filter(t => t.status === 'done').length;
  const mitTotal = mitTasks.length;

  const [helpOpen, setHelpOpen] = useState(false);
  useEffect(() => {
    if (!localStorage.getItem('fp:seenHelpV1')) {
      setHelpOpen(true);
      localStorage.setItem('fp:seenHelpV1', '1');
    }
  }, []);

  function addTask({ title, notes }) {
    const t = { id: uid(), title: (title || 'Untitled').trim(), notes: notes || '', status: 'todo', createdAt: Date.now(), completedAt: null };
    if (!t.title) return;
    setState(s => ({ ...s, tasks: [t, ...s.tasks] }));
  }
  function toggleDone(id) {
    setState(s => ({ ...s, tasks: s.tasks.map(t => t.id === id ? { ...t, status: t.status === 'done' ? 'todo' : 'done', completedAt: t.status === 'done' ? null : Date.now() } : t) }));
  }
  function deleteTask(id) {
    setState(s => ({
      ...s,
      tasks: s.tasks.filter(t => t.id !== id),
      today: {
        ...s.today,
        mitIds: s.today.mitIds.filter(x => x !== id),
        bigId: s.today.bigId === id ? null : s.today.bigId,
        mediumIds: s.today.mediumIds.filter(x => x !== id),
        smallIds: s.today.smallIds.filter(x => x !== id),
      },
    }));
  }
  function setMode(mode) { setState(s => ({ ...s, today: { ...s.today, mode } })); }
  function addMIT(id) {
    setState(s => {
      if (s.today.mitIds.includes(id)) return s;
      if (s.today.mitIds.length >= 3) { alert('Maksimal 3 MIT.'); return s; }
      return { ...s, today: { ...s.today, mitIds: [...s.today.mitIds, id] } };
    });
  }
  function removeMIT(id) { setState(s => ({ ...s, today: { ...s.today, mitIds: s.today.mitIds.filter(x => x !== id) } })); }
  function removeFromSections(plan, id) {
    return { ...plan, mitIds: plan.mitIds.filter(x => x !== id), mediumIds: plan.mediumIds.filter(x => x !== id), smallIds: plan.smallIds.filter(x => x !== id), bigId: plan.bigId === id ? null : plan.bigId };
  }
  function addBig(id) { setState(s => { const p = s.today.bigId && s.today.bigId !== id ? (confirm('Ganti Big?') ? s.today : null) : s.today; if (!p) return s; const w = removeFromSections(p, id); return { ...s, today: { ...w, bigId: id } }; }); }
  function addMedium(id) { setState(s => { if (s.today.mediumIds.includes(id)) return s; if (s.today.mediumIds.length >= 3) { alert('Slot Medium penuh (3).'); return s; } const w = removeFromSections(s.today, id); return { ...s, today: { ...w, mediumIds: [...w.mediumIds, id] } }; }); }
  function addSmall(id) { setState(s => { if (s.today.smallIds.includes(id)) return s; if (s.today.smallIds.length >= 5) { alert('Slot Small penuh (5).'); return s; } const w = removeFromSections(s.today, id); return { ...s, today: { ...w, smallIds: [...w.smallIds, id] } }; }); }
  function removeFrom135(section, id) { setState(s => { const t = { ...s.today }; if (section === 'big') t.bigId = t.bigId === id ? null : t.bigId; if (section === 'medium') t.mediumIds = t.mediumIds.filter(x => x !== id); if (section === 'small') t.smallIds = t.smallIds.filter(x => x !== id); return { ...s, today: t }; }); }

  return (
    <div className="mx-auto max-w-5xl p-6 text-slate-900">
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Focus Planner — MIT / 1–3–5</h1>
          <p className="text-sm text-slate-600">Tanggal: <span className="font-medium">{today.date}</span> · Offline-first</p>
        </div>
        <div className="flex items-center gap-2 self-start">
          <ModeToggle mode={today.mode} onChange={setMode} />
          <button onClick={() => setHelpOpen(true)} className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50">Panduan</button>
        </div>
      </header>

      {helpOpen && <HelpModal onClose={() => setHelpOpen(false)} />}

      <MITInfo />

      <AddTaskBar onAdd={addTask} />

      {today.mode === 'MIT' ? (
        <section className="mt-6">
          <h2 className="mb-3 text-lg font-semibold">🎯 Tiga MIT Hari Ini <span className="text-slate-500">({today.mitIds.length}/3)</span></h2>
          <p className="mb-4 text-sm text-slate-600">MIT = <span className="font-medium">Most Important Tasks</span> (tugas paling penting). Maksimal 3 per hari. Pilih dari Backlog di bawah.</p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[0,1,2].map((slot) => {
              const id = today.mitIds[slot];
              const t = id ? taskMap[id] : null;
              return (
                <div key={slot} className="rounded-2xl border border-slate-200 p-4 shadow-sm">
                  <div className="mb-2 flex items-center justify-between">
                    <div className="text-xs uppercase tracking-wide text-slate-500">MIT #{slot+1}</div>
                    <CapBadge used={today.mitIds.length} cap={3} />
                  </div>
                  {t ? (
                    <TaskCard
                      task={t}
                      isMIT
                      actions={
                        <div className="flex items-center gap-2">
                          <FocusBtn />
                          <button onClick={() => toggleDone(t.id)} className="rounded-xl border px-3 py-1 text-sm hover:bg-slate-50">
                            {t.status === 'done' ? 'Tandai belum' : 'Tandai selesai'}
                          </button>
                          <button onClick={() => removeMIT(t.id)} className="rounded-xl border px-3 py-1 text-sm hover:bg-slate-50">Lepas</button>
                          <button onClick={() => deleteTask(t.id)} className="rounded-xl border px-3 py-1 text-sm text-rose-600 hover:bg-rose-50">Hapus</button>
                        </div>
                      }
                    />
                  ) : (
                    <EmptySlot>
                      <BacklogPicker tasks={tasks} excludeIds={today.mitIds} onPick={(id) => addMIT(id)} label="Pilih dari Backlog" />
                    </EmptySlot>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="mt-6">
          <h2 className="mb-3 text-lg font-semibold">🧱 Mode 1–3–5 — 1 Big · 3 Medium · 5 Small</h2>
          <p className="mb-4 text-sm text-slate-600">MIT = <span className="font-medium">Most Important Tasks</span>. Di mode ini: <span className="font-medium">Big = MIT #1</span>, dan <span className="font-medium">dua Medium pertama = MIT #2 & #3</span>.</p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 p-4 shadow-sm">
              <div className="mb-2 flex items-center justify-between">
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500">Big (MIT)</div>
                  <div className="text-sm text-slate-500">Prioritas #1 (60–120 menit)</div>
                </div>
                <CapBadge used={today.bigId ? 1 : 0} cap={1} />
              </div>
              {today.bigId && taskMap[today.bigId] ? (
                <TaskCard
                  task={taskMap[today.bigId]}
                  isMIT
                  actions={
                    <div className="flex items-center gap-2">
                      <FocusBtn />
                      <button onClick={() => { if (today.bigId) toggleDone(today.bigId); }} className="rounded-xl border px-3 py-1 text-sm hover:bg-slate-50">
                        {taskMap[today.bigId].status === 'done' ? 'Tandai belum' : 'Tandai selesai'}
                      </button>
                      <button onClick={() => { if (today.bigId) removeFrom135('big', today.bigId); }} className="rounded-xl border px-3 py-1 text-sm hover:bg-slate-50">Lepas</button>
                    </div>
                  }
                />
              ) : (
                <EmptySlot>
                  <BacklogPicker tasks={tasks} excludeIds={[today.bigId, ...today.mediumIds, ...today.smallIds].filter(Boolean)} onPick={addBig} label="Pilih Big dari Backlog" />
                </EmptySlot>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 p-4 shadow-sm">
              <div className="mb-2 flex items-center justify-between">
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500">Medium (≤3)</div>
                  <div className="text-sm text-slate-500">2 tugas pertama dihitung MIT</div>
                </div>
                <CapBadge used={today.mediumIds.length} cap={3} />
              </div>
              <div className="flex flex-col gap-3">
                {today.mediumIds.map((id, idx) => (
                  <TaskCard
                    key={id}
                    task={taskMap[id]}
                    isMIT={idx < 2}
                    actions={
                      <div className="flex items-center gap-2">
                        {idx < 2 && <FocusBtn />}
                        <button onClick={() => toggleDone(id)} className="rounded-xl border px-3 py-1 text-sm hover:bg-slate-50">
                          {taskMap[id].status === 'done' ? 'Tandai belum' : 'Tandai selesai'}
                        </button>
                        <button onClick={() => removeFrom135('medium', id)} className="rounded-xl border px-3 py-1 text-sm hover:bg-slate-50">Lepas</button>
                      </div>
                    }
                  />
                ))}
                {today.mediumIds.length < 3 && (
                  <EmptySlot>
                    <BacklogPicker tasks={tasks} excludeIds={[today.bigId, ...today.mediumIds, ...today.smallIds].filter(Boolean)} onPick={addMedium} label="Tambah Medium" />
                  </EmptySlot>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 p-4 shadow-sm">
              <div className="mb-2 flex items-center justify-between">
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500">Small (≤5)</div>
                  <div className="text-sm text-slate-500">Quick wins ≤ 15–20 menit</div>
                </div>
                <CapBadge used={today.smallIds.length} cap={5} />
              </div>
              <div className="flex flex-col gap-3">
                {today.smallIds.map(id => (
                  <TaskCard
                    key={id}
                    task={taskMap[id]}
                    actions={
                      <div className="flex items-center gap-2">
                        <button onClick={() => toggleDone(id)} className="rounded-xl border px-3 py-1 text-sm hover:bg-slate-50">
                          {taskMap[id].status === 'done' ? 'Tandai belum' : 'Tandai selesai'}
                        </button>
                        <button onClick={() => removeFrom135('small', id)} className="rounded-xl border px-3 py-1 text-sm hover:bg-slate-50">Lepas</button>
                      </div>
                    }
                  />
                ))}
                {today.smallIds.length < 5 && (
                  <EmptySlot>
                    <BacklogPicker tasks={tasks} excludeIds={[today.bigId, ...today.mediumIds, ...today.smallIds].filter(Boolean)} onPick={addSmall} label="Tambah Small" />
                  </EmptySlot>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="mt-10">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">📋 Backlog Tugas</h2>
          <div className="text-sm text-slate-500">{tasks.length} item</div>
        </div>
        <p className="mb-3 text-sm text-slate-600">Backlog = gudang semua tugas. Pilih item untuk dijadikan MIT/1–3–5. Backlog tidak ikut reset harian.</p>
        {tasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-slate-500">
            Belum ada tugas. Tambahkan tugas melalui bar di atas.
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {tasks.map(t => (
              <li key={t.id} className="rounded-2xl border border-slate-200 p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className={'font-medium ' + (t.status === 'done' ? 'line-through text-slate-400' : '')}>{t.title}</div>
                    {t.notes && <div className="mt-1 text-sm text-slate-500">{t.notes}</div>}
                    <div className="mt-1 text-[11px] uppercase tracking-wide text-slate-400">Dibuat {new Date(t.createdAt).toLocaleString()}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {today.mode === 'MIT' ? (
                      <button onClick={() => addMIT(t.id)} className="rounded-xl border px-3 py-1 text-sm hover:bg-slate-50">+ MIT</button>
                    ) : (
                      <div className="flex gap-2">
                        <button onClick={() => addBig(t.id)} className="rounded-xl border px-3 py-1 text-sm hover:bg-slate-50">+ Big</button>
                        <button onClick={() => addMedium(t.id)} className="rounded-xl border px-3 py-1 text-sm hover:bg-slate-50">+ Med</button>
                        <button onClick={() => addSmall(t.id)} className="rounded-xl border px-3 py-1 text-sm hover:bg-slate-50">+ Small</button>
                      </div>
                    )}
                    <button onClick={() => toggleDone(t.id)} className="rounded-xl border px-3 py-1 text-sm hover:bg-slate-50">{t.status === 'done' ? 'Belum' : 'Selesai'}</button>
                    <button onClick={() => deleteTask(t.id)} className="rounded-xl border px-3 py-1 text-sm text-rose-600 hover:bg-rose-50">Hapus</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="mb-3 text-lg font-semibold">📊 Ringkas Hari Ini</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard label="MIT selesai" value={`${mitDone}/${mitTotal || 0}`} hint="Big + (max 2) Medium di mode 1–3–5" />
        </div>
        <div className="mt-3 text-sm text-slate-500">Tip: klik “Mulai Fokus” di tugas MIT untuk membuka Pomodoro timer.</div>
      </section>

      <footer className="mt-12 border-t pt-6 text-center text-xs text-slate-400">
        Made for Adhimix · v0.2 — PWA-ready (vite-plugin-pwa).
      </footer>
    </div>
  )
}

function ModeToggle({ mode, onChange }) {
  return (
    <div className="inline-flex items-center rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
      <button onClick={() => onChange('MIT')} className={'rounded-xl px-3 py-1.5 text-sm ' + (mode === 'MIT' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-50')}>MIT-only</button>
      <button onClick={() => onChange('135')} className={'rounded-xl px-3 py-1.5 text-sm ' + (mode === '135' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-50')}>1–3–5</button>
    </div>
  )
}

function HelpModal({ onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} />
      <div className="relative z-10 w-[92vw] max-w-xl rounded-2xl bg-white p-5 shadow-xl">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-lg font-semibold">Cara Pakai (30 detik)</h3>
          <button onClick={onClose} className="rounded-lg border px-2 py-1 text-sm hover:bg-slate-50">Tutup</button>
        </div>
        <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700">
          <li>Tambahkan tugas di atas → semuanya masuk <span className="font-medium">Backlog</span> dulu.</li>
          <li>Dari Backlog, pilih untuk isi <span className="font-medium">MIT</span> atau <span className="font-medium">1–3–5</span>.</li>
          <li>Fokus pada <span className="font-medium">MIT #1</span>. Klik <span className="font-medium">Mulai Fokus</span> untuk buka Pomodoro.</li>
          <li>Rencana harian auto reset tiap hari; Backlog aman tidak terhapus.</li>
          <li>Ganti mode di kanan atas (MIT-only ↔ 1–3–5).</li>
        </ol>
        <div className="mt-4 text-right">
          <button onClick={onClose} className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">Paham</button>
        </div>
      </div>
    </div>
  )
}

function MITInfo() {
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-3">
      <button onClick={() => setOpen(v => !v)} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-700 hover:bg-slate-50">Apa itu MIT?</button>
      {open && (
        <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <div className="mb-1 font-medium">MIT (Most Important Tasks)</div>
          <ul className="list-disc space-y-1 pl-5">
            <li>Pilih maksimal 3 tugas paling berdampak untuk hari ini.</li>
            <li>Kerjakan berurutan mulai #1, idealnya dengan Pomodoro.</li>
            <li>Di mode 1–3–5: <span className="font-medium">Big = MIT #1</span>, <span className="font-medium">dua Medium pertama = MIT #2 & #3</span>.</li>
          </ul>
        </div>
      )}
    </div>
  )
}

function AddTaskBar({ onAdd }) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');

  function submit(e) {
    e?.preventDefault?.();
    if (!title.trim()) return;
    onAdd({ title, notes });
    setTitle('');
    setNotes('');
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 md:flex-row md:items-end">
        <div className="flex-1">
          <label className="mb-1 block text-xs font-medium text-slate-600">Judul tugas</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Contoh: Finalisasi rubric evaluasi MT" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-400" />
        </div>
        <div className="flex-1">
          <label className="mb-1 block text-xs font-medium text-slate-600">Catatan (opsional)</label>
          <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Detail singkat / next step" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-400" />
        </div>
        <button type="submit" className="h-10 rounded-xl bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800">Tambah ke Backlog</button>
      </div>
      <div className="mt-2 text-xs text-slate-500">Semua tugas masuk <span className="font-medium">Backlog</span> dulu. Pilih dari Backlog untuk dijadikan <span className="font-medium">MIT</span> atau dimasukkan ke <span className="font-medium">1–3–5</span>.</div>
    </form>
  )
}

function CapBadge({ used, cap }) { return <div className="flex items-center gap-1 text-xs"><span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700">{used}/{cap}</span></div> }
function TaskCard({ task, isMIT=false, actions }) {
  return (
    <div className="rounded-xl border border-slate-200 p-3">
      <div className="mb-1 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">{isMIT && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">MIT</span>}</div>
        {actions}
      </div>
      <div className={'font-medium ' + (task.status === 'done' ? 'line-through text-slate-400' : '')}>{task.title}</div>
      {task.notes && <div className="mt-1 text-sm text-slate-500">{task.notes}</div>}
    </div>
  )
}
function EmptySlot({ children }) { return <div className="flex min-h-[104px] items-center justify-center rounded-xl border border-dashed border-slate-300 p-3 text-sm text-slate-500">{children}</div> }
function BacklogPicker({ tasks, excludeIds = [], onPick, label = 'Pilih' }) {
  const [q, setQ] = useState('');
  const items = tasks.filter(t => !excludeIds.includes(t.id) && t.status !== 'done' && t.title.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="w-full">
      <div className="mb-2"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari backlog…" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-400" /></div>
      {items.length === 0 ? <div className="text-center text-xs text-slate-400">Tidak ada item yang cocok</div> : (
        <ul className="max-h-40 space-y-2 overflow-auto">
          {items.map(t => (<li key={t.id} className="flex items-center justify-between gap-2"><div className="truncate text-sm">{t.title}</div><button onClick={() => onPick(t.id)} className="rounded-xl border px-2 py-1 text-xs hover:bg-slate-50">{label}</button></li>))}
        </ul>
      )}
    </div>
  )
}
function FocusBtn() { return <a href={POMODORO_URL} target="_blank" rel="noreferrer" className="rounded-xl border bg-white px-3 py-1 text-sm hover:bg-slate-50" title="Buka Pomodoro timer">Mulai Fokus</a> }
function StatCard({ label, value, hint }) { return (<div className="rounded-2xl border border-slate-200 p-4 text-center shadow-sm"><div className="text-2xl font-bold">{value}</div><div className="mt-1 text-sm text-slate-600">{label}</div>{hint && <div className="mt-1 text-xs text-slate-400">{hint}</div>}</div>) }
