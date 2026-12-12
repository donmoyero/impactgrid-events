/* Shared helpers for the staff pages. */
var STAFF_API = 'https://impactgrid-events-api.onrender.com/api';
var PERMISSION_LABELS = { upload_photos: 'Upload photos', submit_video_links: 'Submit video links', view_own_submissions: 'See their own submissions' };

function el(id) { return document.getElementById(id); }
function say(id, text, bad) { var m = el(id); m.textContent = text || ''; m.className = 'sf-msg' + (bad ? ' bad' : ''); }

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
