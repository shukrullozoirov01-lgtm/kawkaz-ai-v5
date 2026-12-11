const $ = id => document.getElementById(id);

const messages = $('messages');
const promptBox = $('prompt');
const HISTORY_KEY = 'kawkaz_v5_messages';

let history = [];

function renderText(container, text) {
  const pattern = /https?:\/\/[^\s<>"']+/g;
  let last = 0;

  for (const match of text.matchAll(pattern)) {
    const start = match.index;
    const raw = match[0];

    container.appendChild(
      document.createTextNode(text.slice(last, start))
    );

    let url = raw;
    let ending = '';

    while (/[.,!?;:)\]}]$/.test(url)) {
      ending = url.slice(-1) + ending;
      url = url.slice(0, -1);
    }

    try {
      const parsed = new URL(url);

      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        const link = document.createElement('a');
        link.href = url;
        link.textContent = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        container.appendChild(link);
      } else {
        container.appendChild(document.createTextNode(url));
      }
    } catch {
      container.appendChild(document.createTextNode(url));
    }

    if (ending) {
      container.appendChild(document.createTextNode(ending));
    }

    last = start + raw.length;
  }

  container.appendChild(
    document.createTextNode(text.slice(last))
  );
}

function showMessage(text, who) {
  const div = document.createElement('div');
  div.className = 'msg ' + who;
  renderText(div, text);
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
  return div;
}

function saveHistory() {
  try {
    history = history.slice(-60);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch (error) {
    console.warn('History save error:', error);
  }
}

function loadHistory() {
  try {
    const saved = localStorage.getItem(HISTORY_KEY);

    if (saved) {
      const parsed = JSON.parse(saved);

      if (Array.isArray(parsed)) {
        history = parsed.filter(item =>
          item &&
          ['user', 'assistant'].includes(item.role) &&
          typeof item.content === 'string'
        );
      }
    } else {
      // Барқарор кардани таърихи версияи пешина
      const old = localStorage.getItem('kawkaz_v5_history');

      if (old) {
        const doc = new DOMParser().parseFromString(old, 'text/html');

        doc.querySelectorAll('.msg').forEach(item => {
          const text = item.textContent.trim();

          if (item.classList.contains('user') && text) {
            history.push({ role: 'user', content: text });
          } else if (item.classList.contains('bot') && text &&
                     !text.includes('фикр карда истодааст')) {
            history.push({ role: 'assistant', content: text });
          }
        });

        saveHistory();
      }
    }
  } catch (error) {
    history = [];
    console.warn('History load error:', error);
  }

  history.slice(-60).forEach(item => {
    showMessage(
      item.content,
      item.role === 'user' ? 'user' : 'bot'
    );
  });
}

document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(b =>
      b.classList.remove('active')
    );

    document.querySelectorAll('.page').forEach(p =>
      p.classList.remove('active')
    );

    btn.classList.add('active');
    $(btn.dataset.page).classList.add('active');
  });
});

async function sendMessage() {
  const question = promptBox.value.trim();
  if (!question || $('send').disabled) return;

  history.push({ role: 'user', content: question });
  showMessage(question, 'user');

  promptBox.value = '';
  saveHistory();

  $('send').disabled = true;

  const waiting = showMessage(
    'KAWKAZ AI фикр карда истодааст...',
    'bot'
  );

  const system = `Ту KAWKAZ AI ҳастӣ, ёвари зеҳнии KAWKAZ LAB.
Созандаи ту Шукрулло аст. Агар пурсанд, бигӯ: Маро Шукрулло сохтааст!
Бо забони истифодабаранда ҷавоб деҳ.
Ҷавобҳоро равшан, боадабона ва бо далел навис.
Ҳисобҳоро дуруст ва қадам ба қадам иҷро кун.
Ҳамеша таърихи суҳбатро ба назар гир.
Агар корбар номашро гуфта бошад, онро дар хотир нигоҳ дор.
Агар ҷавобро надонӣ, рост бигӯ ва маълумоти сохта надиҳ.
Агар аз ту сомонаи YouTube пурсанд, ин линкро фирист:
https://www.youtube.com/
Линки каналро насоз, агар онро надонӣ.
Линкҳоро пурра бо https:// навис.
Сомона: https://shukrullozoirov01-lgtm.github.io/kawkaz-ai-v3/
Instagram: https://www.instagram.com/___noshinos___/`;

  try {
    const recent = history.slice(-10).map(item => {
      const name = item.role === 'user' ? 'Корбар' : 'KAWKAZ AI';
      return name + ': ' + item.content;
    }).join('\n');

    const prompt =
      system +
      '\n\nТаърихи 10 паёми охирин:\n' +
      recent +
      '\n\nБа паёми охирини корбар ҷавоб деҳ.';

    const url = 'https://text.pollinations.ai/' +
      encodeURIComponent(prompt);

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error('HTTP ' + response.status);
    }

    const answer = (await response.text()).trim();

    if (!answer) {
      throw new Error('Empty response');
    }

    waiting.textContent = '';
    renderText(waiting, answer);

    history.push({
      role: 'assistant',
      content: answer
    });

    saveHistory();

  } catch (error) {
    console.error('KAWKAZ AI error:', error);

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
  const welcome = 'Салом! Ман KAWKAZ AI V5 ҳастам. Чӣ кӯмак кунам? 🤗';

  history.push({
    role: 'assistant',
    content: welcome
  });

  showMessage(welcome, 'bot');
  saveHistory();
}

