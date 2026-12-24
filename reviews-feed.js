/* One public review list: website reviews (event_reviews) + synced Google reviews (google_reviews).
   If the Google table does not exist yet, only website reviews are returned. */
window.igLoadReviewFeed = async function (sb, limit) {
  var site = await sb.from('event_reviews')
    .select('reviewer_name, event_name, rating, message, position, created_at')
    .order('position', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(limit);
  var google = null, summary = null;
  try {
    google = await sb.from('google_reviews')
      .select('reviewer_name, rating, message, created_at')
      .order('created_at', { ascending: false }).limit(limit);
    summary = await sb.from('google_review_summary').select('average_rating, total_reviews').limit(1);
  } catch (e) { /* not set up yet */ }
  var rows = ((site && !site.error && site.data) || []).map(function (r) { r.source = 'Website'; return r; })
    .concat(((google && !google.error && google.data) || []).map(function (r) { r.source = 'Google'; return r; }));
  /* With Google reviews present the list is newest first; otherwise your admin ordering is kept. */
  if (rows.some(function (r) { return r.source === 'Google'; })) rows.sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); });
  return {
    reviews: rows.slice(0, limit),
    google: (summary && !summary.error && summary.data && summary.data[0]) || null
  };
};
