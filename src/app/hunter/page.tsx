'use client';
import { useEffect, useState } from 'react';
import { db } from '@/lib/supabase';
import { Crosshair, Minus, Search, LogOut } from 'lucide-react';

const HUNTER_PASSCODE = 'hunterTutorial';

export default function HunterDashboard() {
  const [isAuthed, setIsAuthed] = useState(false);
  const [hunterPass, setHunterPass] = useState('');
  const [authError, setAuthError] = useState('');

  const [searchId, setSearchId] = useState('');
  const [targetPlayer, setTargetPlayer] = useState<any>(null);
  const [deductAmount, setDeductAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState({ text: '', isError: false });

  useEffect(() => {
    if (localStorage.getItem('hunter_session') === 'true') {
      setIsAuthed(true);
    }
  }, []);

  const handleHunterLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (hunterPass === HUNTER_PASSCODE) {
      localStorage.setItem('hunter_session', 'true');
      setIsAuthed(true);
    } else {
      setAuthError('รหัสผ่าน Hunter ไม่ถูกต้อง!');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('hunter_session');
    setIsAuthed(false);
    setHunterPass('');
    setTargetPlayer(null);
    setSearchId('');
    setDeductAmount('');
    setStatusMessage({ text: '', isError: false });
  };

  const handleFindPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage({ text: '', isError: false });
    const cleanId = searchId.trim().toUpperCase();
    if (!cleanId) {
      return setStatusMessage({ text: 'กรุณากรอกรหัสผู้เล่น', isError: true });
    }

    try {
      setLoading(true);
      const { data, error } = await db()
        .from('players')
        .select('*')
        .eq('id', cleanId)
        .maybeSingle();

      if (error || !data) {
        setTargetPlayer(null);
        return setStatusMessage({ text: `ไม่พบผู้เล่นรหัส ${cleanId} ในระบบ`, isError: true });
      }

      setTargetPlayer(data);
      setDeductAmount('');
    } catch {
      setStatusMessage({ text: 'เกิดข้อผิดพลาดในการค้นหาผู้เล่น', isError: true });
    } finally {
      setLoading(false);
    }
  };

  const handleDeductScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetPlayer) return;
    setStatusMessage({ text: '', isError: false });

    const amount = parseInt(deductAmount, 10);
    if (isNaN(amount) || amount <= 0) {
      return setStatusMessage({ text: 'กรุณากรอกจำนวนแต้มที่ต้องการลบให้ถูกต้อง', isError: true });
    }

    try {
      setLoading(true);
      const { data: latestPlayer, error: fetchError } = await db()
        .from('players')
        .select('*')
        .eq('id', targetPlayer.id)
        .single();

      if (fetchError || !latestPlayer) {
        return setStatusMessage({ text: 'ไม่พบข้อมูลผู้เล่นล่าสุด', isError: true });
      }

      const currentScore = latestPlayer.score || 0;
      const newScore = Math.max(0, currentScore - amount);

      const { error: updateError } = await db()
        .from('players')
        .update({ score: newScore })
        .eq('id', targetPlayer.id);

      if (updateError) throw updateError;

      setTargetPlayer({ ...latestPlayer, score: newScore });
      setDeductAmount('');
      setStatusMessage({
        text: `หักแต้ม [${targetPlayer.id}] -${amount} แต้มสำเร็จ (เหลือ ${newScore} แต้ม)`,
        isError: false,
      });
    } catch {
      setStatusMessage({ text: 'เกิดข้อผิดพลาดในการหักแต้ม', isError: true });
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthed) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex justify-center items-center p-4">
        <div className="w-full max-w-sm bg-slate-900 border border-amber-500/20 p-6 rounded-2xl">
          <h1 className="text-xl font-black text-center text-amber-400 uppercase mb-1 flex items-center justify-center gap-2">
            <Crosshair className="w-5 h-5" /> HUNTER ACCESS
          </h1>
          <p className="text-[11px] text-slate-400 text-center mb-4">กรุณากรอกรหัสผ่านสำหรับ Hunter</p>
          <form onSubmit={handleHunterLogin} className="space-y-4">
            <input
              type="password"
              value={hunterPass}
              onChange={(e) => setHunterPass(e.target.value)}
              placeholder="ENTER HUNTER PASSCODE"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-center text-sm font-mono text-white focus:outline-none focus:border-amber-500"
            />
            {authError && <p className="text-xs text-red-400 font-bold text-center">{authError}</p>}
            <button
              type="submit"
              className="w-full bg-amber-600 hover:bg-amber-500 py-3 text-xs font-black rounded-xl uppercase tracking-wider transition"
            >
              UNLOCK HUNTER MODE
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white p-4 max-w-md mx-auto space-y-4">
      <div className="flex justify-between items-center border-b border-slate-800 pb-3">
        <div>
          <h1 className="text-xl font-black text-amber-400 flex items-center gap-1.5">
            <Crosshair className="w-5 h-5" /> HUNTER PANEL
          </h1>
          <p className="text-[10px] text-slate-400 uppercase">ค้นหารหัสผู้เล่นเพื่อหักแต้ม</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="text-xs text-slate-400 hover:text-white flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800"
        >
          <LogOut className="w-3.5 h-3.5" /> ออก
        </button>
      </div>

      {/* ค้นหาผู้เล่น */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
        <label className="text-xs font-bold text-slate-300 uppercase block">1. กรอกรหัสผู้เล่น (Player ID)</label>
        <form onSubmit={handleFindPlayer} className="flex gap-2">
          <input
            type="text"
            value={searchId}
            onChange={(e) => setSearchId(e.target.value)}
            placeholder="เช่น Y01, R05"
            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 uppercase font-mono text-sm text-white focus:outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-amber-600 hover:bg-amber-500 disabled:opacity-50 px-4 py-2.5 rounded-xl text-xs font-black text-white flex items-center gap-1"
          >
            <Search className="w-3.5 h-3.5" /> ค้นหา
          </button>
        </form>
      </div>

      {statusMessage.text && (
        <div
          className={`text-xs p-3 rounded-xl border font-bold text-center ${
            statusMessage.isError
              ? 'text-red-400 bg-red-500/10 border-red-500/20'
              : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
          }`}
        >
          {statusMessage.isError ? '❌ ' : '✅ '} {statusMessage.text}
        </div>
      )}

      {/* แสดงข้อมูลผู้เล่นที่ค้นเจอ + ฟอร์มลบแต้ม */}
      {targetPlayer && (
        <div className="bg-slate-900 border border-amber-500/30 rounded-2xl p-4 space-y-4">
          <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
            <div className="flex justify-between items-center text-xs">
              <div>
                <span className="font-mono font-black text-amber-400 text-base">{targetPlayer.id}</span>
                <span className="ml-2 text-slate-200 font-bold">
                  {targetPlayer.player_name || '(ยังไม่ลงชื่อ)'}
                </span>
              </div>
              <span
                className="font-bold px-2 py-0.5 rounded text-[10px] uppercase text-white"
                style={{ backgroundColor: targetPlayer.team_color || '#334155' }}
              >
                {targetPlayer.team_color || 'NO TEAM'}
              </span>
            </div>
            <div className="flex justify-between items-center pt-1 border-t border-slate-800/80">
              <span className="text-[11px] text-slate-400">
                สถานะ: {targetPlayer.is_active ? '🟢 Active' : '⚪ ยังไม่เปิดใช้งาน'}
              </span>
              <div className="text-right font-mono">
                <span className="text-[10px] text-slate-500 mr-1.5">แต้มปัจจุบัน:</span>
                <span className="text-xl font-black text-emerald-400">{targetPlayer.score ?? 0}</span>
              </div>
            </div>
          </div>

          <form onSubmit={handleDeductScore} className="space-y-3">
            <div>
              <label className="text-xs font-bold text-slate-300 uppercase block mb-1.5">
                2. กรอกจำนวนแต้มที่ต้องการลบ
              </label>
              <input
                type="number"
                min="1"
                value={deductAmount}
                onChange={(e) => setDeductAmount(e.target.value)}
                placeholder="ระบุจำนวนแต้ม เช่น 10"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-center font-mono text-base text-white focus:outline-none focus:border-red-500"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setTargetPlayer(null);
                  setSearchId('');
                  setDeductAmount('');
                  setStatusMessage({ text: '', isError: false });
                }}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
              >
                ล้าง
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-red-600 hover:bg-red-500 disabled:opacity-50 py-2.5 rounded-xl text-xs font-black text-white uppercase tracking-wider flex items-center justify-center gap-1"
              >
                <Minus className="w-4 h-4" /> {loading ? 'กำลังดำเนินการ...' : 'ยืนยันลบแต้ม'}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
