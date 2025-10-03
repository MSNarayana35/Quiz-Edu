// === Utility helpers ===
const $ = (sel) => document.querySelector(sel);
const qs = (sel) => Array.from(document.querySelectorAll(sel));
const decodeHtml = (s) => { const txt = document.createElement('textarea'); txt.innerHTML = s; return txt.value; };
const shuffle = (arr) => arr.sort(() => Math.random() - 0.5);

// === Theme toggle ===
const themeBtn = $('#toggle-theme');
function applyTheme(mode){
  document.body.className = mode;
  themeBtn.textContent = mode==='dark' ? '🌙 Dark' : '☀️ Light';
  localStorage.setItem('theme', mode);
}
themeBtn.onclick = ()=>{
  const newMode = document.body.classList.contains('dark') ? 'light' : 'dark';
  applyTheme(newMode);
};
// Load saved theme
applyTheme(localStorage.getItem('theme') || 'dark');

// === Elements ===
const startBtn = $('#start');
const demoBtn = $('#demo');
const qIndexEl = $('#q-index');
const qTotalEl = $('#q-total');
const questionText = $('#questionText');
const answersEl = $('#answers');
const intro = $('#intro');
const questionArea = $('#questionArea');
const progressBar = $('#progressBar');
const scoreEl = $('#score');
const timerEl = $('#timer');
const nextBtn = $('#nextBtn');
const prevBtn = $('#prevBtn');
const summaryArea = $('#summaryArea');
const reviewBtn = $('#reviewBtn');
const saveScore = $('#saveScore');
const viewScores = $('#view-scores');
const resetStorage = $('#reset-storage');
const instantFeedbackEl = $('#instantFeedback');

// === State ===
let questions = [];
let cur = 0;
let score = 0;
let selected = null;
let perQuestionTime = 30;
let timer = null;
let timeLeft = 0;
let userAnswers = [];

// === Helpers ===
function setMeta() {
  qIndexEl.textContent = cur+1;
  qTotalEl.textContent = questions.length;
  scoreEl.textContent = score;
  progressBar.style.width = `${((cur)/questions.length)*100}%`;
}

function startTimer(){
  timeLeft = perQuestionTime;
  timerEl.textContent = timeLeft;
  clearInterval(timer);
  timer = setInterval(()=>{
    timeLeft--;
    timerEl.textContent = timeLeft;
    if(timeLeft<=0){
      clearInterval(timer);
      nextBtn.click();
    }
  },1000);
}

function renderQuestion(){
  intro.style.display='none';
  questionArea.style.display='block';
  summaryArea.style.display='none';
  reviewBtn.style.display='none';
  saveScore.style.display='none';
  setMeta();
  const q=questions[cur];
  questionText.textContent = decodeHtml(q.question);
  answersEl.innerHTML='';
  const opts=shuffle([...q.incorrect_answers,q.correct_answer]);
  opts.forEach(o=>{
    const btn=document.createElement('button');
    btn.className='answer';
    btn.innerHTML=decodeHtml(o);
    btn.onclick=()=>selectAnswer(btn,o,q.correct_answer);
    answersEl.appendChild(btn);
  });
  startTimer();
}

function selectAnswer(btn, ans, correct){
  if(selected) return;
  selected = ans;
  userAnswers[cur]=ans;
  qs('.answer').forEach(b=>b.classList.remove('selected'));
  btn.classList.add('selected');

  if(instantFeedbackEl.checked){
    if(ans===correct){ btn.classList.add('correct'); score++; }
    else {
      btn.classList.add('wrong');
      qs('.answer').find(b=>b.textContent===correct)?.classList.add('correct');
    }
    scoreEl.textContent=score;
  }
}

function finishQuiz(){
  clearInterval(timer);
  questionArea.style.display='none';
  summaryArea.style.display='block';
  reviewBtn.style.display='inline-flex';
  saveScore.style.display='inline-flex';

  summaryArea.innerHTML = `
    <h2>Summary</h2>
    <p>You scored ${score} / ${questions.length} (${Math.round(score/questions.length*100)}%)</p>
  `;
}

function review(){
  summaryArea.innerHTML='<h3>Review</h3>';
  questions.forEach((q,i)=>{
    const div=document.createElement('div');
    div.innerHTML=`<p><strong>Q${i+1}:</strong> ${q.question}</p>
      <p>Your answer: ${userAnswers[i]||'—'}</p>
      <p>Correct answer: ${q.correct_answer}</p>
      <hr>`;
    summaryArea.appendChild(div);
  });
}

function saveHighScore(){
  const name=prompt('Enter your name:','Player');
  if(!name) return;
  const scores=JSON.parse(localStorage.getItem('scores')||'[]');
  scores.push({name,score, total:questions.length, date:new Date().toLocaleString()});
  localStorage.setItem('scores', JSON.stringify(scores));
  alert('Score saved!');
}

function showScores(){
  const scores=JSON.parse(localStorage.getItem('scores')||'[]');
  if(!scores.length){ alert('No scores yet.'); return; }
  let msg='High Scores:\n';
  scores.forEach(s=>{
    msg+=`${s.name}: ${s.score}/${s.total} on ${s.date}\n`;
  });
  alert(msg);
}

function resetStorageFn(){
  localStorage.removeItem('scores');
  alert('Scores reset.');
}

// === Fetch Questions ===
async function fetchQuestions(amount=10,category='',difficulty=''){
  try{
    let url = `https://opentdb.com/api.php?amount=${amount}&type=multiple&encode=base64`;
    if(category) url+=`&category=${category}`;
    if(difficulty) url+=`&difficulty=${difficulty}`;
    const res = await fetch(url);
    const data = await res.json();
    if(data.response_code===0){
      return data.results.map(q=>({
        question:atob(q.question),
        correct_answer:atob(q.correct_answer),
        incorrect_answers:q.incorrect_answers.map(a=>atob(a))
      }));
    }
  }catch(e){ console.warn('API failed, fallback demo.', e); }
  return null;
}

// === Demo questions ===
const demoQuestions=[{
  question:"What is 2+2?",
  correct_answer:"4",
  incorrect_answers:["2","3","5"]
},{
  question:"Capital of France?",
  correct_answer:"Paris",
  incorrect_answers:["London","Rome","Berlin"]
}];

// === Start Quiz ===
async function startQuiz(isDemo=false){
  perQuestionTime = parseInt($('#timePer').value);
  score=0; cur=0; selected=null; userAnswers=[];
  questions = isDemo ? demoQuestions : await fetchQuestions(
    parseInt($('#num').value),
    $('#category').value,
    $('#difficulty').value
  );
  if(!questions){ questions=demoQuestions; }
  renderQuestion();
}

startBtn.onclick=()=>startQuiz(false);
demoBtn.onclick=()=>startQuiz(true);

nextBtn.onclick=()=>{
  if(cur<questions.length-1){ cur++; selected=null; renderQuestion(); }
  else finishQuiz();
};
prevBtn.onclick=()=>{ if(cur>0){ cur--; selected=null; renderQuestion(); } };

reviewBtn.onclick=review;
saveScore.onclick=saveHighScore;
viewScores.onclick=showScores;
resetStorage.onclick=resetStorageFn;

// === Keyboard Shortcuts ===
document.addEventListener('keydown',e=>{
  if(!questionArea.style.display || questionArea.style.display==='none') return;
  if(['1','2','3','4'].includes(e.key)){
    const idx=parseInt(e.key)-1;
    const btn=answersEl.children[idx];
    if(btn) btn.click();
  }
  if(e.key==='Enter') nextBtn.click();
  if(e.key.toLowerCase()==='n') nextBtn.click();
});
