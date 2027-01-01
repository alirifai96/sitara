/* SITARA — satu-satunya konfigurasi frontend.
 * Isi GAS_API_URL dengan URL Web App (berakhiran /exec) dari Apps Script → Deploy → Manage deployments.
 * URL ini BUKAN rahasia. Semua token, kunci, dan sandi disimpan di Script Properties (server). */
window.CONFIG = {
  GAS_API_URL: 'https://script.google.com/macros/s/AKfycbxBcgPpik8aR8gR01MWhZLMgu6cN-F7gzoSKOKBsXVKyRNDPKbnHCUqAX2o2le2Qh4d/exec',
  APP: 'panel',
    // Opsional (SaaS, v2.0.62): URL /exec SITARA Vendor. Bila diisi, frontend ini juga melayani pondok lain lewat tautan ?p=kode-pondok.
  // Tanpa ?p= tetap membuka pondok pada GAS_API_URL di atas.
  VENDOR_URL: 'https://script.google.com/macros/s/AKfycbwkA7gKK0CVCEBCqI_n2CUUB9brK1TJEOXK5p4J1TEgq1ftv9-GvSwgwHD0DcAUFY8/exec'
};
