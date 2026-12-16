import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import fs from 'fs';

const app = express();
app.use(cors());
const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: '*' } });

const baseCards = JSON.parse(fs.readFileSync('./questions.json', 'utf-8'));

function createDeck() {
  let deck = [];
  while (deck.length < 25) {
    for (const card of baseCards) {
      if (deck.length < 25) {
        deck.push({ ...card, uid: `${card.id}-${Math.random().toString(36).slice(2, 7)}` });
      }
    }
  }
  return deck.sort(() => Math.random() - 0.5);
}

const rooms = {};
function checkAnswer(question, submission) {
  if (!submission) return false;
  if (question.type === 'short_answer') {
    if (!submission.textAnswer) return false;
    const userText = submission.textAnswer.trim().toLowerCase().replace(/\s+/g, ' ');
    return question.acceptedAnswers.some(
      (ans) => ans.trim().toLowerCase().replace(/\s+/g, ' ') === userText
    );
  }
  // Mặc định là trắc nghiệm
  return submission.optionIndex === question.answer;
}

// Gửi trạng thái riêng cho từng người chơi (ẩn bài đối thủ & chỉ gửi câu hỏi người đó cần giải)
function broadcastRoom(roomCode) {
  const room = rooms[roomCode];
  if (!room) return;

  room.players.forEach((p, idx) => {
    const opp = room.players[1 - idx];
    io.to(p.id).emit('game_state', {
      roomCode,
      phase: room.phase,
      round: room.round,
      endTime: room.endTime,
      me: p,
      opponent: opp
        ? {
            name: opp.name,
            hp: opp.hp,
            mana: opp.mana,
            handCount: opp.hand.length,
            deckCount: opp.deck.length,
            ready: opp.ready,
            submittedCard: !!opp.playedAction,
            submittedAnswer: !!opp.answerRecord,
          }
        : null,
      myAssignedQuestion: p.assignedQuestion || null,
      lastLog: room.lastLog,
      winner: room.winner,
    });
  });
}

function startGame(roomCode) {
  const room = rooms[roomCode];
  room.phase = 'MULLIGAN';
  room.round = 0;
  room.players.forEach((p) => {
    p.hp = 20;
    p.mana = 0;
    p.deck = createDeck();
    p.hand = p.deck.splice(0, 4);
    p.ready = false;
    p.assignedQuestion = null;
  });
  room.endTime = Date.now() + 15000;
  broadcastRoom(roomCode);

  clearTimeout(room.timer);
  room.timer = setTimeout(() => startNewRound(roomCode), 15000);
}

function startNewRound(roomCode) {
  const room = rooms[roomCode];
  if (!room || room.phase === 'GAME_OVER') return;

  room.round += 1;
  room.phase = 'PLAY_CARD';

  for (const p of room.players) {
    if (p.deck.length === 0) {
      room.phase = 'GAME_OVER';
      room.winner = room.players.find((pl) => pl.id !== p.id)?.name || 'Đối thủ';
      room.lastLog = `${p.name} đã rút hết bộ bài và thua cuộc!`;
      broadcastRoom(roomCode);
      return;
    }
    const drawn = p.deck.shift();
    if (p.hand.length < 7) {
      p.hand.push(drawn);
    }
    p.mana = Math.min(5, p.mana + room.round);
    p.playedAction = null;
    p.assignedQuestion = null;
    p.fullAssignedQuestion = null;
    p.answerRecord = null;
  }

  room.endTime = Date.now() + 30000;
  broadcastRoom(roomCode);

  clearTimeout(room.timer);
  room.timer = setTimeout(() => resolvePlayCardPhase(roomCode), 30000);
}

