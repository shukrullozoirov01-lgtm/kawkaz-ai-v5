const $ = id => document.getElementById(id);

const messages = $('messages');
const promptBox = $('prompt');

function addMessage(text, who) {
  const div = document.createElement('div');
  div.className = 'msg ' + who;
  div.textContent = text;
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
}

function saveHistory() {
  localStorage.setItem('kawkaz_v5_history', messages.innerHTML);
}

function loadHistory() {
  const old = localStorage.getItem('kawkaz_v5_history');
  if (old) messages.innerHTML = old;
}

document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    $(btn.dataset.page).classList.add('active');
  });
});

async function sendMessage() {
  const question = promptBox.value.trim();
  if (!question) return;

  addMessage(question, 'user');
  promptBox.value = '';
  $('send').disabled = true;

  const waiting = document.createElement('div');
  waiting.className = 'msg bot';
  waiting.textContent = 'KAWKAZ AI фикр карда истодааст...';
  messages.appendChild(waiting);

  const system = `Ту KAWKAZ AI ҳастӣ, ёвари зеҳнии KAWKAZ LAB.
Созандаи ту Шукрулло аст. Агар пурсанд, бигӯ: Маро Шукрулло сохтааст!
Бо забони истифодабаранда ҷавоб деҳ.
Ҷавобҳоро равшан, боадабона ва бо далел навис.
Ҳисобҳоро қадам ба қадам иҷро кун.
Агар ҷавобро надонӣ, рост бигӯ.
Сомона: https://shukrullozoirov01-lgtm.github.io/kawkaz-ai-v3/
Instagram: https://www.instagram.com/___noshinos___/`;

  try {
    const url = 'https://text.pollinations.ai/' +
      encodeURIComponent(system + '\n\nСавол: ' + question);

    const response = await fetch(url);
    if (!response.ok) throw new Error('HTTP ' + response.status);

    const answer = await response.text();
    if (!answer.trim()) throw new Error('Empty response');

    waiting.textContent = answer.trim();
    saveHistory();
  } catch (error) {
    waiting.textContent =
      'Ҳоло хизматрасонии AI ҷавоб надод. Каме баъдтар кӯшиш кун.';
  } finally {
    $('send').disabled = false;
    promptBox.focus();
  }
}

$('send').addEventListener('click', sendMessage);

promptBox.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});

loadHistory();


if (!messages.children.length) {
  addMessage('Салом! Ман KAWKAZ AI V5 ҳастам. Чӣ кӯмак кунам? 🤗', 'bot');
  saveHistory();
}

// KAWKAZ PROFILE
const profileName = $('profileName');
const avatarFile = $('avatarFile');
const avatar = $('avatar');
let profileAvatar = localStorage.getItem('kawkaz_v5_avatar') || '';

profileName.value = localStorage.getItem('kawkaz_v5_name') || '';

function showAvatar() {
  if (profileAvatar) {
    avatar.innerHTML = '';
    const img = document.createElement('img');
    img.src = profileAvatar;
    img.alt = 'Profile photo';
    avatar.appendChild(img);
  }
}
showAvatar();

avatarFile.addEventListener('change', () => {
  const file = avatarFile.files[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    alert('Лутфан сурат интихоб кун.');
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const scale = Math.min(1, 400 / Math.max(img.width, img.height));
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      profileAvatar = canvas.toDataURL('image/jpeg', 0.75);
      showAvatar();
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
});

$('saveProfile').addEventListener('click', () => {
  try {
    localStorage.setItem('kawkaz_v5_name', profileName.value.trim());
    if (profileAvatar) localStorage.setItem('kawkaz_v5_avatar', profileAvatar);
    $('profileStatus').textContent =
      'Профил сабт шуд! ' + (profileName.value.trim() || 'KAWKAZ AI');
  } catch (error) {
    $('profileStatus').textContent = 'Хотира пур аст. Сурати хурдтар интихоб кун.';
  }
});
