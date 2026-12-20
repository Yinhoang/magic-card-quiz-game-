import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import {
  Heart,
  Zap,
  Layers,
  Swords,
  SkipForward,
  Trophy,
  Copy,
  Check,
  ShieldAlert,
} from 'lucide-react';
import CountdownBar from './components/CountdownBar';
import CardItem from './components/CardItem';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';
const socket = io(SOCKET_URL);

// Component con hiển thị thanh HP & Mana của 1 người chơi
function PlayerHUD({ player, isMe }) {
  if (!player) {
    return (
      <div className="bg-slate-800/70 border border-slate-700 rounded-xl p-4 text-center text-slate-400 animate-pulse">
        Đang chờ đối thủ vào phòng...
      </div>
    );
  }

  const hp = Math.max(0, player.hp ?? 20);
  const hpPercent = Math.min(100, (hp / 20) * 100);
  const mana = player.mana ?? 0;
  const deckLeft = player.deckCount ?? player.deck?.length ?? 0;

  return (
    <div
      className={`rounded-xl p-4 border-2 ${
        isMe
          ? 'bg-slate-800/90 border-sky-500/70'
          : 'bg-slate-800/70 border-rose-500/50'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="font-bold text-lg text-white">
            {player.name} {isMe && <span className="text-xs text-sky-400">(Bạn)</span>}
          </span>
          {!isMe && player.submittedCard && (
            <span className="text-xs bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full">
              Đã chọn bài
            </span>
          )}
          {!isMe && player.submittedAnswer && (
            <span className="text-xs bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full">
              Đã trả lời
            </span>
          )}
        </div>

        {/* Bộ bài & Số lá trên tay */}
        <div className="flex items-center gap-3 text-xs text-slate-300">
          {!isMe && (
            <span className="bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-700">
              Trên tay: <b>{player.handCount ?? 0}</b>/7
            </span>
          )}
          <span className="inline-flex items-center gap-1 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-700">
            <Layers className="w-3.5 h-3.5 text-amber-400" />
            Bộ bài: <b>{deckLeft}</b>
          </span>
        </div>
      </div>

      {/* Thanh HP & 5 viên Mana */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
        <div>
          <div className="flex justify-between text-xs font-bold mb-1">
            <span className="flex items-center gap-1 text-rose-400">
              <Heart className="w-3.5 h-3.5 fill-rose-500" /> Máu (HP)
            </span>
            <span className="text-white">{hp} / 20</span>
          </div>
          <div className="h-3 bg-slate-950 rounded-full overflow-hidden border border-slate-700">
            <div
              className="h-full bg-gradient-to-r from-rose-600 to-rose-400 transition-all duration-300"
              style={{ width: `${hpPercent}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs font-bold mb-1">
            <span className="flex items-center gap-1 text-sky-400">
              <Zap className="w-3.5 h-3.5 fill-sky-400" /> Năng lượng (Mana)
            </span>
            <span className="text-sky-300">{mana} / 5</span>
          </div>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <div
                key={n}
                className={`h-3 flex-1 rounded-full transition-all ${
                  n <= mana
                    ? 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.8)]'
                    : 'bg-slate-950 border border-slate-700'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [name, setName] = useState('');
  const [inputCode, setInputCode] = useState('');
  const [state, setState] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [shortText, setShortText] = useState('');
  const [selectedMulligan, setSelectedMulligan] = useState([]);
  const [activeCard, setActiveCard] = useState(null);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    socket.on('game_state', (newState) => {
      setState(newState);
      setError('');
      if (newState.phase !== 'PLAY_CARD') setActiveCard(null);
      if (newState.phase !== 'MULLIGAN') setSelectedMulligan([]);
    });
    socket.on('error_msg', (msg) => setError(msg));

    return () => {
      socket.off('game_state');
      socket.off('error_msg');
    };
  }, []);

  const copyRoomCode = (code) => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const guideModal = showGuide && (
  <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
    <div className="bg-slate-900 border-2 border-amber-500/60 text-white max-w-2xl w-full max-h-[90vh] rounded-2xl shadow-2xl flex flex-col">
      {/* Header cố định */}
      <div className="flex justify-between items-center border-b border-slate-700 px-6 py-4">
        <h2 className="text-xl font-bold text-amber-400">📜 Hướng dẫn chơi</h2>
        <button
          onClick={() => setShowGuide(false)}
          className="text-slate-400 hover:text-red-400 font-bold text-xl cursor-pointer"
        >
          ✕
        </button>
      </div>

      {/* Nội dung cuộn được */}
      <div className="overflow-y-auto px-6 py-4 space-y-5 text-sm text-slate-200">
        {/* 1. Mục tiêu */}
        <section>
          <h3 className="text-amber-300 font-bold mb-1">🎯 Mục tiêu</h3>
          <p>
            Mỗi người chơi có <b>20 HP</b>. Hãy trả lời đúng và nhanh hơn đối thủ để
            gây sát thương. Ai hết HP trước hoặc <b>hết bài để rút</b> sẽ thua.
          </p>
        </section>

        {/* 2. Lá bài */}
        <section>
          <h3 className="text-amber-300 font-bold mb-1">🃏 Lá bài</h3>
          <ul className="list-disc pl-5 space-y-1">
            <li>Bộ bài gồm <b>25 lá</b>: 5 lĩnh vực, mỗi lĩnh vực có 5 lá tương ứng <b>1 đến 5 Mana</b>.</li>
            <li>Lá càng nhiều Mana thì câu hỏi càng khó và gây sát thương càng lớn.</li>
            <li>Mỗi lá có <b>3 câu hỏi</b> để bạn chọn 1 khi tung ra.</li>
          </ul>
        </section>

        {/* 3. Mana */}
        <section>
          <h3 className="text-amber-300 font-bold mb-1">⚡ Mana</h3>
          <ul className="list-disc pl-5 space-y-1">
            <li>Mỗi vòng bạn nhận thêm Mana theo số vòng (vòng 1: 1 Mana, vòng 2: 2 Mana, ...).</li>
            <li>Mana chưa dùng được <b>để dành</b> sang vòng sau, tối đa <b>5 Mana</b>.</li>
            <li>Bạn chỉ ra được lá có số Mana không vượt quá Mana hiện có.</li>
          </ul>
        </section>

        {/* 4. Chuẩn bị */}
        <section>
          <h3 className="text-amber-300 font-bold mb-1">🔄 Chuẩn bị (Mulligan)</h3>
          <p>
            Đầu trận mỗi người bốc <b>4 lá</b>. Bạn được chọn các lá muốn đổi và
            chỉ được đổi <b>1 lần duy nhất</b>.
          </p>
        </section>

        {/* 5. Một vòng chơi */}
        <section>
          <h3 className="text-amber-300 font-bold mb-1">⏱️ Diễn biến mỗi vòng</h3>
          <ol className="list-decimal pl-5 space-y-2">
            <li>
              <b>Ra bài (30 giây):</b> chọn 1 lá bài đủ Mana, chọn 1 trong 3 câu hỏi rồi
              bấm xác nhận. Nếu không muốn ra bài, bấm <b>Skip</b> để tiết kiệm Mana.
            </li>
            <li>
              <b>Trả lời (60 giây):</b> bạn giải câu hỏi do <b>đối thủ</b> tung ra.
              Bấm nộp khi đã chọn đáp án, hoặc <b>Skip</b> nếu không biết. Nộp càng nhanh
              càng có lợi.
            </li>
            <li>
              <b>Tính sát thương:</b> hệ thống dựa vào đúng/sai và thời gian nộp để
              trừ HP, rồi chuyển sang vòng mới.
            </li>
            <li>
              <b>Bốc bài:</b> cuối vòng mỗi người bốc thêm 1 lá. Tay tối đa <b>7 lá</b>,
              bốc vượt quá thì lá bốc thêm bị hủy.
            </li>
          </ol>
        </section>

        {/* 6. Bảng sát thương */}
        <section>
          <h3 className="text-amber-300 font-bold mb-2">💥 Cách tính sát thương</h3>
          <p className="mb-2 text-slate-400">
            Gọi <b>N</b> là số Mana của lá bài được tung ra.
          </p>
          <div className="rounded-xl border border-slate-700 overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-slate-800 text-amber-300">
                <tr>
                  <th className="px-3 py-2">Tình huống</th>
                  <th className="px-3 py-2">Sát thương</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                <tr>
                  <td className="px-3 py-2">1 người đúng, 1 người sai</td>
                  <td className="px-3 py-2">Người sai nhận <b>N</b></td>
                </tr>
                <tr>
                  <td className="px-3 py-2">Cả 2 cùng sai hoặc Skip</td>
                  <td className="px-3 py-2">Mỗi người nhận <b>N/2</b> (làm tròn lên)</td>
                </tr>
                <tr>
                  <td className="px-3 py-2">Cả 2 cùng đúng</td>
                  <td className="px-3 py-2">Người nộp <b>chậm hơn</b> nhận <b>N/2</b> (làm tròn xuống)</td>
                </tr>
                <tr>
                  <td className="px-3 py-2">Cả 2 đều không ra bài</td>
                  <td className="px-3 py-2">Mỗi người nhận <b>1</b></td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 7. Mẹo */}
        <section>
          <h3 className="text-amber-300 font-bold mb-1">💡 Mẹo nhỏ</h3>
          <ul className="list-disc pl-5 space-y-1">
            <li>Chọn lĩnh vực mình mạnh và đoán lĩnh vực đối thủ yếu để ra bài.</li>
            <li>Dồn Mana vài vòng để tung lá lớn khi đối thủ chủ quan.</li>
            <li>Không chắc đáp án thì Skip còn hơn trả lời sai, vì sai khi đối thủ đúng sẽ chịu trọn sát thương.</li>
          </ul>
        </section>
      </div>

      {/* Footer cố định */}
      <div className="border-t border-slate-700 px-6 py-4">
        <button
          onClick={() => setShowGuide(false)}
          className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold py-2.5 rounded-xl transition cursor-pointer"
        >
          Đã hiểu, quay lại
        </button>
      </div>
    </div>
  </div>
);

  // ================= 1. MÀN HÌNH SẢNH CHỜ (LOBBY) =================
  if (!state) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center">
              <Swords className="w-8 h-8 text-amber-400" />
            </div>          
            <h1 className="text-2xl font-extrabold tracking-wide text-amber-400">
              ĐẤU BÀI TRI THỨC
            </h1>
            <p className="text-xs text-slate-400">
              Đấu trí thời gian thực • 20 HP • 5 Lĩnh vực
            </p>
          </div>

          {error && (
            <div className="bg-red-500/15 border border-red-500/50 text-red-300 text-sm p-3 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Tên hiển thị của bạn</label>
            <input
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:border-amber-400"
              placeholder="Ví dụ: Học bá..."
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <button
            className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold py-3 rounded-xl transition cursor-pointer"
            onClick={() => {
              if (!name.trim()) return setError('Vui lòng nhập tên trước!');
              socket.emit('create_room', name.trim());
            }}
          >
            Tạo phòng đấu mới
          </button>
          <button
                      onClick={() => setShowGuide(true)}
                      className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-2 rounded transition"
                    >
                      ❓ Hướng dẫn chơi
           </button>

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-slate-800" />
            <span className="mx-3 text-xs text-slate-500">HOẶC VÀO PHÒNG</span>
            <div className="flex-grow border-t border-slate-800" />
          </div>

          <div className="flex gap-2">
            <input
              maxLength={4}
              className="w-1/2 bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-center uppercase tracking-widest font-bold outline-none focus:border-sky-400"
              placeholder="MÃ PHÒNG"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value.toUpperCase())}
            />
            <button
              className="w-1/2 bg-sky-600 hover:bg-sky-500 text-white font-bold py-3 rounded-xl transition cursor-pointer"
              onClick={() => {
                if (!name.trim() || !inputCode.trim())
                  return setError('Nhập đủ tên và mã phòng 4 ký tự!');
                socket.emit('join_room', { roomCode: inputCode.trim(), playerName: name.trim() });
              }}
            >
              Tham gia
            </button>
          </div>
        </div>
            {/* ... nút Tạo phòng / Vào phòng ở trên ... */}
          {guideModal}
        </div>
      );
    }

const { roomCode, phase, round, me, opponent, lastLog, winner, timeLeft } = state;
const activeQuestion = state.activeQuestion || state.myAssignedQuestion;
const currentQuestion = me?.myAssignedQuestion || state.myAssignedQuestion || state.activeQuestion || state.currentQuestion;
const endTime = state.endTime || Date.now() + (timeLeft || 60) * 1000;
  // Quy đổi thời lượng tối đa của từng pha để thanh đếm ngược chạy đúng tỷ lệ
  const phaseDuration =
  phase === 'MULLIGAN'
    ? 15
    : phase === 'PLAY_CARD'
    ? 30
    : phase === 'ANSWER'
    ? 60
    : 4;
  const phaseLabel = {
    WAITING: 'Phòng chờ',
    MULLIGAN: 'Đổi bài khởi đầu',
    PLAY_CARD: 'Pha ra bài',
    ANSWER: 'Pha giải câu hỏi',
    ROUND_RESULT: 'Tổng kết lượt',
    GAME_OVER: 'Kết thúc trận đấu',
  }[phase];
  

  // ================= 2. MÀN HÌNH BÀN ĐẤU CHÍNH =================
  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-between p-4 max-w-5xl mx-auto gap-4">
      {/* Thanh tiêu đề trên cùng */}
      <header className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 px-4 py-3 rounded-xl">
        <div className="flex items-center gap-3">
          <button
            onClick={() => copyRoomCode(roomCode)}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 rounded-lg text-sm font-bold text-amber-400"
            title="Bấm để sao chép mã phòng"
          >
            Phòng: {roomCode}
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
          <span className="text-sm text-slate-300">
            Vòng <b className="text-white">{round || 0}</b>
          </span>
        </div>

        <span className="px-3 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-300 text-xs font-bold uppercase tracking-wider">
          {phaseLabel}
        </span>
      </header>

      {/* TẦNG 1: THÔNG SỐ ĐỐI THỦ */}
      <PlayerHUD player={opponent} isMe={false} />

      {/* TẦNG 2: KHU VỰC TRUNG TÂM (ĐỒNG HỒ, TRẠNG THÁI & DIỄN BIẾN) */}
      <main className="flex-1 flex flex-col items-center justify-center bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-5 min-h-[220px]">
        {phase !== 'WAITING' && phase !== 'GAME_OVER' && (
          <CountdownBar endTime={endTime} totalSeconds={phaseDuration} />
        )}

        {/* Màn hình chờ đủ 2 người */}
              {phase === 'WAITING' && (
                <div className="text-center space-y-4">
                  <p className="text-slate-300 text-sm">
                    {opponent ? (
                      <>Đối thủ <b className="text-emerald-400">{opponent.name}</b> đã vào phòng! Sẵn sàng chiến đấu.</>
                    ) : (
                      <>Chia sẻ mã phòng bên dưới cho bạn bè để bắt đầu:</>
                    )}
                  </p>

                  <div className="inline-flex items-center gap-3 bg-slate-950 border border-amber-500/50 px-5 py-2.5 rounded-xl">
                    <span className="text-2xl font-black tracking-widest text-amber-400">{roomCode}</span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(roomCode);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 1500);
                      }}
                      className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1 rounded-lg transition cursor-pointer"
                    >
                      {copied ? 'Đã chép!' : 'Sao chép'}
                    </button>
                  </div>

                  <div className="flex justify-center gap-3 pt-2">
                    <button
                      onClick={() => setShowGuide(true)}
                      className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-5 py-2.5 rounded-xl font-bold transition cursor-pointer"
                    >
                      ❓ Hướng dẫn
                    </button>

                    {opponent && (
                      <button
                        className="bg-purple-600 hover:bg-purple-500 text-white px-5 py-2.5 rounded-xl font-bold transition cursor-pointer"
                        onClick={() => socket.emit('start_game', roomCode)}
                      >
                        Bắt đầu trận đấu
                      </button>
                    )}
                  </div>
                </div>
              )}

        {/* Pha Đổi bài đầu trận (Mulligan) */}
        {phase === 'MULLIGAN' && (
          <div className="text-center space-y-4 w-full">
            <h2 className="text-lg font-bold text-amber-300">
              Chọn các lá muốn đổi lại (1 lần duy nhất)
            </h2>
            <div className="flex justify-center flex-wrap gap-3">
              {me.hand.map((card, i) => {
                const isPicked = selectedMulligan.includes(i);
                return (
                  <CardItem
                    key={card.uid}
                    card={card}
                    selected={isPicked}
                    badgeText={isPicked ? 'ĐỔI' : null}
                    disabled={me.ready}
                    onClick={() =>
                      setSelectedMulligan((prev) =>
                        prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]
                      )
                    }
                  />
                );
              })}
            </div>
            <button
              disabled={me.ready}
              onClick={() =>
                socket.emit('submit_mulligan', { roomCode, replaceIndices: selectedMulligan })
              }
              className="bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-bold px-6 py-2.5 rounded-xl transition cursor-pointer"
            >
              {me.ready
                ? 'Đã chốt bài, đang chờ đối thủ...'
                : selectedMulligan.length > 0
                ? `Đổi ${selectedMulligan.length} lá & Bắt đầu`
                : 'Giữ nguyên bộ bài này'}
            </button>
          </div>
        )}

        {/* Pha Ra bài */}
        {phase === 'PLAY_CARD' && (
          <div className="text-center space-y-3">
            {me.playedAction ? (
              <div className="text-emerald-400 font-bold text-lg">
                Bạn đã chốt hành động! Đang chờ đối thủ ra bài...
              </div>
            ) : (
              <>
                <p className="text-slate-300">
                  Chọn <b>1 lá bài</b> ở bên dưới để tung câu hỏi, hoặc bấm <b>Skip</b> để tích lũy Mana.
                </p>
                <button
                  onClick={() => socket.emit('play_action', { roomCode, type: 'SKIP' })}
                  className="inline-flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-white font-bold px-5 py-2.5 rounded-xl transition cursor-pointer"
                >
                  <SkipForward className="w-4 h-4" /> Skip lượt này (Tích Mana)
                </button>
              </>
            )}
          </div>
        )}

        {/* Pha Tổng kết lượt */}
        {phase === 'ROUND_RESULT' && (
          <div className="max-w-xl w-full bg-amber-500/15 border border-amber-400/50 rounded-xl p-5 text-center space-y-2">
            <div className="flex items-center justify-center gap-2 text-amber-300 font-bold">
              <ShieldAlert className="w-5 h-5" /> KẾT QUẢ LƯỢT ĐẤU
            </div>
            <p className="text-white font-medium text-base">{lastLog}</p>
            <p className="text-xs text-slate-400">Tự động chuyển tiếp sau vài giây...</p>
          </div>
        )}

        {/* Log gần nhất (hiện nhỏ gọn ở các pha khác) */}
        {lastLog && phase !== 'ROUND_RESULT' && phase !== 'WAITING' && (
          <div className="text-xs text-amber-200/90 bg-slate-800/80 border border-slate-700 px-4 py-2 rounded-lg max-w-xl text-center">
            {lastLog}
          </div>
        )}
      </main>

      {/* TẦNG 3: THÔNG SỐ BẠN & BÀI TRÊN TAY */}
      <section className="space-y-3">
        <PlayerHUD player={me} isMe={true} />

        {phase !== 'WAITING' && phase !== 'MULLIGAN' && (
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
            <div className="flex justify-between items-center mb-3 text-xs text-slate-400">
              <span>Bài trên tay bạn ({me.hand.length}/7 lá)</span>
              {phase === 'PLAY_CARD' && !me.playedAction && (
                <span className="text-sky-400">Bấm vào lá bài sáng để chọn câu hỏi</span>
              )}
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2 pt-3 px-1">
              {me.hand.map((card) => {
                const canPlay = phase === 'PLAY_CARD' && !me.playedAction && me.mana >= card.mana;
                return (
                  <div key={card.uid} className="shrink-0">
                    <CardItem
                      card={card}
                      disabled={!canPlay}
                      selected={activeCard?.uid === card.uid}
                      onClick={() => setActiveCard(card)}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* ================= POPUP 1: CHỌN 1 TRONG 3 CÂU HỎI ================= */}
      {phase === 'PLAY_CARD' && activeCard && !me.playedAction && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-amber-400">
                Chọn 1 trong 3 câu hỏi ({activeCard.subject} • {activeCard.mana} Mana)
              </h3>
              <button
                onClick={() => setActiveCard(null)}
                className="text-slate-400 hover:text-white text-sm"
              >
                Đóng ✕
              </button>
            </div>
            <div className="space-y-2.5">
              {activeCard.questions.map((q, qIdx) => (
                <button
                  key={qIdx}
                  onClick={() =>
                    socket.emit('play_action', {
                      roomCode,
                      type: 'CARD',
                      cardUid: activeCard.uid,
                      questionIndex: qIdx,
                    })
                  }
                  className="w-full text-left p-3.5 rounded-xl bg-slate-800 hover:bg-sky-600/30 border border-slate-700 hover:border-sky-400 transition cursor-pointer"
                >
                  <span className="font-bold text-sky-400 mr-2">Câu {qIdx + 1}:</span>
                  <span className="text-slate-100">{q.q}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= POPUP 2: TRẢ LỜI CÂU HỎI ================= */}
      {phase === 'ANSWER' && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border-2 border-amber-500/60 rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl">
            <CountdownBar endTime={endTime} totalSeconds={30} />

            {currentQuestion ? (
              <>
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300">
                    {currentQuestion.subject} • {currentQuestion.mana} Mana
                  </span>
                  <span className="text-slate-400">
                    Từ: {currentQuestion.attackerName || currentQuestion.ownerName}
                  </span>
                </div>

                <h2 className="text-xl font-bold text-white leading-relaxed">
                  {currentQuestion.q}
                </h2>

                {currentQuestion.type === 'short_answer' || !currentQuestion.options?.length ? (
                    <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!shortText.trim() || me.answerRecord) return;
                          socket.emit('submit_answer', { roomCode, textAnswer: shortText.trim() });
                          setShortText(''); // Tự động xóa trắng ô nhập ngay khi gửi
                        }}
                        className="flex flex-col gap-3"
                      >
                      <input
                        type="text"
                        disabled={!!me.answerRecord}
                        value={shortText}
                        onChange={(e) => setShortText(e.target.value)}
                        placeholder="Nhập câu trả lời ngắn gọn..."
                        autoFocus
                        className="w-full p-3.5 rounded-xl bg-slate-800 border border-amber-500/70 text-white placeholder-slate-400 focus:outline-none focus:border-amber-400 disabled:opacity-50"
                      />
                      <button
                        type="submit"
                        disabled={!!me.answerRecord || !shortText.trim()}
                        className="py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold disabled:opacity-50 transition cursor-pointer"
                      >
                        Gửi đáp án tự luận
                      </button>
                    </form>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {currentQuestion.options.map((opt, idx) => (
                        <button
                          key={idx}
                          disabled={!!me.answerRecord}
                          onClick={() => socket.emit('submit_answer', { roomCode, optionIndex: idx })}
                          className="p-4 rounded-xl text-left bg-slate-800 hover:bg-amber-500/20 border border-slate-700 hover:border-amber-400 disabled:opacity-50 transition cursor-pointer"
                        >
                          <span className="font-extrabold text-amber-400 mr-2">
                            {String.fromCharCode(65 + idx)}.
                          </span>
                          <span>{opt}</span>
                        </button>
                      ))}
                    </div>
                  )}

                <div className="flex items-center justify-between pt-2">
                  <button
                    disabled={!!me.answerRecord}
                    onClick={() => socket.emit('submit_answer', { roomCode, optionIndex: -1 })}
                    className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-lg border border-slate-700 disabled:opacity-50 cursor-pointer"
                  >
                    Bỏ qua (Skip)
                  </button>
                  {me.answerRecord && (
                    <span className="text-sm font-bold text-emerald-400">
                      Đã gửi đáp án! Đang chờ đối thủ...
                    </span>
                  )}
                </div>
              </>
            ) : (
              <div className="text-center py-8 space-y-2">
                <p className="text-lg font-bold text-sky-300">Bạn không có câu hỏi nào lượt này</p>
                <p className="text-sm text-slate-400">
                  Đối thủ đã Skip lượt ra bài. Đang chờ đối thủ giải câu hỏi của bạn...
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= POPUP 3: KẾT THÚC TRẬN ĐẤU ================= */}
      {phase === 'GAME_OVER' && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border-2 border-amber-400 rounded-2xl max-w-md w-full p-8 text-center space-y-5 shadow-2xl">
            <Trophy className="w-16 h-16 mx-auto text-amber-400" />
            <h2 className="text-3xl font-extrabold text-white">TRẬN ĐẤU KẾT THÚC</h2>
            <p className="text-lg text-slate-300">
              Người chiến thắng:{' '}
              <span className="font-extrabold text-amber-400">{winner}</span>
            </p>
            {lastLog && <p className="text-sm text-slate-400">{lastLog}</p>}
            <button
              onClick={() => window.location.reload()}
              className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold py-3 rounded-xl transition cursor-pointer"
            >
              Về sảnh chơi ván mới
            </button>
          </div>
        </div>
      )}
      {/* ... toàn bộ giao diện bàn đấu ở trên ... */}
    {guideModal}
  </div>
);
}