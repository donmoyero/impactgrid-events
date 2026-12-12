/* Admin workstation for one staff member: review their work, read and send messages.
   Loaded by staff-admin.html (uses its token variable and helpers from staff-common.js). */
var workTab = 'work';

function openWork(id) {
  el('content').hidden = true; el('work').hidden = false; workTab = 'work';
  drawWork(id);
}
function closeWork() {
  el('work').hidden = true; el('content').hidden = false;
  load().catch(function (e) { say('top', e.message, true); });
}

async function drawWork(id) {
  var root = el('work'); root.textContent = ''; say('top', 'Loading...');
  var w;
  try { w = await staffApi('/staff/admin/workstation/' + encodeURIComponent(id), null, token); }
  catch (e) { closeWork(); say('top', e.message, true); return; }
  say('top', '');
  try { if (window.parent !== window) window.parent.postMessage('staff-changed', location.origin); } catch (e) {}
  var p = w.person, waiting = w.submissions.filter(function (s) { return s.status === 'pending'; }).length;
  var unread = w.messages.filter(function (m) { return !m.from_admin && !m.read_at; }).length;

  root.appendChild(h('div', { className: 'sf-top' },
    h('h1', null, p.full_name + (p.status === 'suspended' ? ' (suspended)' : '')),
    h('button', { className: 'sf-btn', type: 'button', style: 'margin:0', onclick: closeWork }, 'Back to all staff')));
  root.appendChild(h('p', { className: 'sf-sub' }, p.email + ' | last seen ' + fmtDate(p.last_seen_at)));
  root.appendChild(h('div', { className: 'sf-tabs' },
    h('button', { className: 'sf-tab' + (workTab === 'work' ? ' on' : ''), type: 'button', onclick: function () { workTab = 'work'; drawWork(id); } }, 'Submitted work', waiting ? h('span', { className: 'sf-count' }, waiting) : null),
    h('button', { className: 'sf-tab' + (workTab === 'mail' ? ' on' : ''), type: 'button', onclick: function () { workTab = 'mail'; drawWork(id); } }, 'Messages', unread ? h('span', { className: 'sf-count' }, unread) : null)));

  if (workTab === 'work') workList(root, id, w.submissions);
  else workMail(root, id, w.messages);
}

function workList(root, id, subs) {
  var card = h('div', { className: 'sf-card' }, h('h2', null, 'Submitted work'));
  if (!subs.length) card.appendChild(h('p', { className: 'sf-sub' }, 'Nothing submitted yet.'));
  subs.forEach(function (s, n) {
    var mid = 'rv' + n;
    var note = h('textarea', { placeholder: 'Note for them (needed to reject or ask for changes)', maxlength: '1500' });
    note.value = s.status === 'pending' ? '' : (s.admin_note || '');
    var msg = h('p', { className: 'sf-msg', id: mid, role: 'alert' });
    function decide(label, action, main) {
      var b = h('button', { className: 'sf-btn' + (main ? ' main' : ''), type: 'button' }, label);
      b.onclick = async function () {
        b.disabled = true;
        try { await staffApi('/staff/admin/submissions/' + s.id + '/review', { action: action, note: note.value.trim() }, token); drawWork(id); }
        catch (e) { say(mid, e.message, true); b.disabled = false; }
      };
      return b;
    }
    card.appendChild(h('div', { className: 'sf-sub-card' },
      h('div', { className: 'sf-sub-head' }, h('strong', null, s.title), statusBadge(s.status)),
      h('div', { className: 'sf-meta' }, (s.kind === 'photo' ? 'Photos' : 'Video links') + ' | sent ' + fmtDate(s.created_at) + (s.reviewed_at ? ' | reviewed ' + fmtDate(s.reviewed_at) : '')),
      s.note ? h('div', { className: 'sf-note' }, s.note) : null,
      submissionItems(s),
      h('label', null, s.status === 'pending' ? 'Your decision' : 'Change your decision'), note,
      h('div', { className: 'sf-actions' }, decide('Approve', 'approve', true), decide('Request changes', 'changes'), decide('Reject', 'reject')),
      msg));
  });
  root.appendChild(card);
}

function workMail(root, id, messages) {
  var subject = h('input', { type: 'text', maxlength: '140' }), body = h('textarea', { maxlength: '5000' });
  var msg = h('p', { className: 'sf-msg', id: 'wmsg', role: 'alert' });
  var send = h('button', { className: 'sf-btn main', type: 'button' }, 'Send message');
  send.onclick = async function () {
    send.disabled = true;
    try { await staffApi('/staff/admin/messages', { staffId: id, subject: subject.value.trim(), body: body.value.trim() }, token); drawWork(id); }
    catch (e) { say('wmsg', e.message, true); send.disabled = false; }
  };
  root.appendChild(h('div', { className: 'sf-card' }, h('h2', null, 'New message'), h('label', null, 'Subject'), subject, h('label', null, 'Message'), body, send, msg));

  var list = h('div', { className: 'sf-card' }, h('h2', null, 'Conversation'));
  if (!messages.length) list.appendChild(h('p', { className: 'sf-sub' }, 'No messages yet.'));
  messages.forEach(function (m) {
    var unread = !m.from_admin && !m.read_at;
    var text = h('div', { className: 'sf-mail-body' }, m.body); text.hidden = !unread;
    var row = h('div', { className: 'sf-mail' + (unread ? ' unread' : '') },
      h('div', { className: 'sf-mail-subject' }, m.subject),
      h('div', { className: 'sf-meta' }, (m.from_admin ? 'You sent' : 'From them') + ' | ' + fmtDate(m.created_at)), text);
    row.onclick = function () {
      text.hidden = !text.hidden;
      if (unread && !text.hidden) { unread = false; row.classList.remove('unread'); staffApi('/staff/admin/messages/' + m.id + '/read', {}, token).catch(function () {}); }
    };
    list.appendChild(row);
  });
  root.appendChild(list);
}
