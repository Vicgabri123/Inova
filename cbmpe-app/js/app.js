/* js/app.js
   Protótipo do App Cidadão CBMPE (versão otimizada e estável)
   - Leaflet + OpenStreetMap
   - Registro rápido de ocorrência (offline/online)
   - Armazenamento local e sincronização
   - Geolocalização estável (sem quebra de layout)
   - Notificações locais + BroadcastChannel
*/

/* ------------- Configuração ------------- */
const CONFIG = {
  STORAGE_KEY: 'cbmpe_ocorrencias',
  PROFILE_KEY: 'cbmpe_profile',
  LOCATION_KEY: 'cbmpe_location',
};

/* ------------- Referências DOM ------------- */
const occForm = document.getElementById('occForm');
const userNameInput = document.getElementById('userName');
const userPhoneInput = document.getElementById('userPhone');
const mapStatus = document.getElementById('mapStatus');
const localHistory = document.querySelector('#myOccTable tbody');

/* ------------- Inicialização do mapa ------------- */
let map, marker;

function initMap() {
  map = L.map('map').setView([-8.05, -34.9], 13);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);
}

/* ------------- Geolocalização ------------- */
function locateMe() {
  if (!navigator.geolocation) {
    alert('Geolocalização não suportada neste navegador.');
    return;
  }

  mapStatus.textContent = 'Obtendo localização...';

  navigator.geolocation.getCurrentPosition(pos => {
    const lat = pos.coords.latitude;
    const lng = pos.coords.longitude;

    if (marker) map.removeLayer(marker);

    marker = L.marker([lat, lng]).addTo(map)
      .bindPopup(`📍 Local detectado<br>Lat: ${lat.toFixed(5)}<br>Lng: ${lng.toFixed(5)}`)
      .openPopup();

    map.setView([lat, lng], 15);
    mapStatus.textContent = 'Localização obtida com sucesso.';

    localStorage.setItem(CONFIG.LOCATION_KEY, JSON.stringify({ lat, lng }));
  }, err => {
    mapStatus.textContent = 'Erro ao obter localização: ' + err.message;
  });
}

/* ------------- Perfil local (salvar e carregar) ------------- */
function saveProfile() {
  const profile = {
    nome: userNameInput.value.trim(),
    telefone: userPhoneInput.value.trim()
  };
  localStorage.setItem(CONFIG.PROFILE_KEY, JSON.stringify(profile));
  alert('Perfil salvo localmente.');
}

function loadProfile() {
  const p = JSON.parse(localStorage.getItem(CONFIG.PROFILE_KEY) || 'null');
  if (p) {
    userNameInput.value = p.nome || '';
    userPhoneInput.value = p.telefone || '';
  }
}

/* ------------- Armazenamento de ocorrências ------------- */
function loadMyOccs() {
  const arr = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEY) || '[]');
  localHistory.innerHTML = '';
  arr.forEach(o => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>#${o.id}</td>
      <td>${o.tipo}</td>
      <td>${o.desc}</td>
      <td>${o.data}</td>
      <td>${o.status}</td>
    `;
    localHistory.appendChild(tr);
  });
}

/* ------------- Envio de ocorrência ------------- */
function submitOcc(e) {
  e.preventDefault();

  const name = userNameInput.value.trim();
  const phone = userPhoneInput.value.trim();
  const tipo = document.getElementById('occType').value;
  const desc = document.getElementById('occDesc').value.trim();
}
// trecho essencial de js/app.js (garanta que todo o app.js esteja bem estruturado)
// quando o usuário clica em "Obter localização" a função locateMe() grava lat/lng em localStorage:
// localStorage.setItem('cbmpe_location', JSON.stringify({ lat, lng }));

function submitOcc(e){
  e.preventDefault();
  const name = document.getElementById('userName').value.trim();
  const phone = document.getElementById('userPhone').value.trim();
  const tipo = document.getElementById('occType').value;
  const desc = document.getElementById('occDesc').value.trim();

  // pega localização salva por locateMe (ou nula)
  const location = JSON.parse(localStorage.getItem('cbmpe_location') || '{}');
  const lat = location.lat || null;
  const lng = location.lng || null;

  if(!lat || !lng){
    alert('Por favor, obtenha sua localização antes de enviar.');
    return;
  }

  // monta objeto no formato que painel espera
  const arr = JSON.parse(localStorage.getItem('cbmpe_ocorrencias') || '[]');
  const id = arr.length ? arr[arr.length-1].id + 1 : 1;
  const now = new Date().toISOString().split('T')[0];

  const occ = {
    id: id,
    tipo: tipo,
    desc: desc,
    status: 'pendente',
    dataInicio: now,
    dataFim: '',
    data: now,
    nome: name,
    telefone: phone,
    lat: parseFloat(lat),
    lng: parseFloat(lng)
  };

  arr.push(occ);
  localStorage.setItem('cbmpe_ocorrencias', JSON.stringify(arr));

  // notifica painel (se estiver aberto na mesma origem) via storage event automático
  alert('Ocorrência registrada localmente.');
  document.getElementById('occForm').reset();

  // opcional: acionar reload do painel se estiver aberto (execução cross-tab via storage + polling)
  // localStorage.setItem('cbmpe_last_update', new Date().toISOString()); // ativa evento storage em outras abas

  fetch('http://localhost:3000/api/ocorrencias', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    tipo: tipo,
    desc: desc,
    nome: name,
    telefone: phone,
    lat: lat,
    lng: lng
  })
})
.then(res => res.json())
.then(data => {
  alert('Ocorrência registrada com sucesso no sistema!');
  console.log('✅ Retorno do servidor:', data);
  document.getElementById('occForm').reset();
})
.catch(err => {
  console.error('❌ Erro ao enviar:', err);
  alert('Erro ao enviar. Salvando localmente...');
});
}