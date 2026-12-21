/* SITARA — satu-satunya konfigurasi frontend.
 * Isi GAS_API_URL dengan URL Web App (berakhiran /exec) dari Apps Script → Deploy → Manage deployments.
 * URL ini BUKAN rahasia. Semua token, kunci, dan sandi disimpan di Script Properties (server). */
window.CONFIG = {
  GAS_API_URL: 'https://script.google.com/macros/s/GANTI_DENGAN_ID_DEPLOYMENT/exec',
  APP: 'panel'
};
