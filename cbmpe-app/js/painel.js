// js/painel.js
// Painel administrativo (tabela + filtros + mapa)
// Mantém compatibilidade com ocorrências no localStorage (cbmpe_ocorrencias)

(function(){
  // Proteção - redireciona se não estiver logado
  if(!sessionStorage.getItem('cbmpe_admin')){
    window.location.href = 'admin.html';
  }

  // Elementos
  const tbody = document.querySelector('#occTable tbody');
  const searchInput = document.getElementById('searchInput');
  const filterTipo = document.getElementById('filterTipo');
  const filterStatus = document.getElementById('filterStatus');
  const fromDate = document.getElementById('fromDate');
  const toDate = document.getElementById('toDate');
  const btnClear = document.getElementById('btnClearFilters');
  const btnRefresh = document.getElementById('btnRefresh');
  const btnExportCSV = document.getElementById('btnExportCSV');
  const btnExportPDF = document.getElementById('btnExportPDF');

  // Chave do storage (mantenha igual ao app)
  const STORAGE_KEY = 'cbmpe_ocorrencias';

  let ocorrencias = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');

  // seed de exemplo (se vazio)
  if(!ocorrencias.length){
    ocorrencias = [
      {id:1,tipo:'incendio',desc:'Fogo em terreno baldio - Centro',status:'pendente',dataInicio:'2025-10-10',dataFim:'', lat:-8.05, lng:-34.9},
      {id:2,tipo:'acidente',desc:'Colisão múltipla PE-60',status:'atendida',dataInicio:'2025-10-09',dataFim:'2025-10-09', lat:-8.02, lng:-34.92},
      {id:3,tipo:'resgate',desc:'Resgate animal em ribanceira',status:'andamento',dataInicio:'2025-10-11',dataFim:'', lat:-8.07, lng:-34.87}
    ];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ocorrencias));
  }

  // util: limpar string para busca
  function norm(s){ return (s||'').toString().toLowerCase(); }

  // render da tabela com filtros
  function renderTable(){
    const q = norm(searchInput.value);
    const tipo = filterTipo.value;
    const status = filterStatus.value;
    const from = fromDate.value;
    const to = toDate.value;

    tbody.innerHTML = '';
    ocorrencias
      .filter(o => (tipo === 'todos' || o.tipo === tipo))
      .filter(o => (status === 'todos' || o.status === status))
      .filter(o => (!q || norm(o.desc).includes(q) || String(o.id) === q))
      .filter(o => {
        if(!from && !to) return true;
        const d = o.dataInicio || '';
        if(!d) return true;
        if(from && d < from) return false;
        if(to && d > to) return false;
        return true;
      })
      .forEach(o => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>#${o.id}</td>
          <td>${capitalize(o.tipo)}</td>
          <td>${escapeHtml(o.desc)}</td>
          <td>${o.dataInicio || '-'}</td>
          <td>${o.dataFim || '-'}</td>
          <td><span class="badge ${statusClass(o.status)}">${o.status}</span></td>
          <td>
            <button class="btn small" title="Ver" onclick="window.viewOcc && window.viewOcc(${o.id})"><i class="fa-solid fa-eye icon-blue"></i></button>
            <button class="btn small" title="Atender" onclick="window.resolveOcc && window.resolveOcc(${o.id})"><i class="fa-solid fa-check icon-green"></i></button>
            <button class="btn small" title="Excluir" onclick="window.deleteOcc && window.deleteOcc(${o.id})"><i class="fa-solid fa-trash icon-red"></i></button>
          </td>
        `;
        tbody.appendChild(tr);
      });

    // Atualiza mapa após renderizar tabela
    if(window.renderMapMarkers) window.renderMapMarkers();
  }

  // helpers
  function capitalize(s){ return s ? s.charAt(0).toUpperCase()+s.slice(1) : s; }
  function statusClass(st){ return (st === 'pendente') ? 'pendente' : (st === 'andamento') ? 'andamento' : (st === 'atendida') ? 'atendida' : 'cancelada'; }
  function escapeHtml(text){ return text ? text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') : ''; }

  // actions (expondo para uso nos onclick inline)
  window.viewOcc = function(id){
    const o = ocorrencias.find(x=>x.id===id);
    if(!o) return alert('Ocorrência não encontrada.');
    const info = `#${o.id}\nTipo: ${o.tipo}\nDescrição: ${o.desc}\nInício: ${o.dataInicio || '-'}\nTérmino: ${o.dataFim || '-'}\nStatus: ${o.status}\nLat: ${o.lat||'-'} Lng: ${o.lng||'-'}`;
    alert(info);
  };

  window.resolveOcc = function(id){
    const o = ocorrencias.find(x=>x.id===id);
    if(!o) return;
    if(confirm('Marcar como ATENDIDA?')){
      o.status = 'atendida';
      o.dataFim = new Date().toISOString().split('T')[0];
      saveAndRender();
    }
  };

  window.deleteOcc = function(id){
    if(!confirm('Excluir ocorrência?')) return;
    ocorrencias = ocorrencias.filter(x=>x.id !== id);
    saveAndRender();
  };

  function saveAndRender(){
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ocorrencias));
    renderTable();
  }

  // clear filters
  btnClear.addEventListener('click', function(){
    searchInput.value=''; filterTipo.value='todos'; filterStatus.value='todos'; fromDate.value=''; toDate.value=''; renderTable();
  });

  btnRefresh.addEventListener('click', function(){ ocorrencias = JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]'); renderTable(); });

  // export CSV
  btnExportCSV.addEventListener('click', function(){
    const rows = [['ID','Tipo','Descrição','Início','Término','Status']];
    ocorrencias.forEach(o => {
      rows.push([o.id, capitalize(o.tipo), o.desc, o.dataInicio||'', o.dataFim||'', o.status]);
    });
    const csv = rows.map(r=>r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], {type:'text/csv'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'ocorrencias.csv'; a.click(); URL.revokeObjectURL(url);
  });

  // export PDF via jsPDF (mais formatado)
  btnExportPDF.addEventListener('click', async function(){
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF('l','pt','a4');
    doc.setFontSize(14);
    const title = 'Relatório de Ocorrências — CBMPE';
    doc.text(title, 40, 40);
    const headers = ['ID','Tipo','Descrição','Início','Término','Status'];
    const startY = 70;
    const colWidth = (doc.internal.pageSize.width - 80) / headers.length;
    let y = startY;

    // header
    doc.setFontSize(10);
    headers.forEach((h,i)=> doc.text(h, 40 + i*colWidth, y));
    y += 18;

    // rows - baseadas em ocorrencias filtradas (melhora: exportar a view atual)
    const rows = [];
    document.querySelectorAll('#occTable tbody tr').forEach(tr=>{
      const cols = Array.from(tr.querySelectorAll('td')).slice(0,6).map(td=>td.innerText.replace(/\n/g,' '));
      rows.push(cols);
    });

    rows.forEach(cols => {
      cols.forEach((c,i)=> doc.text(String(c).substring(0,80), 40 + i*colWidth, y));
      y += 14;
      if(y > doc.internal.pageSize.height - 60){ doc.addPage(); y = 40; }
    });

    doc.save('ocorrencias.pdf');
  });

  // logout
  window.logout = function(){
    sessionStorage.removeItem('cbmpe_admin');
    window.location.href = 'admin.html';
  };

  // listeners para filtros
  [searchInput, filterTipo, filterStatus, fromDate, toDate].forEach(el => el && el.addEventListener('input', renderTable));
  // init
  renderTable();

  // expose method for other scripts (optional)
  window._painel_reload = function(){
    ocorrencias = JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]');
    renderTable();
  };

})();
/* === MAPA DE OCORRÊNCIAS (Leaflet) === */
(function(){
  if(typeof L === 'undefined'){
    // Leaflet não carregado — tentar quando DOM estiver pronto
    console.warn('Leaflet não encontrado ao carregar painel. Certifique-se de incluir leaflet.js antes do painel.js');
    return;
  }

  let map, markerGroup;

  function initMap(){
    const container = document.getElementById('occMap');
    if(!container) return;
    // Inicia o mapa
    map = L.map('occMap', { preferCanvas: true }).setView([-8.05, -34.9], 11);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    markerGroup = L.layerGroup().addTo(map);
    // small delay para garantir que o container tenha seu layout final
    setTimeout(()=> {
      try { map.invalidateSize(); } catch(e){/* ignore */ }
      renderMapMarkers();
    }, 400);
  }

  window.renderMapMarkers = function(){
    if(!map || !markerGroup) return;
    markerGroup.clearLayers();

    const ocorrencias = JSON.parse(localStorage.getItem('cbmpe_ocorrencias') || '[]');
    if(!ocorrencias.length) return;

    const colorByType = {
      incendio: '#c8102e',
      acidente: '#ff8a00',
      resgate: '#0b5f8a',
      violenta: '#333333',
      outro: '#6c757d'
    };

    const coords = [];
    ocorrencias.forEach(o => {
      if(!o.lat || !o.lng) return;
      const color = colorByType[o.tipo] || '#6c757d';
      const mk = L.circleMarker([parseFloat(o.lat), parseFloat(o.lng)], {
        radius: 7,
        color,
        weight: 1,
        fillColor: color,
        fillOpacity: 0.9
      }).bindPopup(`<strong>${capitalize(o.tipo)}</strong><br>${escapeHtml(o.desc)}<br><b>Status:</b> ${o.status}<br><b>Início:</b> ${o.dataInicio||o.data||'-'}`);
      mk.addTo(markerGroup);
      coords.push([parseFloat(o.lat), parseFloat(o.lng)]);
    });

    if(coords.length){
      try {
        map.fitBounds(coords, { padding: [40,40] });
      } catch(e){ /* ignore fitBounds errors */ }
    }
  };

  // init map when DOM ready
  window.addEventListener('DOMContentLoaded', ()=> {
    setTimeout(()=> {
      if(document.getElementById('occMap')) initMap();
    }, 250);
  });

  // also refresh markers when storage changes (other tab/app wrote)
  window.addEventListener('storage', (ev) => {
    if(ev.key === 'cbmpe_ocorrencias'){
      try { window.renderMapMarkers(); } catch(e){ /* ignore */ }
    }
  });

})();