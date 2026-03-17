const BASE_PHRASES = [
  "tim kho bau trong rung sau",
  "mat ma nam sau tan da",
  "anh sang la khoa mo loi giai",
  "hay doc nguoc de tim dap an",
  "su kien bat dau luc binh minh",
  "nguoi giai gioi luon binh tinh",
  "chia khoa nam trong hop go",
  "dung bo cuoc khi gap kho khan",
  "tam ban do dan toi loi ra",
  "nhin ky ky hieu o goc trai"
];

const DIFFICULTY = {
  easy: { label: "Dễ", layers: 1, base: 100, timeRef: 120 },
  medium: { label: "Trung bình", layers: 2, base: 220, timeRef: 180 },
  hard: { label: "Khó", layers: 3, base: 380, timeRef: 300 }
};

const leaderboardKey = "cipherArenaLeaderboard";
let challengeState = null;
let practiceState = null;

function normalizeText(s) {
  return s
    .normalize("NFD")
    .replace(/[^\w\s]|_/g, "")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function caesarEncode(text, shift = 3) {
  return text.replace(/[a-z]/g, (char) => {
    const base = "a".charCodeAt(0);
    const code = char.charCodeAt(0) - base;
    return String.fromCharCode(((code + shift) % 26) + base);
  });
}

function reverseEncode(text) {
  return [...text].reverse().join("");
}

function atbashEncode(text) {
  return text.replace(/[a-z]/g, (char) => {
    const code = char.charCodeAt(0) - 97;
    return String.fromCharCode(122 - code);
  });
}

function base64Encode(text) {
  return btoa(unescape(encodeURIComponent(text)));
}

function aiGenerateCipher(level) {
  const phrase = BASE_PHRASES[Math.floor(Math.random() * BASE_PHRASES.length)];
  let encoded = phrase;
  const hints = [];
  const pipe = [
    {
      name: "Caesar +3",
      fn: (s) => caesarEncode(s, 3),
      hint: "Có phép dời chữ cái đi 3 vị trí trong bảng chữ cái."
    },
    {
      name: "Đảo ngược chuỗi",
      fn: reverseEncode,
      hint: "Một lớp mã hóa đảo thứ tự ký tự."
    },
    {
      name: "Atbash",
      fn: atbashEncode,
      hint: "Một lớp sử dụng bảng chữ cái đối xứng (a↔z, b↔y...)."
    },
    {
      name: "Base64",
      fn: base64Encode,
      hint: "Có lớp biến đổi sang dạng ký tự số/chữ với dấu '=' ở cuối."
    }
  ];

  const count = DIFFICULTY[level].layers;
  const selected = pipe.sort(() => 0.5 - Math.random()).slice(0, count);
  selected.forEach((step) => {
    encoded = step.fn(encoded);
    hints.push(step.hint);
  });

  return {
    cipherText: encoded,
    answer: phrase,
    level,
    layers: selected.map((s) => s.name),
    hints
  };
}

function scoreChallenge(level, elapsedSeconds, wrongAttempts) {
  const config = DIFFICULTY[level];
  const timeBonus = Math.max(0, Math.round((config.timeRef - elapsedSeconds) * 1.5));
  const wrongPenalty = wrongAttempts * 15;
  return Math.max(20, config.base + timeBonus - wrongPenalty);
}

function getPlayerName() {
  const input = document.getElementById("playerName");
  const name = input.value.trim();
  return name || "Ẩn danh";
}

function getLeaderboard() {
  return JSON.parse(localStorage.getItem(leaderboardKey) || "[]");
}

function saveLeaderboard(data) {
  localStorage.setItem(leaderboardKey, JSON.stringify(data));
}

function updateLeaderboard(playerName, points) {
  const board = getLeaderboard();
  const existing = board.find((entry) => entry.name === playerName);
  if (existing) {
    existing.score += points;
  } else {
    board.push({ name: playerName, score: points });
  }

  board.sort((a, b) => b.score - a.score);
  const top10 = board.slice(0, 10);
  saveLeaderboard(top10);
  renderLeaderboard();
}

function renderLeaderboard() {
  const list = document.getElementById("leaderboardList");
  const board = getLeaderboard();
  list.innerHTML = "";

  if (board.length === 0) {
    const li = document.createElement("li");
    li.textContent = "Chưa có điểm nào. Hãy bắt đầu thi đấu!";
    list.appendChild(li);
    return;
  }

  board.forEach((entry, idx) => {
    const li = document.createElement("li");
    li.textContent = `${idx + 1}. ${entry.name} — ${entry.score} điểm`;
    list.appendChild(li);
  });
}

function bindChallenge() {
  const generateBtn = document.getElementById("generateChallengeBtn");
  const submitBtn = document.getElementById("submitChallengeBtn");

  generateBtn.addEventListener("click", () => {
    const level = document.getElementById("challengeDifficulty").value;
    challengeState = {
      ...aiGenerateCipher(level),
      startedAt: Date.now(),
      wrongAttempts: 0
    };

    document.getElementById("challengePanel").classList.remove("hidden");
    document.getElementById("challengeCipherText").textContent = challengeState.cipherText;
    document.getElementById("challengeAnswerInput").value = "";
    document.getElementById("challengeFeedback").textContent = "";

    const hintsEl = document.getElementById("challengeHints");
    hintsEl.innerHTML = "";
    challengeState.hints.forEach((hint) => {
      const li = document.createElement("li");
      li.textContent = hint;
      hintsEl.appendChild(li);
    });

    document.getElementById("challengeMeta").textContent =
      `Độ khó: ${DIFFICULTY[level].label} | Số lớp mã hóa: ${challengeState.layers.length}`;
  });

  submitBtn.addEventListener("click", () => {
    if (!challengeState) return;

    const input = document.getElementById("challengeAnswerInput").value;
    const feedback = document.getElementById("challengeFeedback");
    const isCorrect = normalizeText(input) === normalizeText(challengeState.answer);

    if (!isCorrect) {
      challengeState.wrongAttempts += 1;
      feedback.className = "feedback warning";
      feedback.textContent = `Sai rồi! Bạn đã nhập sai ${challengeState.wrongAttempts} lần.`;
      return;
    }

    const elapsed = Math.round((Date.now() - challengeState.startedAt) / 1000);
    const points = scoreChallenge(challengeState.level, elapsed, challengeState.wrongAttempts);
    const playerName = getPlayerName();
    updateLeaderboard(playerName, points);

    feedback.className = "feedback success";
    feedback.textContent = `Chính xác! +${points} điểm (Thời gian: ${elapsed}s, sai: ${challengeState.wrongAttempts})`;
    challengeState = null;
  });
}

function bindPractice() {
  const generateBtn = document.getElementById("generatePracticeBtn");
  const submitBtn = document.getElementById("submitPracticeBtn");

  generateBtn.addEventListener("click", () => {
    const level = document.getElementById("practiceDifficulty").value;
    practiceState = {
      ...aiGenerateCipher(level),
      startedAt: Date.now(),
      wrongAttempts: 0
    };

    document.getElementById("practicePanel").classList.remove("hidden");
    document.getElementById("practiceCipherText").textContent = practiceState.cipherText;
    document.getElementById("practiceAnswerInput").value = "";
    document.getElementById("practiceFeedback").textContent = "";

    const hintsEl = document.getElementById("practiceHints");
    hintsEl.innerHTML = "";
    practiceState.hints.forEach((hint) => {
      const li = document.createElement("li");
      li.textContent = hint;
      hintsEl.appendChild(li);
    });

    document.getElementById("practiceMeta").textContent =
      `Luyện tập ${DIFFICULTY[level].label} | ${practiceState.layers.length} lớp mã hóa | Không cộng điểm.`;
  });

  submitBtn.addEventListener("click", () => {
    if (!practiceState) return;

    const input = document.getElementById("practiceAnswerInput").value;
    const feedback = document.getElementById("practiceFeedback");
    const isCorrect = normalizeText(input) === normalizeText(practiceState.answer);

    if (!isCorrect) {
      practiceState.wrongAttempts += 1;
      feedback.className = "feedback warning";
      feedback.textContent = `Chưa đúng. Bạn đã thử sai ${practiceState.wrongAttempts} lần (không bị trừ điểm).`;
      return;
    }

    const elapsed = Math.round((Date.now() - practiceState.startedAt) / 1000);
    feedback.className = "feedback success";
    feedback.textContent = `Đúng rồi! Bạn giải trong ${elapsed}s. Đây là chế độ luyện tập nên không cộng điểm.`;
    practiceState = null;
  });
}

renderLeaderboard();
bindChallenge();
bindPractice();
