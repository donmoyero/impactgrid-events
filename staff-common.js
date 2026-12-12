/* Shared helpers for the staff pages. */
var STAFF_API = 'https://impactgrid-events-api.onrender.com/api';
var PERMISSION_LABELS = { upload_photos: 'Upload photos', submit_video_links: 'Submit video links', view_own_submissions: 'See your submissions' };
var STATUS_LABELS = { pending: 'Waiting for review', approved: 'Approved', rejected: 'Rejected', changes: 'Changes requested' };

function el(id) { return document.getElementById(id); }
function say(id, text, bad) { var m = el(id); m.textContent = text || ''; m.className = 'sf-msg' + (bad ? ' bad' : ''); }

/* Tiny DOM builder: h('div', {className:'x', onclick:fn}, 'text', childNode). Text is always inserted as text. */
function h(tag, props) {
  var node = document.createElement(tag);
  Object.keys(props || {}).forEach(function (k) {
    if (k === 'className') node.className = props[k];
    else if (k.indexOf('on') === 0) node[k] = props[k];
    else if (props[k] !== false && props[k] != null) node.setAttribute(k, props[k]);
  });
  for (var i = 2; i < arguments.length; i++) {
    var c = arguments[i];
    if (c == null || c === false) continue;
    node.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
  }
  return node;
}
function fmtDate(v) { return v ? new Date(v).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : 'never'; }

async function staffApi(path, body, token) {
  var headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = 'Bearer ' + token;
  var res;
  try { res = await fetch(STAFF_API + path, { method: body ? 'POST' : 'GET', headers: headers, body: body ? JSON.stringify(body) : undefined }); }
  catch (e) { throw new Error('Could not reach the server. It may be waking up, so try again in a minute.'); }
  var data = await res.json().catch(function () { return {}; });
  if (!res.ok) { var err = new Error(data.error || 'Something went wrong.'); err.status = res.status; throw err; }
  return data;
}

async function sessionToken() {
  var r = await getSupabase().auth.getSession();
  return r.data && r.data.session ? r.data.session.access_token : null;
}

/* Only ever put our own Cloudinary or Drive links into a page. */
function safeUrl(u) { return /^https:\/\/(res\.cloudinary\.com|drive\.google\.com)\//.test(String(u || '')) ? u : '#'; }
function thumbUrl(u) { return String(u).replace('/image/upload/', '/image/upload/c_fill,w_220,h_220,q_auto/'); }

/* The photos or video links inside one submission. */
function submissionItems(sub) {
  var box = h('div', { className: 'sf-items' });
  (sub.items || []).forEach(function (it) {
    if (sub.kind === 'photo') {
      box.appendChild(h('a', { href: safeUrl(it.url), target: '_blank', rel: 'noopener', title: it.name || 'Open photo' },
        h('img', { src: safeUrl(thumbUrl(it.url)), alt: it.name || 'Photo', loading: 'lazy' })));
    } else {
      box.appendChild(h('a', { className: 'sf-link', href: safeUrl(it.url), target: '_blank', rel: 'noopener' }, it.name || 'Open video in Drive'));
    }
  });
  return box;
}
function statusBadge(status) { return h('span', { className: 'sf-badge ' + status }, STATUS_LABELS[status] || status); }

/* The Impact Grid logo on the staff pages. December uses the Santa-cap version, like the site and emails. */
(function () {
  var src = new Date().getMonth() === 11 ? 'logo-christmas-sq.png' : 'logo.png';
  Array.prototype.forEach.call(document.querySelectorAll('img.sf-logo'), function (img) {
    img.src = src; img.onerror = function () { img.style.display = 'none'; };
  });
})();
