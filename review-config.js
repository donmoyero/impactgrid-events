/* The ONE place to set your Google review link.
   Google Business Profile -> "Ask for reviews" -> copy the link (looks like https://g.page/r/XXXX/review).
   Paste it between the quotes. While empty, customers get the website review form as before. */
window.IG_GOOGLE_REVIEW_URL = 'https://g.page/r/CYiyuigpGD5qEAE/review';

/* Returns the Google link only if it really is a Google address. */
window.igGoogleReviewUrl = function () {
  var u = String(window.IG_GOOGLE_REVIEW_URL || '').trim();
  return /^https:\/\/(g\.page|search\.google\.com|maps\.app\.goo\.gl|(www\.)?google\.(com|co\.uk))\//.test(u) ? u : '';
};
