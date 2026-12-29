(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const menu = document.querySelector('.menu');
  const panel = byId('panel');
  const title = byId('panel-title');
  const body = byId('panel-body');
  const choices = byId('choices');
  const resume = byId('resume');
  const areas = [...document.querySelectorAll('[data-clue]')];
  const read = new Set();
  let stage = 'reveal';
  let decision = '';

  function toggleMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Chiudi menu' : 'Apri menu');
  }
  menu.addEventListener('click', () => toggleMenu(menu.getAttribute('aria-expanded') === 'false'));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) toggleMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      toggleMenu(false);
      menu.focus();
    }
  });
  document.querySelector('.header').addEventListener('focusout', event => {
    if (!event.currentTarget.contains(event.relatedTarget)) toggleMenu(false);
  });

  if (location.hash.startsWith('#k=')) {
    location.replace('review.html'+location.hash);
    return;
  }
  function sheet(tag, heading, content) {
    byId('panel-tag').textContent = tag;
    title.textContent = heading;
    // All sheet content is fixed editorial copy. No URL or visitor data goes into HTML.
    body.innerHTML = content;
    choices.replaceChildren();
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
    title.focus({ preventScroll: true });
  }
  const close = () => panel.close();
  byId('close').addEventListener('click', close);
  panel.addEventListener('click', event => {
    if (event.target === panel) close();
  });
  function action(label, handler, style = 'btn solid') {
    const link = typeof handler === 'string';
    const control = document.createElement(link ? 'a' : 'button');
    control.textContent = label;
    control.className = style;
    if (link) {
      control.href = handler;
    } else {
      control.type = 'button';
      control.addEventListener('click', handler);
    }
    choices.append(control);
    return control;
  }

  const clues = {
    warehouse: 'Lo scaffale è vuoto. Giovedì mattina è stato usato l’ultimo sensore di scorta. Il magazzino ha segnalato subito la mancanza agli acquisti.',
    machine: 'Alle 7:40 si è guastato un sensore sulla linea 02. Per ripartire basta sostituirlo. Il tecnico ha già chiesto il pezzo al magazzino.',
    office: 'Giovedì alle 7:40 l’ufficio acquisti ha chiesto di ordinare un sensore da 840 €. Il fornitore lo aveva disponibile. Alla richiesta manca ancora una firma.'
  };
  function update() {
    const full = read.size === areas.length;
    byId('progress').textContent = read.size + ' / 3 indizi';
    byId('hint').hidden = full;
    byId('hint').textContent = [
      'Seleziona i tre reparti per ricostruire il caso.',
      'Visita gli altri due reparti.',
      'Manca un indizio. Seleziona l’ultimo reparto.'
    ][read.size] || '';
    resume.hidden = !full;
    resume.textContent = {
      reveal: 'Scopri chi deve firmare',
      friday: 'Torna a venerdì',
      outcome: 'Rivedi la tua decisione',
      meeting: 'Riapri la scheda'
    }[stage];
    for (const area of areas) {
      const visited = read.has(area.dataset.clue);
      area.classList.toggle('visited', visited);
      area.setAttribute('aria-label', area.textContent.trim() + (visited ? ', indizio letto' : ', apri indizio'));
    }
  }
  function showClue(area) {
    const id = area.dataset.clue;
    read.add(id);
    update();
    const number = [...read].indexOf(id) + 1;
    sheet('Indizio ' + number + ' / 3', area.textContent.trim(), '<p>' + clues[id] + '</p>');
    if (read.size === areas.length) {
      action(resume.textContent, () => go(stage));
      action('Rivedi i reparti', close, 'link');
    } else {
      action('Continua l’indagine', () => {
        close();
        areas.find(item => !read.has(item.dataset.clue)).focus({ preventScroll: true });
      });
    }
  }
  function restart() {
    read.clear();
    stage = 'reveal';
    decision = '';
    update();
    close();
    areas[0].focus({ preventScroll: true });
  }

  function go(next) {
    stage = next;
    update();
    if (stage === 'reveal') {
      sheet('Lunedì / 07:40', 'La firma è la tua.',
        '<p>La richiesta di acquisto è sulla tua scrivania da giovedì. La linea si è fermata solo stamattina.</p>' +
        '<p>Che cosa avresti voluto sapere venerdì, quando potevi ancora intervenire?</p>');
      action('Torna a venerdì', () => go('friday'));
      action('Rivedi gli indizi', close, 'link');
    } else if (stage === 'friday') {
      sheet('Venerdì / 08:30', 'Quale decisione non può aspettare lunedì?',
        '<p><strong>Un ricambio da 840 € aspetta la tua firma da ieri.</strong> Le scorte sono a zero. Se il sensore si rompe, la linea si ferma.</p>' +
        '<p>Il fornitore spedisce oggi se riceve l’ordine entro le 11. La prossima partenza è lunedì.</p>');
      action('Autorizzo l’ordine', () => decide('now'));
      action('Aspetto la riunione delle 12', () => decide('later'), 'btn outline');
    } else if (stage === 'outcome') {
      const early = decision === 'now';
      sheet(early ? 'Venerdì / 08:35' : 'Venerdì / 12:00',
        early ? 'Hai ancora tempo per intervenire.' : 'È troppo tardi per la spedizione di oggi.',
        early
          ? '<p>Gli acquisti inviano l’ordine. Il fornitore può spedire oggi, ma la data di consegna è ancora da confermare.</p><p>Chi controlla che il pezzo arrivi prima del prossimo turno?</p>'
          : '<p>La finestra per la spedizione di oggi si è chiusa alle 11. Il sensore partirà lunedì, quando la linea si sarà già fermata.</p><p>Puoi ancora chiedere agli acquisti di cercare il pezzo presso un altro fornitore.</p>');
      action('Apri la scheda del venerdì', () => go('meeting'));
      action('Cambia decisione', () => go('friday'), 'link');
    } else {
      meeting();
    }
  }
  function decide(value) {
    decision = value;
    go('outcome');
  }
  function meeting() {
    const early = decision === 'now';
    sheet('Linea 02 / Caso simulato', 'La scheda del venerdì',
      '<p><strong>Sensore da 840 € · Scorte a zero</strong><br>' +
      (early ? 'Ordine autorizzato. Consegna da verificare.' : 'Spedizione rinviata a lunedì. Serve un’alternativa.') + '</p>' +
      '<details open><summary>Chi segue l’ordine?</summary><p>' +
      (early ? 'Il responsabile acquisti invia l’ordine e chiede conferma scritta della spedizione e della data di consegna.'
        : 'Il responsabile acquisti contatta un secondo fornitore per verificare la disponibilità del sensore in giornata.') +
      '</p></details><details><summary>E se nessuno risponde?</summary><p>' +
      (early ? 'Alle 10:30 il responsabile chiama il fornitore e ti avvisa se manca la conferma. Restano 30 minuti per intervenire.'
        : 'Chiedi al responsabile di avvisarti entro le 13, anche senza risposta. Con la produzione verifica quali ordini rischiano di slittare.') +
      '</p></details><details><summary>Cosa verifichi alla prossima riunione?</summary>' +
      '<p>Il sensore è arrivato? Chi ha controllato il ripristino delle scorte? Quali altre richieste aspettano ancora la tua firma?</p></details>');
    action('Lista d’attesa dell’assistente', () => contact('assistant'));
    action('Stampa la scheda', () => {
      body.querySelectorAll('details').forEach(item => { item.open = true; });
      window.print();
    }, 'btn outline');
    action('Cambia decisione', () => go('friday'), 'link');
    action('Ricomincia', restart, 'link');
  }
  areas.forEach(area => area.addEventListener('click', () => showClue(area)));
  resume.addEventListener('click', () => go(stage));
  update();

  function contact(kind) {
    const assistant = kind === 'assistant';
    sheet(assistant ? 'Assistente' : 'Il libro', assistant ? 'Prova l’assistente' : 'Avvisami all’uscita',
      '<p>Scrivi al team NIUEXA dalla pagina dei contatti. Nel messaggio indica «Prima della crisi» e specifica se desideri ' +
      (assistant ? 'provare l’assistente' : 'ricevere un avviso all’uscita del libro') + '. Non servono dati aziendali.</p>');
    action('Contatta NIUEXA', 'https://niuexa.ai/contatti.html');
    action(assistant ? 'Torna alla scheda' : 'Chiudi', assistant ? meeting : close, 'link');
  }
  function share() {
    sheet('Caso interattivo', 'Entra in fabbrica',
      '<img class="enlarged" alt="Codice QR per aprire il caso della fabbrica">' +
      '<p>Inquadra il codice per aprire la simulazione sul telefono.</p>');
    body.querySelector('img').src = byId('qr').src;
    const download = action('Scarica il QR', byId('qr').src);
    download.download = 'Prima-della-crisi-QR.png';
    action('Chiudi', close, 'link');
  }
  document.querySelectorAll('[data-panel]').forEach(button => {
    button.addEventListener('click', () => button.dataset.panel === 'share' ? share() : contact('release'));
  });
})();