// Giao câu hỏi chéo: P1 nhận câu của P2, P2 nhận câu của P1
function resolvePlayCardPhase(roomCode) {
  const room = rooms[roomCode];
  if (!room || room.phase !== 'PLAY_CARD') return;
  clearTimeout(room.timer);

  room.players.forEach((p) => {
    if (!p.playedAction) p.playedAction = { type: 'SKIP' };
  });

  const [p1, p2] = room.players;

  // Cả 2 cùng Skip -> Mỗi người mất 1 HP
  if (p1.playedAction.type === 'SKIP' && p2.playedAction.type === 'SKIP') {
    p1.hp -= 1;
    p2.hp -= 1;
    room.lastLog = 'Cả 2 đều bỏ lượt ra bài: Mỗi người nhận 1 sát thương!';
    return checkWinOrNextRound(roomCode);
  }

  // P1 nhận câu hỏi từ lá bài P2 đánh (nếu P2 có đánh)
  if (p2.playedAction.type === 'CARD') {
    p1.fullAssignedQuestion = {
      attackerName: p2.name,
      mana: p2.playedAction.card.mana,
      subject: p2.playedAction.card.subject,
      ...p2.playedAction.question,
    };
    p1.assignedQuestion = {
      attackerName: p2.name,
      mana: p2.playedAction.card.mana,
      subject: p2.playedAction.card.subject,
      type: p2.playedAction.question.type || 'multiple_choice',
      q: p2.playedAction.question.q,
      options: p2.playedAction.question.options,
    };
  } else {
    // P2 Skip thì P1 không có câu hỏi phải giải trong pha này
    p1.answerRecord = { skippedPhase: true };
  }

  // P2 nhận câu hỏi từ lá bài P1 đánh (nếu P1 có đánh)
  if (p1.playedAction.type === 'CARD') {
    p2.fullAssignedQuestion = {
      attackerName: p1.name,
      mana: p1.playedAction.card.mana,
      subject: p1.playedAction.card.subject,
      ...p1.playedAction.question,
    };
    p2.assignedQuestion = {
      attackerName: p1.name,
      mana: p1.playedAction.card.mana,
      subject: p1.playedAction.card.subject,
      type: p1.playedAction.question.type || 'multiple_choice',
      q: p1.playedAction.question.q,
      options: p1.playedAction.question.options,
    };
  } else {
    p2.answerRecord = { skippedPhase: true };
  }

// Kiểm tra xem có người chơi nào phải giải câu 5 Mana không:
  // Nếu có câu 5 Mana -> 60 giây, ngược lại -> 45 giây (khớp với Client)
  const hasMana5 = p1.fullAssignedQuestion?.mana === 5 || p2.fullAssignedQuestion?.mana === 5;
  const answerTimeLimit = hasMana5 ? 60 : 45;

  room.phase = 'ANSWER';
  room.timeLeft = answerTimeLimit;
  room.questionStartTime = Date.now();

  clearTimeout(room.timer);
  room.timer = setTimeout(() => {
    resolveAnswerPhase(roomCode);
  }, answerTimeLimit * 1000);
}

// Chấm điểm độc lập câu hỏi của từng người
function resolveAnswerPhase(roomCode) {
  const room = rooms[roomCode];
  if (!room || room.phase !== 'ANSWER') return;
  clearTimeout(room.timer);

  const [p1, p2] = room.players;
  const q1 = p1.fullAssignedQuestion; // Câu P1 phải giải (của P2 đánh)
  const q2 = p2.fullAssignedQuestion; // Câu P2 phải giải (của P1 đánh)

  // Trường hợp chỉ có 1 người đánh bài (người kia Skip)
  if (!q1 || !q2) {
    const defender = q1 ? p1 : p2;
    const q = q1 || q2;
    const rec = defender.answerRecord || { optionIndex: -1 };
    if (rec.optionIndex === q.answer) {
      room.lastLog = `${defender.name} giải ĐÚNG câu ${q.subject} (${q.mana} Mana) -> Không mất HP!`;
    } else {
      defender.hp -= q.mana;
      room.lastLog = `${defender.name} giải SAI câu ${q.subject} -> Mất ${q.mana} HP!`;
    }
    return checkWinOrNextRound(roomCode);
  }

  // Trường hợp cả 2 cùng đánh bài
  const r1 = p1.answerRecord || { optionIndex: -1, time: 999999 };
  const r2 = p2.answerRecord || { optionIndex: -1, time: 999999 };

  console.log(`[DEBUG] ${p1.name}: ${r1.time}ms | ${p2.name}: ${r2.time}ms`);

  const p1Correct = r1.optionIndex === q1.answer;
  const p2Correct = r2.optionIndex === q2.answer;
  let log = '';

  if (p1Correct && !p2Correct) {
    p2.hp -= q2.mana;
    log = `${p1.name} đúng, ${p2.name} sai -> ${p2.name} mất ${q2.mana} HP.`;
  } else if (!p1Correct && p2Correct) {
    p1.hp -= q1.mana;
    log = `${p2.name} đúng, ${p1.name} sai -> ${p1.name} mất ${q1.mana} HP.`;
  } else if (!p1Correct && !p2Correct) {
    const dmg1 = Math.ceil(q1.mana / 2);
    const dmg2 = Math.ceil(q2.mana / 2);
    p1.hp -= dmg1;
    p2.hp -= dmg2;
    log = `Cả 2 đều sai -> ${p1.name} mất ${dmg1} HP, ${p2.name} mất ${dmg2} HP.`;
  } else {
    // Cả 2 đều đúng -> Người chậm hơn mất tối thiểu 1 HP (hoặc nửa sát thương làm tròn xuống)
    if (r1.time < r2.time) {
      const dmg = Math.max(1, Math.floor(q2.mana / 2));
      p2.hp -= dmg;
      log = `Cả 2 đều đúng! ${p2.name} chậm hơn (${(r2.time / 1000).toFixed(2)}s vs ${(r1.time / 1000).toFixed(2)}s) -> mất ${dmg} HP.`;
    } else if (r2.time < r1.time) {
      const dmg = Math.max(1, Math.floor(q1.mana / 2));
      p1.hp -= dmg;
      log = `Cả 2 đều đúng! ${p1.name} chậm hơn (${(r1.time / 1000).toFixed(2)}s vs ${(r2.time / 1000).toFixed(2)}s) -> mất ${dmg} HP.`;
    } else {
      log = `Cả 2 trả lời đúng cùng một tích tắc -> Không ai mất HP!`;
    }
  }

  room.lastLog = log;
  checkWinOrNextRound(roomCode);
}