// KAWKAZ PROFILE
const profileName = $('profileName');
const avatarFile = $('avatarFile');
const avatar = $('avatar');

let profileAvatar =
  localStorage.getItem('kawkaz_v5_avatar') || '';

profileName.value =
  localStorage.getItem('kawkaz_v5_name') || '';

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
      const scale = Math.min(
        1,
        400 / Math.max(img.width, img.height)
      );

      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);

      canvas.getContext('2d').drawImage(
        img, 0, 0, canvas.width, canvas.height
      );

      profileAvatar = canvas.toDataURL('image/jpeg', 0.75);
      showAvatar();
    };

    img.src = reader.result;
  };

  reader.readAsDataURL(file);
});

$('saveProfile').addEventListener('click', () => {
  try {
    localStorage.setItem(
      'kawkaz_v5_name',
      profileName.value.trim()
    );

    if (profileAvatar) {
      localStorage.setItem('kawkaz_v5_avatar', profileAvatar);
    }

    $('profileStatus').textContent =
      'Профил сабт шуд! ' +
      (profileName.value.trim() || 'KAWKAZ AI');

  } catch (error) {
    $('profileStatus').textContent =
      'Хотира пур аст. Сурати хурдтар интихоб кун.';
  }
});

// KAWKAZ OWNER AUTHENTICATION
const OWNER_API = 'https://kawkaz-vision.shukrullozoirov01.workers.dev';
const ownerCodeInput = $('ownerCode');
const ownerLoginButton = $('ownerLogin');
const ownerLogoutButton = $('ownerLogout');
const ownerStatus = $('ownerStatus');
const ownerMessage = $('ownerMessage');

function ownerUI(message, status) {
  ownerStatus.textContent = 'Статус: ' + status;
  ownerMessage.textContent = message;
}

async function checkOwnerSession() {
  const token = sessionStorage.getItem('kawkaz_owner_token');

  if (!token) {
    ownerUI('Барои тасдиқ рамз ворид кунед.', 'Меҳмон');
    return;
  }

  try {
    const response = await fetch(OWNER_API + '/owner/status', {
      headers: { Authorization: 'Bearer ' + token }
    });

    const data = await response.json();

    if (response.ok && data.verified) {
      ownerUI('Соҳиби лоиҳа тасдиқ шуд.', data.owner || 'Owner');
    } else {
      sessionStorage.removeItem('kawkaz_owner_token');
      ownerUI('Сессия дигар эътибор надорад.', 'Меҳмон');
    }
  } catch (error) {
    ownerUI('Пайвастшавӣ ба сервер нашуд.', 'Хатои шабака');
  }
}

ownerLoginButton.addEventListener('click', async () => {
  const code = ownerCodeInput.value.trim();

  if (!code) {
    ownerUI('Аввал OWNER_CODE-ро ворид кунед.', 'Меҳмон');
    return;
  }

  ownerLoginButton.disabled = true;
  ownerUI('Рамз санҷида мешавад...', 'Интизор');

  try {
    const response = await fetch(OWNER_API + '/owner/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code })
    });

    const data = await response.json();

    if (!response.ok || !data.verified || !data.token) {
      ownerUI('Рамз нодуруст аст ё сервер хато дод.', 'Меҳмон');
      return;
    }

    sessionStorage.setItem('kawkaz_owner_token', data.token);
    ownerCodeInput.value = '';
    await checkOwnerSession();

  } catch (error) {
    ownerUI('Ба сервер пайваст нашуд. Интернетро санҷед.', 'Хато');
  } finally {
    ownerLoginButton.disabled = false;
  }
});

ownerLogoutButton.addEventListener('click', () => {
  sessionStorage.removeItem('kawkaz_owner_token');
  ownerCodeInput.value = '';
  ownerUI('Шумо аз ҳисоби Owner баромадед.', 'Меҳмон');
});

checkOwnerSession();
