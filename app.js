
(() => {
  const $ = s => document.querySelector(s);

  const cfg = window.CMC_CONFIG || {};

  const configured =
    cfg.SUPABASE_URL?.startsWith('https://') &&
    cfg.SUPABASE_ANON_KEY &&
    !cfg.SUPABASE_ANON_KEY.startsWith('COLE_');

  let db = null;
  let movies = [];

  let myIds = new Set(
    JSON.parse(localStorage.getItem('cmc_my_ids') || '[]')
  );

  const localKey = 'cmc_my_status';

  let myStatus = JSON.parse(
    localStorage.getItem(localKey) || '{}'
  );

  // Evita que textos cadastrados sejam interpretados como HTML.
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));

  function toast(t) {
    const el = $('#toast');
    el.textContent = t;
    el.classList.add('show');

    setTimeout(() => el.classList.remove('show'), 2600);
  }

  function notice(msg, ok = false) {
    $('#connectionNotice').textContent = msg;
    $('#connectionNotice').className =
      'notice ' + (ok ? 'success' : 'warning');
  }

  // Alterna entre as abas.
  function tab(id) {
    document.querySelectorAll('.view').forEach(v =>
      v.classList.toggle('active', v.id === id)
    );

    document.querySelectorAll('.tab').forEach(b =>
      b.classList.toggle('active', b.dataset.tab === id)
    );
  }

  document.querySelectorAll('.tab').forEach(b => {
    b.onclick = () => tab(b.dataset.tab);
  });

  // Cria o cartão de cada filme ou série.
  function card(m, personal = false) {
    const saved = myIds.has(m.id);
    const status = myStatus[m.id] || 'Quero assistir';

    return `
      <article class="movie-card">
        <div class="poster">🎬</div>

        <div class="movie-info">
          <h3>${esc(m.title)}</h3>

          <div class="chips">
            <span class="chip">${esc(m.kind || 'Filme')}</span>
            <span class="chip">${esc(m.platform || 'A confirmar')}</span>
            ${m.year ? `<span class="chip">${esc(m.year)}</span>` : ''}
          </div>

          <p class="synopsis">
            ${esc(m.synopsis || 'Sinopse ainda não cadastrada.')}
          </p>

          <div class="meta">
            ${esc(m.genre || 'Gênero não informado')}
            ·
            ${m.rating != null ? '★ ' + esc(m.rating) + '/5' : 'Sem avaliação'}
            <br>
            Áudio: ${esc(m.audio || 'Não informado')}
          </div>

          <div class="card-actions">
            ${
              personal
                ? `
                  <button data-action="status" data-id="${esc(m.id)}">
                    ${esc(status)}
                  </button>

                  <button data-action="remove" data-id="${esc(m.id)}">
                    Remover da lista
                  </button>
                `
                : `
                  <button data-action="save" data-id="${esc(m.id)}">
                    ${saved ? '♥ Na minha lista' : '♡ Minha lista'}
                  </button>
                `
            }

            ${
              m.url
                ? `<button data-action="link" data-url="${esc(m.url)}">
                     Abrir ↗
                   </button>`
                : ''
            }
          </div>
        </div>
      </article>
    `;
  }

  // Pesquisa, filtra e ordena os títulos.
  function render() {
    let q = $('#search').value.toLowerCase();
    let type = $('#typeFilter').value;
    let plat = $('#platformFilter').value;
    let sort = $('#sortFilter').value;

    let list = movies.filter(m =>
      (type === 'all' || m.kind === type) &&
      (plat === 'all' || (m.platform || 'A confirmar') === plat) &&
      [m.title, m.genre, m.synopsis]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );

    if (sort === 'az') {
      list.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sort === 'rating') {
      list.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
    } else {
      list.sort((a, b) =>
        new Date(b.created_at || 0) - new Date(a.created_at || 0)
      );
    }

    $('#catalogGrid').innerHTML = list.length
      ? list.map(m => card(m)).join('')
      : '<div class="empty">Nenhum título encontrado.</div>';

    $('#totalMovies').textContent = movies.length + ' títulos no catálogo';

    // Monta a lista pessoal.
    let mine = movies.filter(m => myIds.has(m.id));
    let myq = $('#mySearch').value.toLowerCase();
    let st = $('#myStatus').value;

    mine = mine.filter(m =>
      (st === 'all' || (myStatus[m.id] || 'Quero assistir') === st) &&
      [m.title, m.genre].join(' ').toLowerCase().includes(myq)
    );

    $('#myGrid').innerHTML = mine.length
      ? mine.map(m => card(m, true)).join('')
      : '<div class="empty">Sua lista está vazia.</div>';

    $('#myTotal').textContent = myIds.size;

    $('#myPending').textContent = [...myIds].filter(id =>
      (myStatus[id] || 'Quero assistir') === 'Quero assistir'
    ).length;

    $('#myWatched').textContent = [...myIds].filter(id =>
      myStatus[id] === 'Assistido'
    ).length;
  }

  // Conecta ao Supabase e carrega o catálogo.
  async function load() {
    if (!configured) {
      notice('Prévia local: configure o Supabase para compartilhar o catálogo.');
      return;
    }

    try {
      db = window.supabase.createClient(
        cfg.SUPABASE_URL,
        cfg.SUPABASE_ANON_KEY
      );

      const { data, error } = await db
        .from('movies')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      movies = data || [];

      notice(
        'Catálogo conectado e compartilhado.',
        true
      );

      render();

    } catch (e) {
      notice('Não foi possível conectar ao banco.');
      console.error(e);
    }
  }

  // Abre e fecha o formulário.
  $('#openAdd').onclick = () => {
    $('#addDialog').showModal();
    $('#formMessage').textContent = '';
  };

  function close() {
    $('#addDialog').close();
    $('#addForm').reset();
  }

  $('#closeDialog').onclick =
    $('#cancelAdd').onclick = close;

  // Publica um novo título no catálogo compartilhado.
  $('#addForm').onsubmit = async e => {
    e.preventDefault();

    if (!db) {
      $('#formMessage').textContent =
        'O catálogo compartilhado ainda não está conectado.';
      return;
    }

    const f = new FormData(e.currentTarget);
    const rating = f.get('rating');

    const row = {
      title: f.get('title').trim(),
      kind: f.get('kind'),
      year: f.get('year') ? Number(f.get('year')) : null,
      synopsis: f.get('synopsis').trim(),
      genre: f.get('genre').trim(),
      platform: f.get('platform') || 'A confirmar',
      rating: rating === '' ? null : Number(rating),
      audio: f.get('audio') || null,
      url: f.get('url').trim() || null
    };

    if (row.url && !/^https?:\/\//i.test(row.url)) {
      $('#formMessage').textContent =
        'Informe um link começando com https:// ou http://.';
      return;
    }

    $('#submitAdd').disabled = true;
    $('#submitAdd').textContent = 'Publicando…';

    try {
      const { data, error } = await db
        .from('movies')
        .insert(row)
        .select()
        .single();

      if (error) throw error;

      movies.unshift(data);
      render();
      close();

      toast('Título publicado para toda a comunidade! 🎄');

    } catch (err) {
      $('#formMessage').textContent =
        err.message || 'Erro ao publicar. Tente novamente.';

    } finally {
      $('#submitAdd').disabled = false;
      $('#submitAdd').textContent = 'Publicar título';
    }
  };

  // Ações dos cartões.
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-action]');
    if (!b) return;

    const id = b.dataset.id;
    const action = b.dataset.action;

    if (action === 'save') {
      myIds.add(id);

      localStorage.setItem(
        'cmc_my_ids',
        JSON.stringify([...myIds])
      );

      render();
      toast('Adicionado à sua lista ♡');
    }

    if (action === 'remove') {
      myIds.delete(id);
      delete myStatus[id];

      localStorage.setItem(
        'cmc_my_ids',
        JSON.stringify([...myIds])
      );

      localStorage.setItem(
        localKey,
        JSON.stringify(myStatus)
      );

      render();
    }

    if (action === 'status') {
      const seq = [
        'Quero assistir',
        'Assistindo',
        'Assistido'
      ];

      myStatus[id] = seq[
        (seq.indexOf(myStatus[id] || 'Quero assistir') + 1) % 3
      ];

      localStorage.setItem(
        localKey,
        JSON.stringify(myStatus)
      );

      render();
    }

    if (action === 'link') {
      window.open(
        b.dataset.url,
        '_blank',
        'noopener,noreferrer'
      );
    }
  });

  // Atualiza a tela quando os filtros mudam.
  [
    'search',
    'typeFilter',
    'platformFilter',
    'sortFilter',
    'mySearch',
    'myStatus'
  ].forEach(id => {
    $('#' + id).addEventListener('input', render);
  });

  load();
  render();

})();