function checkWinOrNextRound(roomCode) {
  const room = rooms[roomCode];
  if (!room) return;
  const [p1, p2] = room.players;

  if (p1.hp <= 0 || p2.hp <= 0) {
    room.phase = 'GAME_OVER';
    if (p1.hp <= 0 && p2.hp <= 0) room.winner = 'Hòa nhau';
    else if (p1.hp <= 0) room.winner = p2.name;
    else room.winner = p1.name;
    broadcastRoom(roomCode);
    return;
  }

  room.phase = 'ROUND_RESULT';
  room.endTime = Date.now() + 4000;
  broadcastRoom(roomCode);
  room.timer = setTimeout(() => startNewRound(roomCode), 4000);
}

io.on('connection', (socket) => {
  socket.on('create_room', (playerName) => {
    const roomCode = Math.random().toString(36).substring(2, 6).toUpperCase();
    rooms[roomCode] = {
      phase: 'WAITING',
      players: [{ id: socket.id, name: playerName || 'Người chơi 1', hand: [], deck: [] }],
    };
    socket.join(roomCode);
    broadcastRoom(roomCode);
  });

  socket.on('join_room', ({ roomCode, playerName }) => {
    const code = roomCode.toUpperCase();
    const room = rooms[code];
    if (!room || room.players.length >= 2) {
      return socket.emit('error_msg', 'Phòng không tồn tại hoặc đã đầy!');
    }
    room.players.push({ id: socket.id, name: playerName || 'Người chơi 2', hand: [], deck: [] });
    socket.join(code);
    broadcastRoom(code);
  });

  socket.on('start_game', (roomCode) => {
    const room = rooms[roomCode];
    if (room && room.players.length === 2) startGame(roomCode);
  });

  socket.on('submit_mulligan', ({ roomCode, replaceIndices }) => {
    const room = rooms[roomCode];
    if (!room || room.phase !== 'MULLIGAN') return;
    const player = room.players.find((p) => p.id === socket.id);
    if (!player || player.ready) return;

    if (Array.isArray(replaceIndices) && replaceIndices.length > 0) {
      replaceIndices.forEach((idx) => {
        if (player.hand[idx] && player.deck.length > 0) {
          const oldCard = player.hand[idx];
          player.hand[idx] = player.deck.shift();
          player.deck.push(oldCard);
        }
      });
      player.deck.sort(() => Math.random() - 0.5);
    }
    player.ready = true;
    broadcastRoom(roomCode);

    if (room.players.every((p) => p.ready)) {
      clearTimeout(room.timer);
      startNewRound(roomCode);
    }
  });

  socket.on('play_action', ({ roomCode, type, cardUid, questionIndex }) => {
    const room = rooms[roomCode];
    if (!room || room.phase !== 'PLAY_CARD') return;
    const player = room.players.find((p) => p.id === socket.id);
    if (!player || player.playedAction) return;

    if (type === 'SKIP') {
      player.playedAction = { type: 'SKIP' };
    } else if (type === 'CARD') {
      const cardIdx = player.hand.findIndex((c) => c.uid === cardUid);
      const card = player.hand[cardIdx];
      if (!card || player.mana < card.mana) return;

      player.mana -= card.mana;
      player.hand.splice(cardIdx, 1);
      player.playedAction = {
        type: 'CARD',
        card,
        question: card.questions[questionIndex || 0],
      };
    }

    broadcastRoom(roomCode);
    if (room.players.every((p) => p.playedAction)) {
      resolvePlayCardPhase(roomCode);
    }
  });

  // Trả lời câu hỏi ở pha giải đố (hỗ trợ cả trắc nghiệm và tự luận ngắn)
  socket.on('submit_answer', ({ roomCode, optionIndex, textAnswer }) => {
    const room = rooms[roomCode];
    if (!room || room.phase !== 'ANSWER') return;
    const player = room.players.find((p) => p.id === socket.id);
    if (!player || player.answerRecord) return;

    player.answerRecord = {
      optionIndex: optionIndex ?? -1,
      textAnswer: textAnswer || '',
      time: Date.now() - room.questionStartTime,
    };

    broadcastRoom(roomCode);
    if (room.players.every((p) => p.answerRecord)) {
      resolveAnswerPhase(roomCode);
    }
  });
});

const PORT = process.env.PORT || 3001;

httpServer.listen(PORT, () => {
  console.log(`Server đang chạy tại cổng ${PORT}`);
});;